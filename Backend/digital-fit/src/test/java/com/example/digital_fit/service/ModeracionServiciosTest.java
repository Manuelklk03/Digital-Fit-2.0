package com.example.digital_fit.service;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Answers.RETURNS_DEFAULTS;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.junit.jupiter.api.extension.ExtendWith;

import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.Entrenamientos.EntrenamientoComunidad;
import com.example.digital_fit.model.Valoracion.Valoracion;
import com.example.digital_fit.repository.Entrenamientos.EntrenamientoComunidadRepository;
import com.example.digital_fit.repository.Valoracion.ValoracionRepository;
import com.example.digital_fit.service.Entrenamientos.EntrenamientoComunidadService;
import com.example.digital_fit.service.Valoracion.ValoracionService;

@ExtendWith(MockitoExtension.class)
class ModeracionServiciosTest {

    @Mock
    private EntrenamientoComunidadRepository publicaciones;
    @Mock
    private ValoracionRepository valoraciones;
    @InjectMocks
    private EntrenamientoComunidadService comunidad;
    @InjectMocks
    private ValoracionService servicio;

    @Test
    void borraLaPublicacionYLaValoracionDeCualquiera() {
        EntrenamientoComunidad publicacion = mock(EntrenamientoComunidad.class, RETURNS_DEFAULTS);
        Valoracion valoracion = mock(Valoracion.class);
        when(publicaciones.findById(1L)).thenReturn(Optional.of(publicacion));
        when(valoraciones.findById(2L)).thenReturn(Optional.of(valoracion));

        comunidad.moderar(1L);
        servicio.moderar(2L);

        verify(publicaciones).delete(publicacion);
        verify(valoraciones).delete(valoracion);
    }

    @Test
    void avisaSiNoExisten() {
        assertThrows(RecursoNoEncontradoException.class, () -> comunidad.moderar(9L));
        assertThrows(RecursoNoEncontradoException.class, () -> servicio.moderar(9L));
    }
}