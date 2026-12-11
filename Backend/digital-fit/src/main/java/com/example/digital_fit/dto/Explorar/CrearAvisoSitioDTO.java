package com.example.digital_fit.dto.Explorar;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Datos mínimos enviados por el usuario para comunicar un sitio ausente en OpenStreetMap.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CrearAvisoSitioDTO {

    @NotBlank(message = "El nombre del sitio es obligatorio")
    @Size(min = 3, max = 120, message = "El nombre debe tener entre 3 y 120 caracteres")
    private String nombre;

    @NotBlank(message = "La actividad es obligatoria")
    @Size(max = 32, message = "El código de actividad no puede superar los 32 caracteres")
    private String actividad;

    @NotNull(message = "La latitud es obligatoria")
    @DecimalMin(value = "-90.0", message = "La latitud mínima es -90.0")
    @DecimalMax(value = "90.0", message = "La latitud máxima es 90.0")
    private Double latitud;

    @NotNull(message = "La longitud es obligatoria")
    @DecimalMin(value = "-180.0", message = "La longitud mínima es -180.0")
    @DecimalMax(value = "180.0", message = "La longitud máxima es 180.0")
    private Double longitud;

    @Size(max = 255, message = "La dirección aproximada no puede superar los 255 caracteres")
    private String direccionAproximada;

    @Size(max = 500, message = "La nota para moderación no puede superar los 500 caracteres")
    private String notaAutor;
}
