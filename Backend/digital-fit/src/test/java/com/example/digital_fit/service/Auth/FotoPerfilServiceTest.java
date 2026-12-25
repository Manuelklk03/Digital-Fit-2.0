package com.example.digital_fit.service.Auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.security.Principal;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.example.digital_fit.controller.Auth.FotoPerfilRestController;
import com.example.digital_fit.dto.FotoPerfilDTO;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.Auth.FotoPerfil;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.repository.FotoPerfilRepository;
import com.example.digital_fit.repository.Auth.UsuarioRepository;

class FotoPerfilServiceTest {

    private final FotoPerfilRepository fotos = mock(FotoPerfilRepository.class);
    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final FotoPerfilRestController api = new FotoPerfilRestController(new FotoPerfilService(fotos, usuarios));
    private final Principal ana = () -> "ana";

    @BeforeEach
    void cuenta() {
        Usuario usuario = new Usuario();
        usuario.setId(7L);
        when(usuarios.findByUsername("ana")).thenReturn(Optional.of(usuario));
    }

    @Test
    void guardaLeeYQuitaSoloLaFotoDeQuienHaEntrado() {
        api.guardar(new FotoPerfilDTO("data:image/png;base64,AAAA"), ana);
        ArgumentCaptor<FotoPerfil> guardada = ArgumentCaptor.forClass(FotoPerfil.class);
        verify(fotos).save(guardada.capture());
        assertEquals(7L, guardada.getValue().getUsuarioId());

        when(fotos.findById(7L)).thenReturn(Optional.of(guardada.getValue()));
        assertEquals("data:image/png;base64,AAAA", api.leer(ana).get("foto"));

        api.quitar(ana);
        verify(fotos).delete(any(FotoPerfil.class));
    }

    @Test
    void sinFotoDevuelveNuloYSinCuentaFalla() {
        when(fotos.findById(7L)).thenReturn(Optional.empty());
        assertNull(api.leer(ana).get("foto"));
        assertThrows(RecursoNoEncontradoException.class, () -> api.leer(() -> "nadie"));
    }
}
