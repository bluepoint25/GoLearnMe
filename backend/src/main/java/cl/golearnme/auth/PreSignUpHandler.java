package cl.golearnme.auth;

import com.amazonaws.services.lambda.runtime.Context;
import com.amazonaws.services.lambda.runtime.RequestHandler;

import java.util.HashMap;
import java.util.Map;

/**
 * Trigger "Pre sign-up" de Amazon Cognito: confirma automáticamente a los usuarios
 * para que puedan entrar a la plataforma sin esperar un código por correo.
 */
public class PreSignUpHandler implements RequestHandler<Map<String, Object>, Map<String, Object>> {

    @Override
    @SuppressWarnings("unchecked")
    public Map<String, Object> handleRequest(Map<String, Object> event, Context context) {
        Map<String, Object> response = (Map<String, Object>) event.get("response");
        if (response == null) {
            response = new HashMap<>();
            event.put("response", response);
        }
        response.put("autoConfirmUser", true);
        response.put("autoVerifyEmail", true);
        return event;
    }
}
