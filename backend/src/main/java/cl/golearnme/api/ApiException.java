package cl.golearnme.api;

/**
 * Error de negocio que se traduce directamente en una respuesta HTTP.
 * {@code code} es un identificador estable que el frontend traduce al idioma de la persona;
 * {@code message} queda como texto de respaldo.
 */
public class ApiException extends RuntimeException {
    private final int status;
    private final String code;

    public ApiException(int status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public int status() { return status; }
    public String code() { return code; }

    public static ApiException badRequest(String code, String msg) { return new ApiException(400, code, msg); }
    public static ApiException unauthorized() { return new ApiException(401, "login_required", "Debes iniciar sesión"); }
    public static ApiException forbidden(String code, String msg) { return new ApiException(403, code, msg); }
    public static ApiException notFound(String code, String msg) { return new ApiException(404, code, msg); }
}
