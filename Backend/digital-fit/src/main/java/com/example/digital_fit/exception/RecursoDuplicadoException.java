package com.example.digital_fit.exception;

/**
 * Excepción lanzada cuando se intenta crear un recurso único ya existente (HTTP 409 Conflict).
 */
public class RecursoDuplicadoException extends RuntimeException {

    public RecursoDuplicadoException(String message) {
        super(message);
    }
}
