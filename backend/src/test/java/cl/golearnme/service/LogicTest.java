package cl.golearnme.service;

import cl.golearnme.auth.AuthUser;
import cl.golearnme.auth.PreSignUpHandler;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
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
    void publicProfileHidesEmail() {
        Map<String, Object> pub = UserService.toPublic(Map.of("userId", "1", "email", "a@b.cl", "name", "Ana"));
        assertFalse(pub.containsKey("email"));
        assertEquals("Ana", pub.get("name"));
    }

    @Test
    void authUserFallsBackToEmailPrefix() {
        AuthUser u = AuthUser.fromClaims(Map.of("sub", "abc", "email", "pepa@correo.cl"));
        assertEquals("pepa", u.name());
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
    void catalogContainsRequestedAreas() {
        for (String a : new String[]{"Informática", "Medicina", "Abogacía", "Redes y Telecomunicaciones", "Finanzas",
                "Comercial y Ventas", "Logística", "Teatro y Artes Escénicas", "Matemáticas", "Idiomas", "Música"}) {
            assertTrue(Catalog.validArea(a), a);
        }
        assertEquals(17, Catalog.REGIONS.size());
    }
}
