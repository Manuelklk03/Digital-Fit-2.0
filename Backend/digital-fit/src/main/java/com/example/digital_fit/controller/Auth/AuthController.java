package com.example.digital_fit.controller.Auth;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.digital_fit.dto.Auth.UsuarioDTO;
import com.example.digital_fit.dto.Auth.UsuarioSesionDTO;
import com.example.digital_fit.service.Auth.AuthService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    private final com.example.digital_fit.config.security.RateLimiterAccionUsuarioService limitador;

    private final com.example.digital_fit.config.security.CaptchaService captcha;
    private final com.example.digital_fit.config.security.TurnstileService turnstile;

    @GetMapping("/reto")
    public com.example.digital_fit.config.security.CaptchaService.Reto reto() {
        return captcha.nuevoReto().conTurnstile(turnstile.claveSitio());
    }

    @PostMapping("/registro")
    public ResponseEntity<String> registrar(@Valid @RequestBody UsuarioDTO usuarioDTO) {
        captcha.verificar(usuarioDTO.getCaptcha());
        turnstile.verificar(usuarioDTO.getTurnstile());
        // Tope de toda la aplicación: no depende de la IP, que detrás de los proxies se puede falsificar.
        limitador.verificarYRegistrar("REGISTRO", "global", 20, 60,
                "Se están creando demasiadas cuentas. Prueba de nuevo en un minuto.");
        authService.registrar(usuarioDTO);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body("Usuario registrado exitosamente");
    }

    @GetMapping("/csrf")
    public ResponseEntity<Void> csrf() {
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public ResponseEntity<UsuarioSesionDTO> me(Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .build();
        }
        return ResponseEntity.status(HttpStatus.OK).body(authService.obtenerSesion(authentication.getName()));
    }
}
