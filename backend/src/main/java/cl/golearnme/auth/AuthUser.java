package cl.golearnme.auth;

import java.util.Map;

/** Usuario autenticado extraído de los claims del JWT de Cognito validado por API Gateway. */
public record AuthUser(String id, String email, String name) {

    public static AuthUser fromClaims(Map<String, String> claims) {
        if (claims == null || claims.get("sub") == null) {
            return null;
        }
        String email = claims.getOrDefault("email", "");
        String name = claims.getOrDefault("name", email.contains("@") ? email.substring(0, email.indexOf('@')) : "Usuario");
        return new AuthUser(claims.get("sub"), email, name);
    }
}
