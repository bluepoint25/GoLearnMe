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
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Perfiles de usuario. Un usuario es RECEPTOR (busca ayuda) o VOLUNTARIO (ofrece clases gratis).
 * Los voluntarios llevan el atributo {@code volunteerArea}, que alimenta el índice secundario
 * disperso {@code byArea}: buscar por área es una Query, no un Scan de toda la tabla.
 */
public class UserService {

    public static final String VOLUNTEER = "VOLUNTARIO";
    public static final String RECEIVER = "RECEPTOR";

    private static final Set<String> EDITABLE = Set.of(
            "name", "region", "comuna", "bio", "role", "area", "profession", "workplace",
            "modality", "availability", "avatarUrl", "phonePublic", "topics");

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

    /** Devuelve el perfil del usuario autenticado; si es su primera visita lo crea. */
    public Map<String, Object> getOrCreate(AuthUser auth) {
        Map<String, Object> existing = find(auth.id());
        if (existing != null) {
            return existing;
        }
        Map<String, Object> user = new LinkedHashMap<>();
        user.put("userId", auth.id());
        user.put("email", auth.email());
        user.put("name", auth.name());
        user.put("role", RECEIVER);
        user.put("createdAt", Instant.now().toString());
        try {
            Dynamo.client().putItem(PutItemRequest.builder()
                    .tableName(table)
                    .item(Dynamo.fromMap(user))
                    .conditionExpression("attribute_not_exists(userId)")
                    .build());
            stats.increment(StatsService.USERS, 1);
        } catch (ConditionalCheckFailedException alreadyCreated) {
            return find(auth.id());
        }
        return user;
    }

    public Map<String, Object> update(AuthUser auth, Map<String, Object> body) {
        Map<String, Object> user = new LinkedHashMap<>(getOrCreate(auth));
        boolean wasVolunteer = VOLUNTEER.equals(user.get("role"));

        for (Map.Entry<String, Object> e : body.entrySet()) {
            if (!EDITABLE.contains(e.getKey())) continue;
            Object value = e.getValue();
            if (value instanceof String s) {
                value = s.trim();
                if (s.length() > 1200) throw ApiException.badRequest("El campo " + e.getKey() + " es demasiado largo");
            }
            user.put(e.getKey(), value);
        }

        String name = String.valueOf(user.getOrDefault("name", "")).trim();
        if (name.length() < 2) throw ApiException.badRequest("Ingresa tu nombre");
        Object region = user.get("region");
        if (region != null && !String.valueOf(region).isBlank() && !Catalog.validRegion(String.valueOf(region))) {
            throw ApiException.badRequest("Región no válida");
        }
        String role = String.valueOf(user.getOrDefault("role", RECEIVER));
        if (!VOLUNTEER.equals(role) && !RECEIVER.equals(role)) throw ApiException.badRequest("Rol no válido");

        if (VOLUNTEER.equals(role)) {
            if (!Catalog.validArea((String) user.get("area"))) throw ApiException.badRequest("Elige el área en la que ayudarás");
            if (!Catalog.validRegion((String) user.get("region"))) throw ApiException.badRequest("Elige tu región");
            if (blank(user.get("profession"))) throw ApiException.badRequest("Cuéntanos tu profesión u oficio");
            if (user.get("modality") != null && !Catalog.validModality(String.valueOf(user.get("modality")))) {
                throw ApiException.badRequest("Modalidad no válida");
            }
            user.put("volunteerArea", user.get("area"));
            user.putIfAbsent("volunteerSince", Instant.now().toString());
        } else {
            user.remove("volunteerArea");
        }
        user.put("updatedAt", Instant.now().toString());
        user.put("userId", auth.id());

        Dynamo.client().putItem(PutItemRequest.builder().tableName(table).item(Dynamo.fromMap(user)).build());

        boolean isVolunteer = VOLUNTEER.equals(role);
        if (isVolunteer != wasVolunteer) {
            stats.increment(StatsService.VOLUNTEERS, isVolunteer ? 1 : -1);
        }
        return user;
    }

    public Map<String, Object> publicProfile(String userId) {
        Map<String, Object> user = find(userId);
        if (user == null) throw ApiException.notFound("Perfil no encontrado");
        return toPublic(user);
    }

    public List<Map<String, Object>> searchVolunteers(String area, String region, String query, String modality) {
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
        } while (lastKey != null && !lastKey.isEmpty() && items.size() < 500);

        String q = normalize(query);
        return items.stream()
                .map(Dynamo::toMap)
                .filter(u -> region == null || region.isBlank() || region.equals(u.get("region"))
                        || "Online (todo Chile)".equals(region) && isOnline(u))
                .filter(u -> modality == null || modality.isBlank() || modality.equals(u.get("modality"))
                        || "Ambas".equals(u.get("modality")))
                .filter(u -> q.isEmpty() || normalize(String.join(" ",
                        str(u.get("name")), str(u.get("profession")), str(u.get("workplace")),
                        str(u.get("bio")), str(u.get("area")), str(u.get("topics")))).contains(q))
                .sorted(Comparator.comparing((Map<String, Object> u) -> str(u.get("volunteerSince"))).reversed())
                .map(UserService::toPublic)
                .toList();
    }

    /** Datos visibles para otras personas: nunca se expone el correo. */
    public static Map<String, Object> toPublic(Map<String, Object> user) {
        Map<String, Object> out = new HashMap<>(user);
        out.remove("email");
        out.remove("volunteerArea");
        return out;
    }

    private static boolean isOnline(Map<String, Object> u) {
        Object m = u.get("modality");
        return "Online".equals(m) || "Ambas".equals(m);
    }

    private static boolean blank(Object o) {
        return o == null || String.valueOf(o).isBlank();
    }

    private static String str(Object o) {
        return o == null ? "" : String.valueOf(o);
    }

    static String normalize(String s) {
        if (s == null) return "";
        return Normalizer.normalize(s, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .trim();
    }
}
