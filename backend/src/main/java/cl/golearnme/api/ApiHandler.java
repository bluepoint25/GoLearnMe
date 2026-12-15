package cl.golearnme.api;

import cl.golearnme.auth.AuthUser;
import cl.golearnme.service.AvatarService;
import cl.golearnme.service.Catalog;
import cl.golearnme.service.ChatService;
import cl.golearnme.service.ReviewService;
import cl.golearnme.service.StatsService;
import cl.golearnme.service.UserService;
import com.amazonaws.services.lambda.runtime.Context;
import com.amazonaws.services.lambda.runtime.RequestHandler;
import com.amazonaws.services.lambda.runtime.events.APIGatewayV2HTTPEvent;
import com.amazonaws.services.lambda.runtime.events.APIGatewayV2HTTPResponse;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

/**
 * Punto de entrada único de la API REST de Let’s Study (AWS Lambda + API Gateway HTTP API).
 * API Gateway valida el JWT de Amazon Cognito en las rutas privadas; aquí solo leemos los claims.
 */
public class ApiHandler implements RequestHandler<APIGatewayV2HTTPEvent, APIGatewayV2HTTPResponse> {

    private static final ObjectMapper JSON = new ObjectMapper();

    // Se inicializan una sola vez por contenedor Lambda (reutilizados entre invocaciones).
    private static final StatsService STATS = new StatsService();
    private static final UserService USERS = new UserService(STATS);
    private static final ReviewService REVIEWS = new ReviewService();
    private static final ChatService CHAT = new ChatService(USERS, STATS);
    private static AvatarService avatars;

    @Override
    public APIGatewayV2HTTPResponse handleRequest(APIGatewayV2HTTPEvent event, Context context) {
        try {
            return json(200, route(event));
        } catch (ApiException e) {
            return json(e.status(), Map.of("error", e.getMessage(), "code", e.code()));
        } catch (Exception e) {
            if (context != null) context.getLogger().log("ERROR " + e);
            return json(500, Map.of("error", "Ocurrió un error inesperado, inténtalo nuevamente", "code", "unexpected"));
        }
    }

    Object route(APIGatewayV2HTTPEvent event) throws Exception {
        String routeKey = event.getRouteKey();
        Map<String, String> path = event.getPathParameters() == null ? Map.of() : event.getPathParameters();
        Map<String, String> query = event.getQueryStringParameters() == null ? Map.of() : event.getQueryStringParameters();

        switch (routeKey) {
            // ---------- Rutas públicas ----------
            case "GET /health":
                return Map.of("status", "ok", "service", "letsstudy-api");
            case "GET /catalog":
                return Map.of("areas", Catalog.AREAS, "languages", Catalog.LANGUAGES, "levels", Catalog.LEVELS, "modalities", Catalog.MODALITIES);
            case "GET /stats":
                return STATS.all();
            case "POST /stats/visit":
                STATS.increment(StatsService.VISITS, 1);
                return Map.of("ok", true);
            case "GET /reviews":
                return REVIEWS.latest(20);
            case "GET /volunteers":
                return USERS.searchVolunteers(query.get("area"), query.get("country"), query.get("lang"), query.get("q"),
                        query.get("modality"), query.get("myCountry"), query.get("myLangs"));
            case "GET /volunteers/{id}":
                return USERS.publicProfile(path.get("id"));
            default:
                break;
        }

        // ---------- Rutas privadas (JWT Cognito) ----------
        AuthUser auth = authUser(event);
        if (auth == null) throw ApiException.unauthorized();
        Map<String, Object> body = body(event);

        return switch (routeKey) {
            case "GET /me" -> USERS.getOrCreate(auth);
            case "PUT /me" -> USERS.update(auth, body);
            case "POST /me/avatar" -> avatarService().uploadUrl(auth.id(), String.valueOf(body.get("contentType")));
            case "POST /reviews" -> REVIEWS.create(USERS.getOrCreate(auth), body);
            case "GET /conversations" -> CHAT.inbox(auth.id());
            case "POST /conversations" -> CHAT.open(USERS.getOrCreate(auth), (String) body.get("userId"));
            case "GET /conversations/{id}/messages" -> CHAT.messages(auth.id(), path.get("id"), query.get("after"));
            case "POST /conversations/{id}/messages" ->
                    CHAT.send(USERS.getOrCreate(auth), path.get("id"), (String) body.get("text"));
            case "GET /conversations/{id}/signal" -> CHAT.signals(auth.id(), path.get("id"), query.get("after"));
            case "POST /conversations/{id}/signal" -> CHAT.signal(USERS.getOrCreate(auth), path.get("id"), body);
            case "GET /people/{id}" ->
                    USERS.profileFor(auth, path.get("id"), CHAT.connected(auth.id(), path.get("id")));
            case "GET /admin/requests" -> USERS.requests(auth, query.get("status"));
            case "POST /admin/requests/{id}" -> USERS.decide(auth, path.get("id"), body);
            default -> throw ApiException.notFound("route_not_found", "Ruta no encontrada: " + routeKey);
        };
    }

    private static synchronized AvatarService avatarService() {
        if (avatars == null) avatars = new AvatarService();
        return avatars;
    }

    private static AuthUser authUser(APIGatewayV2HTTPEvent event) {
        var ctx = event.getRequestContext();
        if (ctx == null || ctx.getAuthorizer() == null || ctx.getAuthorizer().getJwt() == null) return null;
        return AuthUser.fromClaims(ctx.getAuthorizer().getJwt().getClaims());
    }

    private static Map<String, Object> body(APIGatewayV2HTTPEvent event) throws Exception {
        String raw = event.getBody();
        if (raw == null || raw.isBlank()) return new HashMap<>();
        if (event.getIsBase64Encoded()) raw = new String(Base64.getDecoder().decode(raw));
        try {
            return JSON.readValue(raw, new TypeReference<>() {});
        } catch (Exception e) {
            throw ApiException.badRequest("bad_json", "JSON inválido");
        }
    }

    private static APIGatewayV2HTTPResponse json(int status, Object payload) {
        try {
            return APIGatewayV2HTTPResponse.builder()
                    .withStatusCode(status)
                    .withHeaders(Map.of("Content-Type", "application/json; charset=utf-8"))
                    .withBody(JSON.writeValueAsString(payload))
                    .build();
        } catch (Exception e) {
            return APIGatewayV2HTTPResponse.builder().withStatusCode(500).withBody("{\"error\":\"serialización\"}").build();
        }
    }
}
