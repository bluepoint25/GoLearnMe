package cl.golearnme.service;

import cl.golearnme.api.ApiException;
import cl.golearnme.auth.AuthUser;
import cl.golearnme.data.Dynamo;
import software.amazon.awssdk.services.dynamodb.model.AttributeValue;
import software.amazon.awssdk.services.dynamodb.model.ConditionalCheckFailedException;
import software.amazon.awssdk.services.dynamodb.model.GetItemRequest;
import software.amazon.awssdk.services.dynamodb.model.PutItemRequest;
import software.amazon.awssdk.services.dynamodb.model.QueryRequest;
import software.amazon.awssdk.services.dynamodb.model.ScanRequest;

import java.text.Normalizer;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Perfiles y proceso de admisión de la ONG.
 * <p>
 * Toda cuenta nueva queda {@code PENDIENTE} hasta que el equipo de la ONG la revisa y la
 * {@code APROBADO} o {@code RECHAZADO}. Quien pide ayuda (RECEPTOR) debe contar qué quiere aprender,
 * cuál es su problema y cuánto sabe; quien enseña (VOLUNTARIO) su área, profesión e idiomas.
 * <p>
 * Solo los voluntarios aprobados llevan el atributo {@code volunteerArea}, que alimenta el índice
 * secundario disperso {@code byArea}: la búsqueda nunca ve a alguien sin revisar.
 */
public class UserService {

    public static final String VOLUNTEER = "VOLUNTARIO";
    public static final String RECEIVER = "RECEPTOR";

    public static final String PENDING = "PENDIENTE";
    public static final String APPROVED = "APROBADO";
    public static final String REJECTED = "RECHAZADO";

    private static final Set<String> EDITABLE = Set.of(
            "name", "country", "city", "bio", "role", "area", "profession", "workplace", "modality",
            "availability", "avatarUrl", "topics", "languages", "learnArea", "problem", "level", "paused");

    /** Datos que nunca salen hacia otras personas. */
    private static final Set<String> PRIVATE = Set.of(
            "email", "volunteerArea", "reviewNote", "reviewedBy", "reviewerId", "reviewedAt", "submittedAt");

    private final String table = Dynamo.table("USERS_TABLE", "golearnme-users");
    private final StatsService stats;

    public UserService(StatsService stats) {
        this.stats = stats;
    }

    public Map<String, Object> find(String userId) {
        var item = Dynamo.client().getItem(GetItemRequest.builder()
                .tableName(table).key(Map.of("userId", Dynamo.s(userId))).build()).item();
        return item == null || item.isEmpty() ? null : Dynamo.toMap(item);
    }

    /** Devuelve el perfil del usuario autenticado; si es su primera visita lo crea como pendiente. */
    public Map<String, Object> getOrCreate(AuthUser auth) {
        Map<String, Object> existing = find(auth.id());
        if (existing != null) {
            if (auth.admin() && !APPROVED.equals(existing.get("status"))) {
                existing.put("status", APPROVED);
                save(existing);
            }
            return withAdminFlag(existing, auth);
        }
        Map<String, Object> user = new LinkedHashMap<>();
        user.put("userId", auth.id());
        user.put("email", auth.email());
        user.put("name", auth.name());
        user.put("role", RECEIVER);
        user.put("status", auth.admin() ? APPROVED : PENDING);
        user.put("createdAt", Instant.now().toString());
        try {
            Dynamo.client().putItem(PutItemRequest.builder()
                    .tableName(table)
                    .item(Dynamo.fromMap(user))
                    .conditionExpression("attribute_not_exists(userId)")
                    .build());
            stats.increment(StatsService.USERS, 1);
        } catch (ConditionalCheckFailedException alreadyCreated) {
            return withAdminFlag(find(auth.id()), auth);
        }
        return withAdminFlag(user, auth);
    }

