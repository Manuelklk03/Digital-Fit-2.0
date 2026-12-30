package com.example.digital_fit.dto.Chat;

/** Mensajes privados sin leer que ha mandado un amigo. */
public record SinLeerDTO(Long amigoId, long total) {
}
