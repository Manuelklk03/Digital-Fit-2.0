package com.example.digital_fit.service.Auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import com.example.digital_fit.config.security.RateLimiterAccionUsuarioService;
import com.example.digital_fit.dto.Auth.ActualizarPerfilDTO;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.UsernameYaExiste;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.Rol;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Explorar.MiSitioOsmRepository;

class CuentaServiceTest {

    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final BCryptPasswordEncoder cifrado = new BCryptPasswordEncoder(4);
    private final MiSitioOsmRepository misSitios = mock(MiSitioOsmRepository.class);
    private final CuentaService servicio = new CuentaService(usuarios, cifrado, new RateLimiterAccionUsuarioService(),
            misSitios);
    private final Usuario yo = Usuario.builder().id(1L).username("yo").rol(Rol.USER).build();

    @BeforeEach
    void preparar() {
        yo.setPassword(cifrado.encode("secreta1"));
        when(usuarios.findByUsername("yo")).thenReturn(Optional.of(yo));
    }

    private ActualizarPerfilDTO perfil(String nombre) {
        ActualizarPerfilDTO dto = new ActualizarPerfilDTO();
        dto.setNombreVisible(nombre);
        dto.setAvatar("estatua-mujer");
        return dto;
    }

    @Test
    void guardaElNombreVisibleRecortadoYLoQuitaSiQuedaVacio() {
        servicio.actualizarPerfil("yo", perfil("  Atleta  "));
        assertEquals("Atleta", yo.getNombrePublico());

        servicio.actualizarPerfil("yo", perfil("   "));
        assertNull(yo.getNombreVisible());
        assertEquals("yo", yo.getNombrePublico());
    }

    @Test
    void noDejaUsarElNombreDeOtraPersona() {
        when(usuarios.existsByUsernameIgnoreCaseAndIdNot("Otro", 1L)).thenReturn(true);

        assertThrows(UsernameYaExiste.class, () -> servicio.actualizarPerfil("yo", perfil("Otro")));
    }

    @Test
    void cambiaLaClaveSoloConLaActualCorrecta() {
        assertThrows(OperacionNoPermitida.class, () -> servicio.cambiarPassword("yo", "mala", "nueva123"));

        servicio.cambiarPassword("yo", "secreta1", "nueva123");

        assertEquals(true, cifrado.matches("nueva123", yo.getPassword()));
    }

    @Test
    void borraLaCuentaConLaClaveCorrecta() {
        servicio.borrar("yo", "secreta1");

        verify(misSitios).desvincularAvisosDe(yo);
        verify(usuarios).delete(yo);
    }

    @Test
    void elUnicoAdministradorNoSePuedeBorrar() {
        yo.setRol(Rol.ADMIN);
        when(usuarios.countByRol(Rol.ADMIN)).thenReturn(1L);

        assertThrows(OperacionNoPermitida.class, () -> servicio.borrar("yo", "secreta1"));
        verify(usuarios, never()).delete(any(Usuario.class));
    }
}
