package com.example.digital_fit.dto.Entrenamientos;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;
import com.example.digital_fit.model.Enums.CategoriaEntrenamientoComunidad;
import com.example.digital_fit.model.Enums.NivelEntrenamiento;
import com.fasterxml.jackson.annotation.JsonPropertyOrder;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@JsonPropertyOrder({
        "id",
        "nombre",
        "descripcion",
        "categoria",
        "nivel",
        "duracionEnMinutos"
})
public class EntrenamientoUsuarioDTO {
    private Long id;
    private String nombre;
    private String descripcion;
    private CategoriaEntrenamientoComunidad categoria;
    private NivelEntrenamiento nivel;
    private Integer duracionEnMinutos;

    /** Solo en el detalle: en los listados no se envía. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private List<EjercicioRutinaDTO> ejercicios;
}
