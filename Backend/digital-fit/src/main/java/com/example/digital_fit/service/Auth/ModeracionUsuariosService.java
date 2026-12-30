package com.example.digital_fit.service.Auth;

import com.example.digital_fit.repository.FotoPerfilRepository;
import java.util.Set;
import java.util.List;

import org.springframework.security.core.session.SessionInformation;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.userdetails.User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.digital_fit.dto.Admin.UsuarioAdminDTO;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.Rol;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Explorar.MiSitioOsmRepository;

import lombok.RequiredArgsConstructor;

/** Bloqueo y eliminación de cuentas por un administrador. */
@Service
@RequiredArgsConstructor
public class ModeracionUsuariosService {

    private final UsuarioRepository usuarios;
    private final MiSitioOsmRepository misSitios;
    private final SessionRegistry sesiones;
    private final FotoPerfilRepository fotos;

    @Transactional(readOnly = true)
    public List<UsuarioAdminDTO> buscar(String texto) {
        String buscado = texto == null ? "" : texto.strip();
        List<Usuario> lista = usuarios
                .findTop50ByUsernameContainingIgnoreCaseOrNombreVisibleContainingIgnoreCaseOrderByUsername(buscado, buscado);
        Set<Long> conFoto = fotos.conFoto(lista.stream().map(Usuario::getId).toList());
        return lista.stream()
                .map(u -> new UsuarioAdminDTO(u.getId(), u.getUsername(), u.getNombreVisible(), u.getRol(),
                        u.isBloqueado(), conFoto.contains(u.getId())))
                .toList();
    }

    @Transactional
    public void bloquear(Long id, boolean bloqueado) {
        Usuario usuario = moderable(id);
        usuario.setBloqueado(bloqueado);
        usuarios.save(usuario);
        if (bloqueado) {
            cerrarSesiones(usuario);
        }
    }

    @Transactional
    public void quitarFoto(Long id) {
        moderable(id);
        fotos.findById(id).ifPresent(fotos::delete);
    }

    /** El contenido del usuario se borra en cascada en la base de datos. */
    @Transactional
    public void eliminar(Long id) {
        Usuario usuario = moderable(id);
        misSitios.desvincularAvisosDe(usuario);
        usuarios.delete(usuario);
        cerrarSesiones(usuario);
    }

    /** A un administrador no se le puede moderar: así nadie deja la aplicación sin ninguno. */
    private Usuario moderable(Long id) {
        Usuario usuario = usuarios.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));
        if (usuario.getRol() == Rol.ADMIN) {
            throw new OperacionNoPermitida("No se puede moderar a un administrador.");
        }
        return usuario;
    }

    private void cerrarSesiones(Usuario usuario) {
        sesiones.getAllSessions(new User(usuario.getUsername(), "", List.of()), false)
                .forEach(SessionInformation::expireNow);
    }
}
