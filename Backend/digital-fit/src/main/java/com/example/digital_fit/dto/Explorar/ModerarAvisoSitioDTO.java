package com.example.digital_fit.dto.Explorar;

import com.example.digital_fit.model.Enums.AccionModeracionAviso;
import com.example.digital_fit.model.Enums.TipoElementoOsm;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Petición de moderación ejecutada por un administrador sobre un aviso de sitio.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ModerarAvisoSitioDTO {

    @NotNull(message = "La acción de moderación es obligatoria")
    private AccionModeracionAviso accion;

    private TipoElementoOsm osmTipo;

    @Positive(message = "El identificador OSM debe ser positivo")
    private Long osmId;

    @Positive(message = "El identificador del aviso duplicado debe ser positivo")
    private Long avisoDuplicadoDeId;

    @Size(max = 500, message = "La URL de la nota OSM no puede superar los 500 caracteres")
    private String notaOsmUrl;

    @Size(max = 500, message = "El comentario de moderación no puede superar los 500 caracteres")
    private String comentarioModeracion;
}
