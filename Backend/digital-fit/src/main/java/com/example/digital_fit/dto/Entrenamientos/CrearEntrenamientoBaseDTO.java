package com.example.digital_fit.dto.Entrenamientos;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotBlank;
import com.example.digital_fit.model.Enums.CategoriaEntrenamientoComunidad;
import com.example.digital_fit.model.Enums.NivelEntrenamiento;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class CrearEntrenamientoBaseDTO {

    @NotBlank(message = "El nombre es obligatorio")
    @Size(max = 255, message = "El nombre no puede tener más de 255 caracteres")
    private String nombre;
    @NotBlank(message = "La descripción es obligatoria")
    @Size(max = 1500, message = "La descripción no puede tener más de 1500 caracteres")
    private String descripcion;
    private CategoriaEntrenamientoComunidad categoria;
    private NivelEntrenamiento nivel;
    @Positive(message = "La duración debe ser mayor que 0")
    @Max(value = 1440, message = "La duración no puede pasar de 1440 minutos")
    private Integer duracionEnMinutos;
}