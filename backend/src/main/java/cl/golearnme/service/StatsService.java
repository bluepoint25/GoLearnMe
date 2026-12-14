package cl.golearnme.service;

import cl.golearnme.data.Dynamo;
import software.amazon.awssdk.services.dynamodb.model.AttributeValue;
import software.amazon.awssdk.services.dynamodb.model.BatchGetItemRequest;
import software.amazon.awssdk.services.dynamodb.model.KeysAndAttributes;
import software.amazon.awssdk.services.dynamodb.model.UpdateItemRequest;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Contadores atómicos de uso de la plataforma (visitas, usuarios, voluntarios, conexiones, mensajes). */
public class StatsService {

    public static final String VISITS = "visits";
    public static final String USERS = "users";
    public static final String VOLUNTEERS = "volunteers";
    public static final String CONNECTIONS = "connections";
    public static final String MESSAGES = "messages";
    private static final List<String> ALL = List.of(VISITS, USERS, VOLUNTEERS, CONNECTIONS, MESSAGES);

    private final String table = Dynamo.table("STATS_TABLE", "golearnme-stats");

    public void increment(String counter, long delta) {
        Dynamo.client().updateItem(UpdateItemRequest.builder()
                .tableName(table)
                .key(Map.of("id", Dynamo.s(counter)))
                .updateExpression("ADD #v :d")
                .expressionAttributeNames(Map.of("#v", "value"))
                .expressionAttributeValues(Map.of(":d", Dynamo.n(delta)))
                .build());
    }

    public Map<String, Object> all() {
        List<Map<String, AttributeValue>> keys = ALL.stream()
                .map(k -> Map.of("id", Dynamo.s(k)))
                .toList();
        var result = Dynamo.client().batchGetItem(BatchGetItemRequest.builder()
                .requestItems(Map.of(table, KeysAndAttributes.builder().keys(keys).build()))
                .build());
        Map<String, Object> out = new LinkedHashMap<>();
        ALL.forEach(k -> out.put(k, 0L));
        result.responses().getOrDefault(table, List.of()).forEach(item ->
                out.put(item.get("id").s(), Long.parseLong(item.get("value").n())));
        return out;
    }
}
