package com.example.digital_fit.service.Entrenamientos;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import com.example.digital_fit.exception.OperacionNoPermitida;
import java.util.ArrayList;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotSame;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.digital_fit.dto.Entrenamientos.EjercicioRutinaDTO;
import com.example.digital_fit.model.Entrenamientos.EjercicioRutina;
import com.example.digital_fit.model.Entrenamientos.EntrenamientoBase;
import com.example.digital_fit.model.Entrenamientos.EntrenamientoUsuario;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.repository.Entrenamientos.EntrenamientoBaseRepository;
import com.example.digital_fit.repository.Entrenamientos.EntrenamientoComunidadRepository;
import com.example.digital_fit.repository.Entrenamientos.EntrenamientoUsuarioRepository;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class EjerciciosDeRutinaServiceTest {

    private final EntrenamientoUsuarioRepository propios = mock(EntrenamientoUsuarioRepository.class);
    private final EntrenamientoBaseRepository base = mock(EntrenamientoBaseRepository.class);
    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final EntrenamientoUsuarioService servicio = new EntrenamientoUsuarioService(
            propios, base, mock(EntrenamientoComunidadRepository.class), usuarios);

    private final EjercicioRutina sentadilla = new EjercicioRutina("wger-977", 3, "12", 90);
    private final Usuario ana = Usuario.builder().id(1L).username("ana").build();

    @Test
    void elDetalleDeUnaRutinaBaseIncluyeSusEjercicios() {
        when(base.findById(5L)).thenReturn(Optional.of(
                EntrenamientoBase.builder().id(5L).ejercicios(List.of(sentadilla)).build()));

        var dto = new EntrenamientoBaseService(base).obtenerPorId(5L);

        assertEquals(List.of(new EjercicioRutinaDTO("wger-977", 3, "12", 90)), dto.getEjercicios());
    }

    @Test
    void alCopiarUnaRutinaBaseSeCopianSusEjercicios() {
        EntrenamientoBase rutina = EntrenamientoBase.builder()
                .id(5L).nombre("Full Body").ejercicios(List.of(sentadilla)).build();
        when(usuarios.findByUsername("ana")).thenReturn(Optional.of(ana));
        when(base.findById(5L)).thenReturn(Optional.of(rutina));
        when(propios.save(any())).thenAnswer(i -> i.getArgument(0));

        servicio.anadirDesdeBase(5L, "ana");

        ArgumentCaptor<EntrenamientoUsuario> guardado = ArgumentCaptor.forClass(EntrenamientoUsuario.class);
        verify(propios).save(guardado.capture());
        assertEquals(rutina.getEjercicios(), guardado.getValue().getEjercicios());
        assertNotSame(rutina.getEjercicios(), guardado.getValue().getEjercicios());
    }

    @Test
    void elDetalleDeUnaRutinaPropiaIncluyeSusEjercicios() {
        when(usuarios.findByUsername("ana")).thenReturn(Optional.of(ana));
        when(propios.findById(9L)).thenReturn(Optional.of(EntrenamientoUsuario.builder()
                .id(9L).usuario(ana).ejercicios(List.of(sentadilla)).build()));

        assertEquals(1, servicio.detalle(9L, "ana").getEjercicios().size());
    }

    @Test
    void cambiaLosEjerciciosDeUnaRutinaPropia() {
        when(usuarios.findByUsername("ana")).thenReturn(Optional.of(ana));
        when(propios.findById(9L)).thenReturn(Optional.of(EntrenamientoUsuario.builder()
                .id(9L).usuario(ana).ejercicios(new ArrayList<>(List.of(sentadilla))).build()));

        var nueva = List.of(new EjercicioRutinaDTO("wger-458", 2, "30 s", 90));

        assertEquals(nueva, servicio.cambiarEjercicios(9L, nueva, "ana").getEjercicios());
    }

    @Test
    void nadieCambiaLosEjerciciosDeOtraPersona() {
        Usuario bea = Usuario.builder().id(2L).username("bea").build();
        when(usuarios.findByUsername("bea")).thenReturn(Optional.of(bea));
        when(propios.findById(9L)).thenReturn(Optional.of(EntrenamientoUsuario.builder()
                .id(9L).usuario(ana).ejercicios(new ArrayList<>(List.of(sentadilla))).build()));

        assertThrows(OperacionNoPermitida.class, () -> servicio.cambiarEjercicios(9L, List.of(), "bea"));
        verify(propios, never()).save(any());
    }
}
