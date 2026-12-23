package com.example.digital_fit.dto.Explorar;

import com.example.digital_fit.model.Enums.EstadoMiSitio;
import com.example.digital_fit.model.Enums.TipoElementoOsm;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Datos de entrada para guardar en «Mis sitios» bien un objeto de OpenStreetMap
 * ({@code osmTipo} + {@code osmId}) o bien un aviso sin verificar ({@code avisoId}).
 * La instantánea (nombre, coordenadas, dirección, actividades y acceso) la obtiene el servidor.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CrearMiSitioOsmDTO {

    private TipoElementoOsm osmTipo;

    @Positive(message = "El identificador OSM debe ser positivo")
    private Long osmId;

    @Positive(message = "El identificador del aviso debe ser positivo")
    private Long avisoId;

    @Positive(message = "El identificador del centro debe ser positivo")
    private Long centroId;

    @Positive(message = "El identificador del lugar debe ser positivo")
    private Long lugarId;

    @NotNull(message = "El estado personal es obligatorio")
    private EstadoMiSitio estado;

    @Size(max = 1000, message = "La nota privada no puede superar los 1000 caracteres")
    private String notaPrivada;

    @AssertTrue(message = "Indica una sola referencia: OSM (osmTipo y osmId), avisoId, centroId o lugarId")
    public boolean isReferenciaValida() {
        boolean tieneOsm = osmTipo != null && osmId != null;
        if ((osmTipo != null) != (osmId != null)) {
            return false;
        }
        return java.util.stream.Stream.of(tieneOsm, avisoId != null, centroId != null, lugarId != null)
                .filter(Boolean::booleanValue)
                .count() == 1;
    }
}
