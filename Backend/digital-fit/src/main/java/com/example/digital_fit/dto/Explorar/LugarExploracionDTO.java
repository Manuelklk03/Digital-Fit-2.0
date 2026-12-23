package com.example.digital_fit.dto.Explorar;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import com.example.digital_fit.model.Enums.TipoElementoOsm;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LugarExploracionDTO {

    private Long id;

    private Long osmId;

    private TipoElementoOsm osmTipo;

    private String nombre;

    private String categoria; // GIMNASIO, CALISTENIA, POLIDEPORTIVO, PISCINA, PING_PONG, PADEL, TENIS, SKATE, ESCALADA, OTRO

    private List<String> actividades;

    private String tipoOrigen; // LOCAL_PRIVADO, LOCAL_PUBLICO, OSM

    private String direccion;

    private Double latitud;

    private Double longitud;

    private String telefono;

    private String horario;

    private Double precioMensual;

    private String equipamiento;

    /** Valores de la etiqueta {@code sport} de OpenStreetMap; los traduce la interfaz. */
    private List<String> deportes;

    private String acceso; // Valor normalizado del tag OSM access (public, private, yes...), null si desconocido

    private Double distanciaKm;

    /** OpenStreetMap no le da nombre: el que se muestra es descriptivo. */
    @com.fasterxml.jackson.annotation.JsonIgnore
    private boolean sinNombre;
}
