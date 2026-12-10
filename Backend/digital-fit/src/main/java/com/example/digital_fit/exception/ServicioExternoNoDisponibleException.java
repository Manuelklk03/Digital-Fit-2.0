package com.example.digital_fit.exception;

/**
 * Excepción lanzada cuando un servicio externo requerido (como Overpass API) no responde o falla.
 */
public class ServicioExternoNoDisponibleException extends RuntimeException {

    public ServicioExternoNoDisponibleException(String message) {
        super(message);
    }
}
