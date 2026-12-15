package cl.golearnme.service;

import cl.golearnme.api.ApiException;
import cl.golearnme.auth.AuthUser;
import cl.golearnme.auth.PreSignUpHandler;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class LogicTest {

    @Test
    void conversationIdIsTheSameFromBothSides() {
        assertEquals(ChatService.conversationId("ana", "beto"), ChatService.conversationId("beto", "ana"));
    }

    @Test
    void searchIgnoresAccentsAndCase() {
        assertEquals("musica clasica", UserService.normalize("  Música CLÁSICA "));
    }

    @Test
    void publicProfileHidesEmailAndOngNotes() {
        Map<String, Object> pub = UserService.toPublic(Map.of("userId", "1", "email", "a@b.cl", "name", "Ana",
                "reviewNote", "nota interna", "reviewerId", "admin-sub", "reviewedBy", "Equipo Let’s Study"));
        assertFalse(pub.containsKey("reviewerId"));
        assertFalse(pub.containsKey("reviewedBy"));
        assertFalse(pub.containsKey("email"));
        assertFalse(pub.containsKey("reviewNote"));
        assertEquals("Ana", pub.get("name"));
    }

    @Test
    void authUserReadsNameAndAdminGroup() {
        AuthUser u = AuthUser.fromClaims(Map.of("sub", "abc", "email", "pepa@correo.cl"));
        assertEquals("Usuario", u.name());
        assertFalse(u.name().contains("pepa"), "el correo nunca debe convertirse en nombre visible");
        assertFalse(u.admin());
        assertTrue(AuthUser.fromClaims(Map.of("sub", "x", "cognito:groups", "[ong-admins]")).admin());
        assertFalse(AuthUser.fromClaims(Map.of("sub", "x", "cognito:groups", "[ong-admins-old]")).admin());
        assertNull(AuthUser.fromClaims(Map.of()));
    }

    @Test
    void preSignUpAutoConfirms() {
        Map<String, Object> event = new HashMap<>();
        event.put("response", new HashMap<String, Object>());
        Map<String, Object> out = new PreSignUpHandler().handleRequest(event, null);
        assertEquals(true, ((Map<?, ?>) out.get("response")).get("autoConfirmUser"));
    }

    @Test
    void catalogValidatesCountriesAndLanguages() {
        assertTrue(Catalog.validCountry("CL"));
        assertTrue(Catalog.validCountry("JP"));
        assertFalse(Catalog.validCountry("XX"));
        assertEquals(List.of("es", "en"), UserService.cleanLanguages(List.of("ES", "en", "klingon", "es")));
    }

    @Test
    void beneficiaryMustExplainTheProblem() {
        Map<String, Object> u = new HashMap<>(Map.of("name", "Ana", "country", "MX", "languages", List.of("es"),
                "role", UserService.RECEIVER, "learnArea", "math", "level", "basic", "problem", "corto"));
        ApiException e = assertThrows(ApiException.class, () -> UserService.validate(u));
        assertEquals("problem_required", e.code());
        u.put("problem", "No entiendo las fracciones y tengo prueba la próxima semana");
        assertDoesNotThrow(() -> UserService.validate(u));
    }

    @Test
    void volunteerNeedsAreaProfessionAndModality() {
        Map<String, Object> u = new HashMap<>(Map.of("name", "Leo", "country", "BR", "languages", List.of("pt", "es"),
                "role", UserService.VOLUNTEER, "area", "it", "profession", "Ingeniero"));
        assertEquals("modality_required", assertThrows(ApiException.class, () -> UserService.validate(u)).code());
        u.put("modality", "online");
        assertDoesNotThrow(() -> UserService.validate(u));
    }

    @Test
    void onlyApprovedVolunteersAreListed() {
        assertFalse(UserService.isListed(Map.of("role", "VOLUNTARIO", "status", "PENDIENTE")));
        assertFalse(UserService.isListed(Map.of("role", "RECEPTOR", "status", "APROBADO")));
        assertTrue(UserService.isListed(Map.of("role", "VOLUNTARIO", "status", "APROBADO")));
    }
}
