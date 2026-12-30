package com.example.digital_fit.service.Auth;

import com.example.digital_fit.repository.FotoPerfilRepository;
import com.example.digital_fit.model.Auth.FotoPerfil;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.session.SessionInformation;
import org.springframework.security.core.session.SessionRegistry;

import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.Rol;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Explorar.MiSitioOsmRepository;

class ModeracionUsuariosServiceTest {

    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final MiSitioOsmRepository misSitios = mock(MiSitioOsmRepository.class);
    private final SessionRegistry sesiones = mock(SessionRegistry.class);
    private final FotoPerfilRepository fotos = mock(FotoPerfilRepository.class);
    private final ModeracionUsuariosService moderacion = new ModeracionUsuariosService(usuarios, misSitios, sesiones,
            fotos);

    private Usuario usuario(Long id, Rol rol) {
        Usuario u = Usuario.builder().id(id).username("u" + id).password("x").rol(rol).build();
        when(usuarios.findById(id)).thenReturn(Optional.of(u));
        return u;
    }

    @Test
    void bloquearCierraSusSesionesAbiertas() {
        Usuario u = usuario(1L, Rol.USER);
        SessionInformation abierta = new SessionInformation("p", "s", new java.util.Date());
        when(sesiones.getAllSessions(any(), eq(false))).thenReturn(List.of(abierta));

        moderacion.bloquear(1L, true);

        assertTrue(u.isBloqueado());
        assertTrue(abierta.isExpired());
        moderacion.bloquear(1L, false);
        assertFalse(u.isBloqueado());
    }

    @Test
    void eliminaLaCuentaPeroNuncaLaDeUnAdministrador() {
        Usuario u = usuario(2L, Rol.USER);
        usuario(3L, Rol.ADMIN);

        moderacion.eliminar(2L);
        verify(usuarios).delete(u);

        assertThrows(OperacionNoPermitida.class, () -> moderacion.eliminar(3L));
        assertThrows(OperacionNoPermitida.class, () -> moderacion.bloquear(3L, true));
        verify(usuarios, never()).save(any());
    }

    @Test
    void quitaLaFotoDeUnUsuarioPeroNoLaDeUnAdministrador() {
        usuario(5L, Rol.USER);
        usuario(6L, Rol.ADMIN);
        FotoPerfil foto = new FotoPerfil(5L, "data:");
        when(fotos.findById(5L)).thenReturn(Optional.of(foto));

        moderacion.quitarFoto(5L);
        verify(fotos).delete(foto);

        assertThrows(OperacionNoPermitida.class, () -> moderacion.quitarFoto(6L));
    }

    @Test
    void unaCuentaBloqueadaNoPuedeEntrar() {
        Usuario u = usuario(4L, Rol.USER);
        u.setBloqueado(true);
        when(usuarios.findByUsername("u4")).thenReturn(Optional.of(u));

        assertEquals(false, new CustomUserDetailsService(usuarios).loadUserByUsername("u4").isEnabled());
    }

    @Test
    void laListaDiceQuienTieneFoto() {
        Usuario u = Usuario.builder().id(7L).username("eva").rol(Rol.USER).build();
        when(usuarios.findTop50ByUsernameContainingIgnoreCaseOrNombreVisibleContainingIgnoreCaseOrderByUsername("e", "e"))
                .thenReturn(List.of(u));
        when(fotos.conFoto(List.of(7L))).thenReturn(java.util.Set.of(7L));

        assertTrue(moderacion.buscar(" e ").getFirst().foto());
    }

    @Test
    void elControladorPasaLaPeticionDeQuitarLaFoto() {
        usuario(8L, Rol.USER);
        new com.example.digital_fit.controller.Auth.ModeracionUsuariosRestController(moderacion).quitarFoto(8L);

        verify(fotos).findById(8L);
    }
}
