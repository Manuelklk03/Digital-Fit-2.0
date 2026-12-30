package com.example.digital_fit.controller.Auth;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;

import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.Auth.FotoPerfil;
import com.example.digital_fit.repository.FotoPerfilRepository;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.service.Auth.FotoPerfilService;

class FotoPublicaRestControllerTest {

    private final FotoPerfilRepository fotos = mock(FotoPerfilRepository.class);
    private final FotoPublicaRestController controlador = new FotoPublicaRestController(
            new FotoPerfilService(fotos, mock(UsuarioRepository.class)));

    @Test
    void sirveLaImagenConSuTipo() {
        when(fotos.findById(5L)).thenReturn(Optional.of(new FotoPerfil(5L, "data:image/png;base64,AQID")));

        var respuesta = controlador.foto(5L);

        assertEquals("image/png", respuesta.getHeaders().getFirst("Content-Type"));
        assertEquals("max-age=300, private", respuesta.getHeaders().getCacheControl());
        assertArrayEquals(new byte[] { 1, 2, 3 }, respuesta.getBody());
    }

    @Test
    void sinFotoDevuelveNoEncontrado() {
        when(fotos.findById(6L)).thenReturn(Optional.empty());

        assertThrows(RecursoNoEncontradoException.class, () -> controlador.foto(6L));
    }
}
