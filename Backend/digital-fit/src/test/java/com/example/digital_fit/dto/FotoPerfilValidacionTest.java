package com.example.digital_fit.dto;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;

class FotoPerfilValidacionTest {

    private boolean valida(String foto) {
        try (var fabrica = Validation.buildDefaultValidatorFactory()) {
            return fabrica.getValidator().validate(new FotoPerfilDTO(foto)).isEmpty();
        }
    }

    @Test
    void soloAdmiteImagenesPequenasEnBase64() {
        assertTrue(valida("data:image/jpeg;base64,/9j/4AAQSkZJRg=="));
        assertFalse(valida("data:image/svg+xml;base64,PHN2Zz4="));
        assertFalse(valida("https://example.test/foto.jpg"));
        assertFalse(valida("data:image/jpeg;base64," + "A".repeat(100_000)));
        assertFalse(valida(null));
    }
}
