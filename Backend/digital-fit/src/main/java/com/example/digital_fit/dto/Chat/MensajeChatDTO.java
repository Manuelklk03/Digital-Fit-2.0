package com.example.digital_fit.dto.Chat;

import java.time.Instant;

/** {@code denuncias} solo llega a los administradores. */
public record MensajeChatDTO(Long id, Long autorId, String autor, String texto, Instant fecha, boolean mio,
        boolean denunciado, Integer denuncias) {
}
