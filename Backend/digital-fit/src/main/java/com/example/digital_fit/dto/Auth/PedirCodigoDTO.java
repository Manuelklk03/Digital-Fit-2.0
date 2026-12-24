package com.example.digital_fit.dto.Auth;

import com.example.digital_fit.config.security.CodigoCorreoService.Motivo;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class PedirCodigoDTO {

    @NotBlank(message = "El email es obligatorio")
    @Email(message = "El email debe de llevar formato correcto.")
    @Size(max = 254, message = "El email es demasiado largo")
    private String email;

    @NotNull
    private Motivo motivo;

    /** es, ca, en o fr; cualquier otro valor se trata como es. */
    @Size(max = 5)
    private String idioma;

    /** Solución del reto de GET /api/auth/reto. */
    private String captcha;

    private String turnstile;
}
