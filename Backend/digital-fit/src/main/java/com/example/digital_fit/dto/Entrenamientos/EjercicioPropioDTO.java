package com.example.digital_fit.dto.Entrenamientos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EjercicioPropioDTO(
        Long id,
        @NotBlank @Size(max = 100) String nombre,
        @NotBlank @Size(max = 30) @Pattern(regexp = "[a-z_]+") String musculo,
        @Size(max = 30) @Pattern(regexp = "[a-z_]+") String material,
        @Size(max = 1500) String pasos) {
}
