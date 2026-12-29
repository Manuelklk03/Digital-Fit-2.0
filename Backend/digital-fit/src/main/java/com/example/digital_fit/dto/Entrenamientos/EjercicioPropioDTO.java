package com.example.digital_fit.dto.Entrenamientos;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EjercicioPropioDTO(
        Long id,
        @NotBlank @Size(max = 100) String nombre,
        @NotBlank @Size(max = 30) @Pattern(regexp = "[a-z_]+") String musculo,
        @Size(max = 30) @Pattern(regexp = "[a-z_]+") String material,
        @Size(max = 1500) String pasos,
        @NotNull @Valid PosturasDTO posturas,
        // Solo una imagen incrustada: nunca una dirección externa.
        @Size(max = 40000) @Pattern(regexp = "data:image/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+") String miniatura) {
}
