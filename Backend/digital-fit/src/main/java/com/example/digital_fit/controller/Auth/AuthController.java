package com.example.digital_fit.controller.Auth;

import com.example.digital_fit.config.security.CodigoCorreoService.Motivo;
import com.example.digital_fit.dto.Auth.PedirCodigoDTO;
import com.example.digital_fit.dto.Auth.RestablecerDTO;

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

    private final com.example.digital_fit.config.security.CodigoCorreoService correo;
    private final com.example.digital_fit.service.Auth.CuentaService cuentas;
    private final org.springframework.security.core.session.SessionRegistry sesiones;

    @GetMapping("/reto")
    public com.example.digital_fit.config.security.CaptchaService.Reto reto() {
        return captcha.nuevoReto().conOpciones(turnstile.claveSitio(), correo.activo());
    }

    @PostMapping("/registro")
    public ResponseEntity<String> registrar(@Valid @RequestBody UsuarioDTO usuarioDTO,
            jakarta.servlet.http.HttpServletRequest peticion) {
        captcha.verificar(usuarioDTO.getCaptcha());
        turnstile.verificar(usuarioDTO.getTurnstile());
        if (correo.activo()) {
            correo.comprobar(Motivo.REGISTRO, usuarioDTO.getEmail(), usuarioDTO.getSolicitud(), usuarioDTO.getCodigo());
        }
        // Tope de toda la aplicación: no depende de la IP, que detrás de los proxies se puede falsificar.
        limitador.verificarYRegistrar("REGISTRO", "global", 20, 60,
                "Se están creando demasiadas cuentas. Prueba de nuevo en un minuto.");
        authService.registrar(usuarioDTO);
        correo.consumir(usuarioDTO.getSolicitud());
        abrirSesion(peticion, usuarioDTO);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body("Usuario registrado exitosamente");
    }

    /**
     * La cuenta recién creada entra sin pasar por el acceso: el captcha ya se comprobó y su token vale una sola vez.
     * La sesión se anota en el registro para que cambiar la contraseña también la cierre.
     */
    private void abrirSesion(jakarta.servlet.http.HttpServletRequest peticion, UsuarioDTO usuario) {
        try {
            peticion.login(usuario.getUsername(), usuario.getPassword());
        } catch (jakarta.servlet.ServletException e) {
            return; // la cuenta ya existe: se entra a mano
        }
        peticion.getSession();
        peticion.changeSessionId();
        if (peticion.getUserPrincipal() instanceof org.springframework.security.core.Authentication sesion) {
            sesiones.registerNewSession(peticion.getSession().getId(), sesion.getPrincipal());
        }
    }

    /** Responde igual exista o no la cuenta, para no revelar qué correos están registrados. */
    @PostMapping("/codigo")
    public ResponseEntity<java.util.Map<String, String>> codigo(@Valid @RequestBody PedirCodigoDTO dto) {
        if (!correo.activo()) {
            return ResponseEntity.notFound().build();
        }
        captcha.verificar(dto.getCaptcha());
        turnstile.verificar(dto.getTurnstile());
        String aviso = "Demasiados códigos pedidos. Prueba de nuevo más tarde.";
        limitador.verificarYRegistrar("CODIGO_MINUTO", dto.getEmail(), 1, 60, aviso);
        limitador.verificarYRegistrar("CODIGO_HORA", dto.getEmail(), 5, 3600, aviso);
        // Tope de toda la aplicación: protege el cupo de envío del proveedor.
        limitador.verificarYRegistrar("CODIGO", "global", 50, 3600, aviso);
        // Si no hay cuenta se devuelve un identificador igualmente, que no sirve para nada.
        String solicitud = dto.getMotivo() == Motivo.REGISTRO
                ? correo.enviar(Motivo.REGISTRO, dto.getEmail(), null, dto.getIdioma())
                : cuentas.buscarPorEmail(dto.getEmail())
                        .map(u -> correo.enviar(Motivo.RECUPERAR, u.getEmail(), u.getUsername(), dto.getIdioma()))
                        .orElseGet(() -> java.util.UUID.randomUUID().toString());
        return ResponseEntity.ok(java.util.Map.of("solicitud", solicitud));
    }

    @PostMapping("/restablecer")
    public ResponseEntity<Void> restablecer(@Valid @RequestBody RestablecerDTO dto) {
        captcha.verificar(dto.getCaptcha());
        turnstile.verificar(dto.getTurnstile());
        correo.comprobar(Motivo.RECUPERAR, dto.getEmail(), dto.getSolicitud(), dto.getCodigo());
        String username = cuentas.restablecerPassword(dto.getEmail(), dto.getPassword());
        correo.consumir(dto.getSolicitud());
        sesiones.getAllSessions(new org.springframework.security.core.userdetails.User(username, "",
                java.util.List.of()), false).forEach(s -> s.expireNow());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/csrf")
    public ResponseEntity<Void> csrf() {
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/terminos")
    public ResponseEntity<Void> aceptarTerminos(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        authService.aceptarTerminos(authentication.getName());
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
