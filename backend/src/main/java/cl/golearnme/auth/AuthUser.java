package cl.golearnme.auth;

import java.util.Map;

/**
 * Usuario autenticado extraído de los claims del JWT de Cognito validado por API Gateway.
 * {@code admin} es verdadero si pertenece al grupo de Cognito {@value #ADMIN_GROUP}
 * (el equipo de la ONG que revisa y aprueba solicitudes).
 */
public record AuthUser(String id, String email, String name, boolean admin) {

    public static final String ADMIN_GROUP = "ong-admins";

    public static AuthUser fromClaims(Map<String, String> claims) {
        if (claims == null || claims.get("sub") == null) {
            return null;
        }
        String email = claims.getOrDefault("email", "");
        String name = claims.getOrDefault("name", email.contains("@") ? email.substring(0, email.indexOf('@')) : "Usuario");
        // API Gateway entrega la lista de grupos como texto, por ejemplo "[ong-admins]".
        String groups = claims.getOrDefault("cognito:groups", "");
        boolean admin = groups.replaceAll("[\\[\\]\"]", " ").matches(".*(^|[\\s,])" + ADMIN_GROUP + "([\\s,]|$).*");
        return new AuthUser(claims.get("sub"), email, name, admin);
    }
}
