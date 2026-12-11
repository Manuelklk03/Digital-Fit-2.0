package com.example.digital_fit.dto.Explorar;

import java.time.LocalDateTime;

import com.example.digital_fit.model.Enums.EstadoAvisoSitio;
import com.example.digital_fit.model.Enums.TipoElementoOsm;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Vista pública de un aviso sobre sitio ausente en OSM.
 * Nunca expone identidad del autor ni su nota privada para moderación,
 * y distingue explícitamente su origen de los objetos verificados de OSM.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AvisoSitioPublicoDTO {

    private Long id;
    private String tipoOrigen;
    private String marca;
    private boolean verificado;
    private EstadoAvisoSitio estado;
    private String nombre;
    private String actividad;
    private Double latitud;
    private Double longitud;
    private String direccionAproximada;
    private String notaOsmUrl;
    private TipoElementoOsm osmResueltoTipo;
    private Long osmResueltoId;
    private Long avisoDuplicadoDeId;
    private Double distanciaKm;
    private LocalDateTime fechaCreacion;
    private LocalDateTime fechaResolucion;
}
