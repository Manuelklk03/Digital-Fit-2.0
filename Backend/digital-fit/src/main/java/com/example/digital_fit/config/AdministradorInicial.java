package com.example.digital_fit.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.Rol;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.util.LogSanitizer;

/**
 * Crea un administrador al arrancar a partir de variables de entorno, para no
 * depender de cuentas sembradas en las migraciones ni de contraseñas del repositorio.
 *
 * <p>Reglas: si faltan las variables no hace nada; nunca modifica una cuenta existente
 * (ni su contraseña ni su rol); y si la configuración es insegura o ambigua falla al
 * arrancar en vez de continuar sin administrador. La contraseña no se registra en logs.
 */
@Component
public class AdministradorInicial implements ApplicationRunner {

    static final int LONGITUD_MINIMA_PASSWORD = 12;

    private static final Logger log = LoggerFactory.getLogger(AdministradorInicial.class);

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final String username;
    private final String email;
    private final String password;

    public AdministradorInicial(
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin-inicial.username:}") String username,
            @Value("${app.admin-inicial.email:}") String email,
            @Value("${app.admin-inicial.password:}") String password) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.username = username.trim();
        this.email = email.trim();
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (username.isEmpty() && email.isEmpty() && password.isEmpty()) {
            return;
        }
        if (username.isEmpty() || email.isEmpty() || password.isEmpty()) {
            throw new IllegalStateException(
                    "Administrador inicial incompleto: define ADMIN_INICIAL_USERNAME, ADMIN_INICIAL_EMAIL y ADMIN_INICIAL_PASSWORD, o ninguna.");
        }
        if (password.length() < LONGITUD_MINIMA_PASSWORD) {
            throw new IllegalStateException(
                    "ADMIN_INICIAL_PASSWORD debe tener al menos " + LONGITUD_MINIMA_PASSWORD + " caracteres.");
        }
        if (usuarioRepository.findByUsername(username).isPresent()) {
            log.info("Administrador inicial {} ya existe; no se modifica.", LogSanitizer.sanitize(username));
            return;
        }
        if (usuarioRepository.findByEmail(email).isPresent()) {
            throw new IllegalStateException(
                    "El correo de ADMIN_INICIAL_EMAIL ya pertenece a otra cuenta; no se crea el administrador.");
        }

        usuarioRepository.save(Usuario.builder()
                .username(username)
                .email(email)
                .password(passwordEncoder.encode(password))
                .rol(Rol.ADMIN)
                .build());
        log.info("Administrador inicial {} creado.", LogSanitizer.sanitize(username));
    }
}
