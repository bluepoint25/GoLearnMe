package cl.golearnme.service;

import cl.golearnme.api.ApiException;
import cl.golearnme.data.Dynamo;
import software.amazon.awssdk.services.dynamodb.model.PutItemRequest;
import software.amazon.awssdk.services.dynamodb.model.QueryRequest;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Comentarios sobre la plataforma que se muestran en el carrusel. */
public class ReviewService {

    private static final String PK = "REVIEW";
    private final String table = Dynamo.table("REVIEWS_TABLE", "golearnme-reviews");

    public List<Map<String, Object>> latest(int limit) {
        var result = Dynamo.client().query(QueryRequest.builder()
                .tableName(table)
                .keyConditionExpression("pk = :pk")
                .expressionAttributeValues(Map.of(":pk", Dynamo.s(PK)))
                .scanIndexForward(false)
                .limit(limit)
                .build());
        return result.items().stream().map(item -> {
            Map<String, Object> m = Dynamo.toMap(item);
            m.remove("pk");
            m.put("id", m.remove("sk"));
            return m;
        }).toList();
    }

    public Map<String, Object> create(Map<String, Object> user, Map<String, Object> body) {
        String text = String.valueOf(body.getOrDefault("text", "")).trim();
        if (text.length() < 10 || text.length() > 400) {
            throw ApiException.badRequest("review_length", "El comentario debe tener entre 10 y 400 caracteres");
        }
        int rating = body.get("rating") instanceof Number n ? n.intValue() : 5;
        if (rating < 1 || rating > 5) {
            throw ApiException.badRequest("review_rating", "La calificación debe ser de 1 a 5");
        }
        String now = Instant.now().toString();
        Map<String, Object> review = new LinkedHashMap<>();
        review.put("pk", PK);
        review.put("sk", now + "#" + UUID.randomUUID().toString().substring(0, 8));
        review.put("userId", user.get("userId"));
        review.put("name", user.get("name"));
        review.put("role", user.getOrDefault("role", "RECEPTOR"));
        review.put("country", user.get("country"));
        review.put("text", text);
        review.put("rating", rating);
        review.put("createdAt", now);
        Dynamo.client().putItem(PutItemRequest.builder().tableName(table).item(Dynamo.fromMap(review)).build());
        review.remove("pk");
        review.put("id", review.remove("sk"));
        return review;
    }
}