    public Map<String, Object> update(AuthUser auth, Map<String, Object> body) {
        Map<String, Object> before = getOrCreate(auth);
        Map<String, Object> user = new LinkedHashMap<>(before);
        user.remove("isAdmin");

        for (Map.Entry<String, Object> e : body.entrySet()) {
            if (!EDITABLE.contains(e.getKey())) continue;
            Object value = e.getValue();
            if (value instanceof String s) {
                value = s.trim();
                if (s.length() > 1500) throw ApiException.badRequest("too_long", "El campo " + e.getKey() + " es demasiado largo");
            }
            user.put(e.getKey(), value);
        }
        user.put("languages", cleanLanguages(user.get("languages")));
        validate(user);

        String role = (String) user.get("role");
        boolean roleChanged = !role.equals(before.get("role"));
        if (auth.admin()) {
            user.put("status", APPROVED);
        } else if (roleChanged || REJECTED.equals(user.get("status")) || !user.containsKey("submittedAt")) {
            // Primera solicitud, cambio de rol o nuevo intento tras un rechazo: vuelve a revisión.
            user.put("status", PENDING);
            user.put("submittedAt", Instant.now().toString());
        }
        if (VOLUNTEER.equals(role)) {
            user.putIfAbsent("volunteerSince", Instant.now().toString());
        }
        user.put("updatedAt", Instant.now().toString());
        user.put("userId", auth.id());
        persist(before, user);
        return withAdminFlag(user, auth);
    }

    static void validate(Map<String, Object> user) {
        String name = str(user.get("name"));
        if (name.length() < 2) throw ApiException.badRequest("name_required", "Ingresa tu nombre");
        if (!Catalog.validCountry(str(user.get("country")))) throw ApiException.badRequest("country_required", "Elige tu país");
        if (((List<?>) user.get("languages")).isEmpty()) {
            throw ApiException.badRequest("languages_required", "Indica al menos un idioma que hables");
        }
        String role = str(user.get("role"));
        if (role.isEmpty()) role = RECEIVER;
        user.put("role", role);
        if (VOLUNTEER.equals(role)) {
            if (!Catalog.validArea(str(user.get("area")))) throw ApiException.badRequest("area_required", "Elige el área en la que ayudarás");
            if (str(user.get("profession")).isEmpty()) throw ApiException.badRequest("profession_required", "Cuéntanos tu profesión u oficio");
            if (!Catalog.validModality(str(user.get("modality")))) throw ApiException.badRequest("modality_required", "Elige cómo darás las clases");
        } else if (RECEIVER.equals(role)) {
            if (!Catalog.validArea(str(user.get("learnArea")))) throw ApiException.badRequest("learn_area_required", "Elige qué quieres aprender");
            if (str(user.get("problem")).length() < 20) {
                throw ApiException.badRequest("problem_required", "Cuéntanos tu problema con al menos 20 caracteres");
            }
            if (!Catalog.validLevel(str(user.get("level")))) throw ApiException.badRequest("level_required", "Indica cuánto sabes del tema");
        } else {
            throw ApiException.badRequest("role_invalid", "Rol no válido");
        }
    }

    // ---------------------------------------------------------------- Admisión (equipo ONG)

    public Map<String, Object> requests(AuthUser admin, String status) {
        requireAdmin(admin);
        String wanted = status == null || status.isBlank() ? PENDING : status;
        List<Map<String, Object>> all = new ArrayList<>();
        Map<String, AttributeValue> lastKey = null;
        do {
            var res = Dynamo.client().scan(ScanRequest.builder().tableName(table)
                    .filterExpression("attribute_exists(submittedAt)")
                    .exclusiveStartKey(lastKey).build());
            res.items().forEach(i -> all.add(Dynamo.toMap(i)));
            lastKey = res.hasLastEvaluatedKey() ? res.lastEvaluatedKey() : null;
        } while (lastKey != null && !lastKey.isEmpty());

        Map<String, Long> counts = new HashMap<>();
        all.forEach(u -> counts.merge(str(u.get("status")), 1L, Long::sum));
        List<Map<String, Object>> items = all.stream()
                .filter(u -> wanted.equals(u.get("status")))
                .sorted(Comparator.comparing((Map<String, Object> u) -> str(u.get("submittedAt"))))
                .toList();
        return Map.of("items", items, "counts", counts);
    }

