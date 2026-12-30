package com.example.digital_fit.dto.Chat;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record NuevoMensajeDTO(@NotBlank @Size(max = 500) String texto) {
}
