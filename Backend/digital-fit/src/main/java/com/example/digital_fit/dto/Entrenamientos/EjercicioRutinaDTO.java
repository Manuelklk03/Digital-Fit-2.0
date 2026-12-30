package com.example.digital_fit.dto.Entrenamientos;

import com.example.digital_fit.model.Entrenamientos.EjercicioRutina;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

public record EjercicioRutinaDTO(
        @NotBlank @Size(max = 80) @Pattern(regexp = "[A-Za-z0-9_-]+") String ejercicioId,
        @NotNull @Min(1) @Max(20) Integer series,
        @NotBlank @Size(max = 20) String repeticiones,
        @Min(0) @Max(600) Integer descanso) {

    public static List<EjercicioRutinaDTO> de(List<EjercicioRutina> ejercicios) {
        return ejercicios.stream()
                .map(e -> new EjercicioRutinaDTO(e.getEjercicioId(), e.getSeries(), e.getRepeticiones(), e.getDescanso()))
                .toList();
    }
}
