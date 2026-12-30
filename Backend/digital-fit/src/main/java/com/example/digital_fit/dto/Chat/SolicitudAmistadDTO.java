package com.example.digital_fit.dto.Chat;

import jakarta.validation.constraints.Size;

/** Se pide por id (desde el chat) o por nombre de usuario exacto. */
public record SolicitudAmistadDTO(Long usuarioId, @Size(max = 50) String username) {
}
