package com.example.digital_fit.dto.Explorar;

import com.example.digital_fit.model.Enums.EstadoMiSitio;
import com.example.digital_fit.model.Enums.TipoElementoOsm;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Datos de entrada para guardar un sitio OpenStreetMap en «Mis sitios».
 * La instantánea (nombre, coordenadas, dirección, actividades y acceso) la obtiene el servidor.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CrearMiSitioOsmDTO {

    @NotNull(message = "El tipo de elemento OSM es obligatorio")
    private TipoElementoOsm osmTipo;

    @NotNull(message = "El identificador OSM es obligatorio")
    @Positive(message = "El identificador OSM debe ser positivo")
    private Long osmId;

    @NotNull(message = "El estado personal es obligatorio")
    private EstadoMiSitio estado;

    @Size(max = 1000, message = "La nota privada no puede superar los 1000 caracteres")
    private String notaPrivada;
}
