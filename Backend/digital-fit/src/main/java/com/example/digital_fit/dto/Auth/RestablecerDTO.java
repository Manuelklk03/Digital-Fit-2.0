package com.example.digital_fit.dto.Auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class RestablecerDTO {

    @NotBlank
    @Size(max = 254)
    private String email;

    @NotBlank
    @Size(max = 10)
    private String codigo;

    @NotBlank(message = "La contraseña es obligatoria")
    @Size(min = 6, max = 72, message = "La contraseña debe tener entre 6 y 72 caracteres")
    private String password;

    /** Solución del reto de GET /api/auth/reto. */
    private String captcha;

    /** Token del widget de Cloudflare, si está activo. */
    private String turnstile;

    /** Identificador que devolvió POST /api/auth/codigo. */
    private String solicitud;
}
