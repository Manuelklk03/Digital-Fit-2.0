package com.example.digital_fit.service.Auth;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.digital_fit.config.security.RateLimiterAccionUsuarioService;
import com.example.digital_fit.dto.Auth.ActualizarPerfilDTO;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.exception.UsernameYaExiste;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.Rol;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Explorar.MiSitioOsmRepository;

import lombok.RequiredArgsConstructor;

/** Cambios que cada usuario hace sobre su propia cuenta. */
@Service
@RequiredArgsConstructor
public class CuentaService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final RateLimiterAccionUsuarioService limitador;
    private final MiSitioOsmRepository misSitios;

    @Transactional
    public void actualizarPerfil(String username, ActualizarPerfilDTO dto) {
        Usuario usuario = buscar(username);
        String nombre = dto.getNombreVisible() == null ? "" : dto.getNombreVisible().trim();
        if (!nombre.isEmpty()
                && (usuarioRepository.existsByUsernameIgnoreCaseAndIdNot(nombre, usuario.getId())
                        || usuarioRepository.existsByNombreVisibleIgnoreCaseAndIdNot(nombre, usuario.getId()))) {
            throw new UsernameYaExiste("Ese nombre ya lo usa otra persona");
        }
        usuario.setNombreVisible(nombre.isEmpty() ? null : nombre);
        usuario.setAvatar(dto.getAvatar());
        usuarioRepository.save(usuario);
    }

    @Transactional
    public void cambiarPassword(String username, String actual, String nueva) {
        Usuario usuario = comprobarPassword(username, actual);
        usuario.setPassword(passwordEncoder.encode(nueva));
        usuarioRepository.save(usuario);
    }

    public java.util.Optional<Usuario> buscarPorEmail(String email) {
        return usuarioRepository.findFirstByEmailIgnoreCase(email.trim());
    }

    /** Solo tras comprobar el código enviado a ese correo. Devuelve el nombre de usuario. */
    @Transactional
    public String restablecerPassword(String email, String nueva) {
        Usuario usuario = buscarPorEmail(email)
                .orElseThrow(() -> new OperacionNoPermitida("El código no es correcto o ha caducado."));
        usuario.setPassword(passwordEncoder.encode(nueva));
        usuarioRepository.save(usuario);
        return usuario.getUsername();
    }

    /** El contenido del usuario se borra en cascada en la base de datos. */
    @Transactional
    public void borrar(String username, String password) {
        Usuario usuario = comprobarPassword(username, password);
        if (usuario.getRol() == Rol.ADMIN && usuarioRepository.countByRol(Rol.ADMIN) == 1) {
            throw new OperacionNoPermitida("Eres el único administrador: crea otro antes de borrar tu cuenta.");
        }
        misSitios.desvincularAvisosDe(usuario);
        usuarioRepository.delete(usuario);
    }

    private Usuario comprobarPassword(String username, String password) {
        limitador.verificarYRegistrar("CUENTA", username, 5, 60,
                "Demasiados intentos. Prueba de nuevo en un minuto.");
        Usuario usuario = buscar(username);
        if (!passwordEncoder.matches(password, usuario.getPassword())) {
            throw new OperacionNoPermitida("La contraseña actual no es correcta.");
        }
        return usuario;
    }

    private Usuario buscar(String username) {
        return usuarioRepository.findByUsername(username)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));
    }
}
