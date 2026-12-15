package cl.golearnme.service;

import cl.golearnme.api.ApiException;
import cl.golearnme.data.Dynamo;
import software.amazon.awssdk.services.dynamodb.model.AttributeValue;
import software.amazon.awssdk.services.dynamodb.model.GetItemRequest;
import software.amazon.awssdk.services.dynamodb.model.Put;
import software.amazon.awssdk.services.dynamodb.model.PutItemRequest;
import software.amazon.awssdk.services.dynamodb.model.QueryRequest;
import software.amazon.awssdk.services.dynamodb.model.TransactWriteItem;
import software.amazon.awssdk.services.dynamodb.model.TransactWriteItemsRequest;
import software.amazon.awssdk.services.dynamodb.model.Update;

import java.time.Instant;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Chat directo entre receptor y voluntario.
 * <ul>
 *   <li>{@code conversations}: PK userId, SK conversationId → bandeja de entrada de cada persona.</li>
 *   <li>{@code messages}: PK conversationId, SK fecha#id → historial ordenado.</li>
 * </ul>
 */
public class ChatService {

    private final String convTable = Dynamo.table("CONVERSATIONS_TABLE", "golearnme-conversations");
    private final String msgTable = Dynamo.table("MESSAGES_TABLE", "golearnme-messages");
    private final UserService users;
    private final StatsService stats;

    public ChatService(UserService users, StatsService stats) {
        this.users = users;
        this.stats = stats;
    }

    public static String conversationId(String a, String b) {
        return a.compareTo(b) < 0 ? a + "_" + b : b + "_" + a;
    }

    public List<Map<String, Object>> inbox(String userId) {
        var res = Dynamo.client().query(QueryRequest.builder()
                .tableName(convTable)
                .keyConditionExpression("userId = :u")
                .expressionAttributeValues(Map.of(":u", Dynamo.s(userId)))
                .build());
        return res.items().stream()
                .map(Dynamo::toMap)
                .sorted((x, y) -> String.valueOf(y.get("updatedAt")).compareTo(String.valueOf(x.get("updatedAt"))))
                .toList();
    }

    /** Abre (o recupera) la conversación entre el usuario y otra persona. */
    public Map<String, Object> open(Map<String, Object> me, String otherId) {
        String myId = (String) me.get("userId");
        if (otherId == null || otherId.isBlank()) throw ApiException.badRequest("user_missing", "Falta la persona con quien conversar");
        if (otherId.equals(myId)) throw ApiException.badRequest("self_chat", "No puedes iniciar un chat contigo mismo");
        Map<String, Object> other = users.find(otherId);
        if (other == null) throw ApiException.notFound("user_not_found", "La persona no existe");
        requireApproved(me);
        if (!UserService.isApproved(other)) throw ApiException.forbidden("other_not_approved", "Esta persona aún no ha sido aprobada por la ONG");

        String convId = conversationId(myId, otherId);
        var existing = Dynamo.client().getItem(GetItemRequest.builder().tableName(convTable)
                .key(Map.of("userId", Dynamo.s(myId), "conversationId", Dynamo.s(convId))).build());
        if (existing.hasItem() && !existing.item().isEmpty()) {
            return Dynamo.toMap(existing.item());
        }

        String now = Instant.now().toString();
        Map<String, Object> mine = inboxEntry(myId, convId, other, now, "");
        Map<String, Object> theirs = inboxEntry(otherId, convId, me, now, "");
        Dynamo.client().transactWriteItems(TransactWriteItemsRequest.builder().transactItems(
                TransactWriteItem.builder().put(Put.builder().tableName(convTable).item(Dynamo.fromMap(mine)).build()).build(),
                TransactWriteItem.builder().put(Put.builder().tableName(convTable).item(Dynamo.fromMap(theirs)).build()).build()
        ).build());
        stats.increment(StatsService.CONNECTIONS, 1);
        return mine;
    }

