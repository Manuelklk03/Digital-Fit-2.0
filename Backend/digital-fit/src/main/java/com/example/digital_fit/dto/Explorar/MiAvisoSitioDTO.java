package com.example.digital_fit.dto.Explorar;

import java.time.LocalDateTime;

import com.example.digital_fit.model.Enums.EstadoAvisoSitio;
import com.example.digital_fit.model.Enums.TipoElementoOsm;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Vista privada para el propio autor de sus avisos enviados,
 * incluyendo su nota privada y el comentario de moderación.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MiAvisoSitioDTO {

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
    private String notaAutor;
    private String notaOsmUrl;
    private TipoElementoOsm osmResueltoTipo;
    private Long osmResueltoId;
    private Long avisoDuplicadoDeId;
    private String comentarioModeracion;
    private LocalDateTime fechaModeracion;
    private LocalDateTime fechaResolucion;
    private LocalDateTime fechaCreacion;
}
