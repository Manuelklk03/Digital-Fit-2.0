package com.example.digital_fit.dto.Auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class UsuarioDTO {

    @NotBlank(message = "El nombre de usuario es obligatorio")
    @Size(max = 50, message = "El nombre de usuario no puede superar los 50 caracteres")
    @jakarta.validation.constraints.Pattern(regexp = "[A-Za-z0-9._-]+",
            message = "El usuario solo admite letras sin acento, números, punto, guion y guion bajo")
    private String username;

    @NotBlank(message = "El email es obligatorio")
    @Email(message = "El email debe de llevar formato correcto.")
    @Size(max = 254, message = "El email es demasiado largo")
    private String email;

    @NotBlank(message = "La contraseña es obligatoria")
    @Size(min = 6, max = 72, message = "La contraseña debe tener entre 6 y 72 caracteres")
    private String password;

    @jakarta.validation.constraints.AssertTrue(message = "Tienes que aceptar los términos de uso")
    private boolean aceptaTerminos;

    /** Solución del reto de GET /api/auth/reto. */
    private String captcha;

    /** Token del widget de Cloudflare, si está activo. */
    private String turnstile;

    /** Código recibido por correo, si el envío está activo. */
    private String codigo;

    /** Identificador que devolvió POST /api/auth/codigo. */
    private String solicitud;
}
