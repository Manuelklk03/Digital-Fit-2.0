package com.example.digital_fit.exception;

import lombok.Getter;

/**
 * Excepción lanzada cuando un usuario supera el límite de frecuencia permitido (HTTP 429).
 */
@Getter
public class DemasiadasPeticionesException extends RuntimeException {

    private final long retryAfterSeconds;

    public DemasiadasPeticionesException(String message, long retryAfterSeconds) {
        super(message);
        this.retryAfterSeconds = Math.max(0L, retryAfterSeconds);
    }
}
