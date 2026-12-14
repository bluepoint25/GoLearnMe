package cl.golearnme.data;

import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.services.dynamodb.DynamoDbClient;
import software.amazon.awssdk.services.dynamodb.model.AttributeValue;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Cliente DynamoDB compartido y conversión entre items DynamoDB y mapas JSON. */
public final class Dynamo {

    private static final DynamoDbClient CLIENT = DynamoDbClient.builder()
            .httpClient(UrlConnectionHttpClient.create())
            .build();

    private Dynamo() {}

    public static DynamoDbClient client() {
        return CLIENT;
    }

    public static String table(String envName, String fallback) {
        String value = System.getenv(envName);
        return value == null || value.isBlank() ? fallback : value;
    }

    public static AttributeValue s(String value) {
        return AttributeValue.fromS(value);
    }

    public static AttributeValue n(long value) {
        return AttributeValue.fromN(Long.toString(value));
    }

    /** Convierte un item de DynamoDB en un mapa serializable a JSON. */
    public static Map<String, Object> toMap(Map<String, AttributeValue> item) {
        Map<String, Object> out = new LinkedHashMap<>();
        if (item == null) {
            return out;
        }
        item.forEach((k, v) -> out.put(k, toJava(v)));
        return out;
    }

    private static Object toJava(AttributeValue v) {
        if (v.s() != null) return v.s();
        if (v.n() != null) {
            String n = v.n();
            return n.contains(".") ? Double.parseDouble(n) : Long.parseLong(n);
        }
        if (v.bool() != null) return v.bool();
        if (v.hasL()) {
            List<Object> list = new ArrayList<>();
            v.l().forEach(e -> list.add(toJava(e)));
            return list;
        }
        if (v.hasM()) return toMap(v.m());
        if (v.hasSs()) return new ArrayList<>(v.ss());
        return null;
    }

    /** Convierte un mapa (desde JSON) en un item DynamoDB, ignorando nulos y textos vacíos. */
    public static Map<String, AttributeValue> fromMap(Map<String, Object> map) {
        Map<String, AttributeValue> out = new LinkedHashMap<>();
        map.forEach((k, v) -> {
            AttributeValue av = toAttr(v);
            if (av != null) out.put(k, av);
        });
        return out;
    }

    @SuppressWarnings("unchecked")
    private static AttributeValue toAttr(Object v) {
        if (v == null) return null;
        if (v instanceof String str) return str.isBlank() ? null : AttributeValue.fromS(str);
        if (v instanceof Boolean b) return AttributeValue.fromBool(b);
        if (v instanceof Number num) return AttributeValue.fromN(num.toString());
        if (v instanceof List<?> list) {
            List<AttributeValue> items = new ArrayList<>();
            for (Object o : list) {
                AttributeValue av = toAttr(o);
                if (av != null) items.add(av);
            }
            return AttributeValue.fromL(items);
        }
        if (v instanceof Map<?, ?> m) return AttributeValue.fromM(fromMap((Map<String, Object>) m));
        return AttributeValue.fromS(v.toString());
    }
}