    public Map<String, Object> decide(AuthUser admin, String userId, Map<String, Object> body) {
        requireAdmin(admin);
        String decision = str(body.get("decision"));
        if (!APPROVED.equals(decision) && !REJECTED.equals(decision)) {
            throw ApiException.badRequest("decision_invalid", "La decisión debe ser APROBADO o RECHAZADO");
        }
        Map<String, Object> before = find(userId);
        if (before == null) throw ApiException.notFound("user_not_found", "La persona no existe");
        Map<String, Object> user = new LinkedHashMap<>(before);
        user.put("status", decision);
        user.put("reviewNote", str(body.get("note")));
        // A la persona revisada solo se le muestra "Equipo Let’s Study": el nombre de quien revisa no se expone,
        // para que nadie pueda hacerse pasar por esa persona. El id interno queda para auditoría.
        user.put("reviewedBy", "Equipo Let’s Study");
        user.put("reviewerId", admin.id());
        user.put("reviewedAt", Instant.now().toString());
        persist(before, user);
        return user;
    }

    private static void requireAdmin(AuthUser auth) {
        if (auth == null || !auth.admin()) throw ApiException.forbidden("admin_only", "Solo el equipo de la ONG puede revisar solicitudes");
    }

    // ---------------------------------------------------------------- Perfiles visibles

    public Map<String, Object> publicProfile(String userId) {
        Map<String, Object> user = find(userId);
        if (user == null || !isListed(user)) throw ApiException.notFound("profile_not_found", "Perfil no encontrado");
        return toPublic(user);
    }

    /** Perfil de otra persona para alguien con quien ya conversa (o para la ONG). */
    public Map<String, Object> profileFor(AuthUser viewer, String userId, boolean connected) {
        Map<String, Object> user = find(userId);
        if (user == null || !(connected || viewer.admin() || isListed(user))) {
            throw ApiException.notFound("profile_not_found", "Perfil no encontrado");
        }
        return toPublic(user);
    }

    /**
     * Busca voluntarios aprobados. Los resultados se ordenan para que primero aparezca
     * quien comparte país e idioma con la persona, porque así se entienden mejor.
     */
    public List<Map<String, Object>> searchVolunteers(String area, String country, String language, String query,
                                                      String modality, String prefCountry, String prefLangs) {
        List<Map<String, AttributeValue>> items = new ArrayList<>();
        Map<String, AttributeValue> lastKey = null;
        do {
            if (area != null && !area.isBlank()) {
                var res = Dynamo.client().query(QueryRequest.builder()
                        .tableName(table).indexName("byArea")
                        .keyConditionExpression("volunteerArea = :a")
                        .expressionAttributeValues(Map.of(":a", Dynamo.s(area)))
                        .exclusiveStartKey(lastKey).build());
                items.addAll(res.items());
                lastKey = res.hasLastEvaluatedKey() ? res.lastEvaluatedKey() : null;
            } else {
                var res = Dynamo.client().scan(ScanRequest.builder()
                        .tableName(table).indexName("byArea")
                        .exclusiveStartKey(lastKey).build());
                items.addAll(res.items());
                lastKey = res.hasLastEvaluatedKey() ? res.lastEvaluatedKey() : null;
            }
        } while (lastKey != null && !lastKey.isEmpty() && items.size() < 1000);

        String q = normalize(query);
        Set<String> myLangs = new LinkedHashSet<>(splitCsv(prefLangs));
        return items.stream()
                .map(Dynamo::toMap)
                .filter(u -> blank(country) || country.equals(u.get("country")))
                .filter(u -> blank(language) || languagesOf(u).contains(language))
                .filter(u -> blank(modality) || modality.equals(u.get("modality")) || "both".equals(u.get("modality")))
                .filter(u -> q.isEmpty() || normalize(String.join(" ",
                        str(u.get("name")), str(u.get("profession")), str(u.get("workplace")), str(u.get("city")),
                        str(u.get("bio")), str(u.get("topics")))).contains(q))
                .map(u -> {
                    Map<String, Object> out = toPublic(u);
                    boolean sameCountry = !blank(prefCountry) && prefCountry.equals(u.get("country"));
                    boolean sharesLanguage = languagesOf(u).stream().anyMatch(myLangs::contains);
                    out.put("sameCountry", sameCountry);
                    out.put("sharesLanguage", sharesLanguage);
                    return out;
                })
                .sorted(Comparator
                        .comparingInt((Map<String, Object> u) -> score(u)).reversed()
                        .thenComparing((Map<String, Object> u) -> str(u.get("volunteerSince")), Comparator.reverseOrder()))
                .toList();
    }