    public List<Map<String, Object>> messages(String userId, String convId, String after) {
        assertParticipant(userId, convId);
        QueryRequest.Builder q = QueryRequest.builder().tableName(msgTable).limit(200);
        if (after != null && !after.isBlank()) {
            q.keyConditionExpression("conversationId = :c AND sk > :a")
                    .expressionAttributeValues(Map.of(":c", Dynamo.s(convId), ":a", Dynamo.s(after)));
        } else {
            q.keyConditionExpression("conversationId = :c")
                    .expressionAttributeValues(Map.of(":c", Dynamo.s(convId)));
        }
        markRead(userId, convId);
        return Dynamo.client().query(q.build()).items().stream().map(Dynamo::toMap).toList();
    }

    public Map<String, Object> send(Map<String, Object> me, String convId, String text) {
        String myId = (String) me.get("userId");
        String otherId = assertParticipant(myId, convId);
        String clean = text == null ? "" : text.trim();
        if (clean.isEmpty()) throw ApiException.badRequest("message_empty", "El mensaje está vacío");
        if (clean.length() > 2000) throw ApiException.badRequest("message_long", "El mensaje es demasiado largo");

        Map<String, Object> other = users.find(otherId);
        if (other == null) throw ApiException.notFound("user_not_found", "La persona ya no existe");
        requireApproved(me);

        String now = Instant.now().toString();
        Map<String, Object> msg = new LinkedHashMap<>();
        msg.put("conversationId", convId);
        msg.put("sk", now + "#" + UUID.randomUUID().toString().substring(0, 8));
        msg.put("senderId", myId);
        msg.put("senderName", me.get("name"));
        msg.put("text", clean);
        msg.put("createdAt", now);
        Dynamo.client().putItem(PutItemRequest.builder().tableName(msgTable).item(Dynamo.fromMap(msg)).build());

        String preview = clean.length() > 80 ? clean.substring(0, 80) + "…" : clean;
        Dynamo.client().transactWriteItems(TransactWriteItemsRequest.builder().transactItems(
                TransactWriteItem.builder().update(touch(myId, convId, other, now, preview, false)).build(),
                TransactWriteItem.builder().update(touch(otherId, convId, me, now, preview, true)).build()
        ).build());
        stats.increment(StatsService.MESSAGES, 1);
        return msg;
    }

    private Update touch(String ownerId, String convId, Map<String, Object> counterpart, String now,
                         String preview, boolean unread) {
        Map<String, AttributeValue> values = new HashMap<>();
        values.put(":t", Dynamo.s(now));
        values.put(":p", Dynamo.s(preview));
        values.put(":o", Dynamo.s(String.valueOf(counterpart.get("userId"))));
        values.put(":n", Dynamo.s(String.valueOf(counterpart.getOrDefault("name", "Usuario"))));
        values.put(":zero", Dynamo.n(0));
        if (unread) values.put(":one", Dynamo.n(1));
        String expr = "SET updatedAt = :t, lastMessage = :p, otherUserId = :o, otherName = :n, unread = "
                + (unread ? "if_not_exists(unread, :zero) + :one" : ":zero");
        return Update.builder().tableName(convTable)
                .key(Map.of("userId", Dynamo.s(ownerId), "conversationId", Dynamo.s(convId)))
                .updateExpression(expr)
                .expressionAttributeValues(values)
                .build();
    }

    // ---------------------------------------------------------------- Videollamada (señalización WebRTC)

    private static final Set<String> SIGNALS = Set.of("offer", "answer", "reject", "bye");

