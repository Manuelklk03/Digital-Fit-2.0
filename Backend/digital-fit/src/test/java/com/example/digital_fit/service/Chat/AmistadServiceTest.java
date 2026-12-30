package com.example.digital_fit.service.Chat;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;

import com.example.digital_fit.config.security.RateLimiterAccionUsuarioService;
import com.example.digital_fit.dto.Chat.SolicitudAmistadDTO;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Chat.Amistad;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Chat.AmistadRepository;

class AmistadServiceTest {

    private final AmistadRepository amistades = mock(AmistadRepository.class);
    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final AmistadService servicio = new AmistadService(amistades, usuarios,
            new RateLimiterAccionUsuarioService());
    private final Usuario ana = usuario(1L, "ana");
    private final Usuario luis = usuario(2L, "luis");

    private Usuario usuario(Long id, String nombre) {
        Usuario u = Usuario.builder().id(id).username(nombre).build();
        when(usuarios.findByUsername(nombre)).thenReturn(Optional.of(u));
        when(usuarios.findById(id)).thenReturn(Optional.of(u));
        return u;
    }

    private Amistad solicitudDeAnaALuis() {
        Amistad a = new Amistad();
        a.setSolicitante(ana);
        a.setDestinatario(luis);
        when(amistades.entre(1L, 2L)).thenReturn(Optional.of(a));
        when(amistades.entre(2L, 1L)).thenReturn(Optional.of(a));
        when(amistades.de(1L)).thenReturn(List.of(a));
        when(amistades.de(2L)).thenReturn(List.of(a));
        return a;
    }

    @Test
    void soloAceptaQuienRecibeLaSolicitud() {
        Amistad a = solicitudDeAnaALuis();
        assertEquals("luis", servicio.listar("ana").enviadas().get(0).nombre());
        assertEquals("ana", servicio.listar("luis").recibidas().get(0).nombre());

        assertThrows(RecursoNoEncontradoException.class, () -> servicio.aceptar("ana", 2L));
        assertFalse(a.isAceptada());
        servicio.pedir("ana", new SolicitudAmistadDTO(2L, null));
        assertFalse(a.isAceptada());

        servicio.aceptar("luis", 1L);
        assertTrue(a.isAceptada());
        assertEquals("luis", servicio.listar("ana").amigos().get(0).nombre());
    }

    @Test
    void pedirAQuienYaTeLoPidioOsHaceAmigos() {
        Amistad a = solicitudDeAnaALuis();

        servicio.pedir("luis", new SolicitudAmistadDTO(null, " ana "));

        assertTrue(a.isAceptada());
        verify(amistades, never()).save(any());
    }

    @Test
    void noSePuedeAnadirAUnoMismoNiAUnaCuentaBloqueadaOInexistente() {
        assertThrows(OperacionNoPermitida.class, () -> servicio.pedir("ana", new SolicitudAmistadDTO(1L, null)));
        assertThrows(RecursoNoEncontradoException.class,
                () -> servicio.pedir("ana", new SolicitudAmistadDTO(null, "nadie")));
        luis.setBloqueado(true);
        assertThrows(RecursoNoEncontradoException.class,
                () -> servicio.pedir("ana", new SolicitudAmistadDTO(2L, null)));
        verify(amistades, never()).save(any());
    }
}