    private static int score(Map<String, Object> u) {
        return (Boolean.TRUE.equals(u.get("sharesLanguage")) ? 2 : 0) + (Boolean.TRUE.equals(u.get("sameCountry")) ? 1 : 0);
    }

    /** Datos visibles para otras personas: nunca se expone el correo ni las notas de la ONG. */
    public static Map<String, Object> toPublic(Map<String, Object> user) {
        Map<String, Object> out = new HashMap<>(user);
        PRIVATE.forEach(out::remove);
        out.remove("isAdmin");
        return out;
    }

    public static boolean isApproved(Map<String, Object> user) {
        return user != null && APPROVED.equals(user.get("status"));
    }

    static boolean isListed(Map<String, Object> user) {
        return VOLUNTEER.equals(user.get("role")) && isApproved(user) && !Boolean.TRUE.equals(user.get("paused"));
    }

    // ---------------------------------------------------------------- Internos

    /** Guarda el perfil y mantiene el índice de búsqueda y el contador de voluntarios. */
    private void persist(Map<String, Object> before, Map<String, Object> user) {
        boolean wasListed = before != null && isListed(before);
        boolean listed = isListed(user);
        if (listed) user.put("volunteerArea", user.get("area"));
        else user.remove("volunteerArea");
        save(user);
        if (listed != wasListed) stats.increment(StatsService.VOLUNTEERS, listed ? 1 : -1);
    }

    private void save(Map<String, Object> user) {
        Map<String, Object> clean = new LinkedHashMap<>(user);
        clean.remove("isAdmin");
        Dynamo.client().putItem(PutItemRequest.builder().tableName(table).item(Dynamo.fromMap(clean)).build());
    }

    private static Map<String, Object> withAdminFlag(Map<String, Object> user, AuthUser auth) {
        Map<String, Object> out = new LinkedHashMap<>(user);
        out.put("isAdmin", auth.admin());
        return out;
    }

    static List<String> cleanLanguages(Object raw) {
        Collection<?> values = raw instanceof Collection<?> c ? c
                : raw == null ? List.of() : splitCsv(String.valueOf(raw));
        LinkedHashSet<String> out = new LinkedHashSet<>();
        for (Object v : values) {
            String code = str(v).toLowerCase(Locale.ROOT);
            if (Catalog.validLanguage(code)) out.add(code);
            if (out.size() == 8) break;
        }
        return new ArrayList<>(out);
    }

    private static List<String> languagesOf(Map<String, Object> u) {
        return u.get("languages") instanceof List<?> l ? l.stream().map(String::valueOf).toList() : List.of();
    }

    private static List<String> splitCsv(String s) {
        if (s == null || s.isBlank()) return List.of();
        return List.of(s.split("\\s*,\\s*"));
    }

    private static boolean blank(Object o) {
        return o == null || String.valueOf(o).isBlank();
    }

    private static String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }

    static String normalize(String s) {
        if (s == null) return "";
        return Normalizer.normalize(s, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .trim();
    }
}