    /**
     * Guarda una señal WebRTC (oferta, respuesta, rechazo o colgar). El video viaja directo entre
     * los navegadores; por aquí solo pasa la descripción de la sesión. Las señales expiran solas
     * a los 10 minutos gracias al TTL de DynamoDB.
     */
    public Map<String, Object> signal(Map<String, Object> me, String convId, Map<String, Object> body) {
        String myId = (String) me.get("userId");
        assertParticipant(myId, convId);
        requireApproved(me);
        String type = String.valueOf(body.get("type"));
        if (!SIGNALS.contains(type)) throw ApiException.badRequest("signal_invalid", "Señal no válida");
        Object sdp = body.get("sdp");
        if (sdp != null && String.valueOf(sdp).length() > 60_000) throw ApiException.badRequest("signal_invalid", "Señal demasiado grande");

        Instant now = Instant.now();
        Map<String, Object> sig = new LinkedHashMap<>();
        sig.put("conversationId", "SIG#" + convId);
        sig.put("sk", now + "#" + UUID.randomUUID().toString().substring(0, 8));
        sig.put("from", myId);
        sig.put("fromName", me.get("name"));
        sig.put("type", type);
        sig.put("callId", String.valueOf(body.getOrDefault("callId", "")));
        if (sdp != null) sig.put("sdp", String.valueOf(sdp));
        sig.put("createdAt", now.toString());
        sig.put("ttl", now.getEpochSecond() + 600);
        Dynamo.client().putItem(PutItemRequest.builder().tableName(msgTable).item(Dynamo.fromMap(sig)).build());
        sig.remove("ttl");
        return sig;
    }

    /** Señales de la otra persona posteriores a {@code after} (o de los últimos 2 minutos). */
    public List<Map<String, Object>> signals(String userId, String convId, String after) {
        assertParticipant(userId, convId);
        String from = after != null && !after.isBlank() ? after : Instant.now().minusSeconds(120).toString();
        return Dynamo.client().query(QueryRequest.builder().tableName(msgTable)
                        .keyConditionExpression("conversationId = :c AND sk > :a")
                        .expressionAttributeValues(Map.of(":c", Dynamo.s("SIG#" + convId), ":a", Dynamo.s(from)))
                        .build())
                .items().stream().map(Dynamo::toMap)
                .filter(m -> !userId.equals(m.get("from")))
                .peek(m -> m.remove("ttl"))
                .toList();
    }

    /** Indica si dos personas ya tienen una conversación abierta. */
    public boolean connected(String userId, String otherId) {
        var res = Dynamo.client().getItem(GetItemRequest.builder().tableName(convTable)
                .key(Map.of("userId", Dynamo.s(userId), "conversationId", Dynamo.s(conversationId(userId, otherId)))).build());
        return res.hasItem() && !res.item().isEmpty();
    }

    private static void requireApproved(Map<String, Object> me) {
        if (!UserService.isApproved(me) && !Boolean.TRUE.equals(me.get("isAdmin"))) {
            throw ApiException.forbidden("not_approved", "Tu cuenta está en revisión por la ONG. Te avisaremos cuando sea aprobada.");
        }
    }

    private void markRead(String userId, String convId) {
        try {
            Dynamo.client().updateItem(b -> b.tableName(convTable)
                    .key(Map.of("userId", Dynamo.s(userId), "conversationId", Dynamo.s(convId)))
                    .updateExpression("SET unread = :zero")
                    .conditionExpression("attribute_exists(userId)")
                    .expressionAttributeValues(Map.of(":zero", Dynamo.n(0))));
        } catch (RuntimeException ignored) {
            // la conversación aún no existe en la bandeja: nada que marcar
        }
    }

    /** Verifica que el usuario participe en la conversación y devuelve el id de la otra persona. */
    private static String assertParticipant(String userId, String convId) {
        if (convId == null) throw ApiException.notFound("conversation_not_found", "Conversación no encontrada");
        String[] parts = convId.split("_");
        if (parts.length != 2) throw ApiException.notFound("conversation_not_found", "Conversación no encontrada");
        if (parts[0].equals(userId)) return parts[1];
        if (parts[1].equals(userId)) return parts[0];
        throw ApiException.forbidden("not_participant", "No participas en esta conversación");
    }

    private static Map<String, Object> inboxEntry(String ownerId, String convId, Map<String, Object> other,
                                                  String now, String last) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("userId", ownerId);
        m.put("conversationId", convId);
        m.put("otherUserId", other.get("userId"));
        m.put("otherName", other.getOrDefault("name", "Usuario"));
        m.put("otherArea", other.get("area"));
        m.put("otherRole", other.get("role"));
        m.put("otherAvatar", other.get("avatarUrl"));
        m.put("lastMessage", last);
        m.put("unread", 0);
        m.put("updatedAt", now);
        return m;
    }
}
