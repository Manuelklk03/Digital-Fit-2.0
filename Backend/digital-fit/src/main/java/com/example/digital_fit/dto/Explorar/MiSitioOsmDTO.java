package com.example.digital_fit.dto.Explorar;

import java.time.LocalDateTime;
import java.util.List;

import com.example.digital_fit.model.Enums.EstadoAvisoSitio;
import com.example.digital_fit.model.Enums.EstadoMiSitio;
import com.example.digital_fit.model.Enums.TipoElementoOsm;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Representación de salida de un sitio OpenStreetMap o un aviso sin verificar guardado en «Mis sitios».
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MiSitioOsmDTO {

    private Long id;
    private String tipoReferencia;
    private boolean verificado;
    private String marca;
    private TipoElementoOsm osmTipo;
    private Long osmId;
    private Long avisoId;
    private Long centroId;
    private Long lugarId;
    private EstadoAvisoSitio estadoAviso;
    private EstadoMiSitio estado;
    private String notaPrivada;
    private String nombre;
    private Double latitud;
    private Double longitud;
    private String direccion;
    private List<String> actividades;
    private String acceso;
    private boolean referenciaObsoleta;
    private String motivoObsolescencia;
    private LocalDateTime fechaActualizacionOsm;
    private LocalDateTime fechaCreacion;
}
