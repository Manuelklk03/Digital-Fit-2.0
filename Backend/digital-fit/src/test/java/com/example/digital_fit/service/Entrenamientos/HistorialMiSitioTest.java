package com.example.digital_fit.service.Entrenamientos;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.example.digital_fit.dto.Entrenamientos.CrearEntrenamientoHistorialDTO;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Entrenamientos.EntrenamientoBase;
import com.example.digital_fit.model.Entrenamientos.HistorialEntrenamientos;
import com.example.digital_fit.model.Explorar.MiSitioOsm;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.CentroPrivado.CentroPrivadoBaseRepository;
import com.example.digital_fit.repository.CentroPrivado.CentroPrivadoUsuarioRepository;
import com.example.digital_fit.repository.Entrenamientos.EntrenamientoBaseRepository;
import com.example.digital_fit.repository.Entrenamientos.EntrenamientoUsuarioRepository;
import com.example.digital_fit.repository.Entrenamientos.HistorialEntrenamientosRepository;
import com.example.digital_fit.repository.Explorar.MiSitioOsmRepository;
import com.example.digital_fit.repository.LugarPublico.LugarPublicoBaseRepository;
import com.example.digital_fit.repository.LugarPublico.LugarPublicoUsuarioRepository;

class HistorialMiSitioTest {

    private final HistorialEntrenamientosRepository historial = mock(HistorialEntrenamientosRepository.class);
    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final EntrenamientoBaseRepository rutinas = mock(EntrenamientoBaseRepository.class);
    private final MiSitioOsmRepository sitios = mock(MiSitioOsmRepository.class);
    private final Usuario yo = Usuario.builder().id(1L).username("yo").build();
    private final HistorialEntrenamientosService servicio = new HistorialEntrenamientosService(historial, usuarios,
            rutinas, mock(EntrenamientoUsuarioRepository.class), mock(LugarPublicoBaseRepository.class),
            mock(LugarPublicoUsuarioRepository.class), mock(CentroPrivadoBaseRepository.class),
            mock(CentroPrivadoUsuarioRepository.class), sitios);

    @BeforeEach
    void preparar() {
        when(usuarios.findByUsername("yo")).thenReturn(Optional.of(yo));
        when(rutinas.findById(2L)).thenReturn(Optional.of(new EntrenamientoBase()));
        when(historial.save(any(HistorialEntrenamientos.class))).thenAnswer(i -> i.getArgument(0));
    }

    private CrearEntrenamientoHistorialDTO sesionEn(Long misSitioId) {
        CrearEntrenamientoHistorialDTO dto = new CrearEntrenamientoHistorialDTO();
        dto.setEntrenamientoBaseId(2L);
        dto.setMisSitioId(misSitioId);
        return dto;
    }

    private void guardado(Usuario duenyo) {
        when(sitios.findById(9L)).thenReturn(
                Optional.of(MiSitioOsm.builder().usuario(duenyo).nombreSnapshot("Barras del río").build()));
    }

    @Test
    void registraLaSesionEnUnSitioGuardadoPropio() {
        guardado(yo);

        var creado = servicio.crearHistorialEntrenamiento(sesionEn(9L), "yo");

        assertEquals("Barras del río", creado.getUbicacion());
        assertEquals("MI_SITIO", creado.getTipoUbicacion());
    }

    @Test
    void rechazaElSitioDeOtroUsuario() {
        guardado(Usuario.builder().id(2L).build());

        assertThrows(OperacionNoPermitida.class,
                () -> servicio.crearHistorialEntrenamiento(sesionEn(9L), "yo"));
    }

    @Test
    void rechazaUnSitioInexistente() {
        assertThrows(RecursoNoEncontradoException.class,
                () -> servicio.crearHistorialEntrenamiento(sesionEn(9L), "yo"));
    }

    @Test
    void rechazaDosUbicacionesALaVez() {
        CrearEntrenamientoHistorialDTO dto = sesionEn(9L);
        dto.setCentroPrivadoBaseId(3L);

        assertThrows(OperacionNoPermitida.class, () -> servicio.crearHistorialEntrenamiento(dto, "yo"));
    }
}