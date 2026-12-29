package com.example.digital_fit.service.Entrenamientos;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.digital_fit.dto.Entrenamientos.EjercicioPropioDTO;
import com.example.digital_fit.dto.Entrenamientos.PosturasDTO;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Entrenamientos.EjercicioPropio;
import com.example.digital_fit.model.Entrenamientos.EjercicioRutina;
import com.example.digital_fit.model.Entrenamientos.EntrenamientoUsuario;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Entrenamientos.EjercicioPropioRepository;
import com.example.digital_fit.repository.Entrenamientos.EntrenamientoUsuarioRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class EjercicioPropioServiceTest {

    private final EjercicioPropioRepository ejercicios = mock(EjercicioPropioRepository.class);
    private final EntrenamientoUsuarioRepository rutinas = mock(EntrenamientoUsuarioRepository.class);
    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final EjercicioPropioService servicio = new EjercicioPropioService(ejercicios, rutinas, usuarios);

    private final Usuario ana = Usuario.builder().id(1L).username("ana").build();
    private final Usuario bea = Usuario.builder().id(2L).username("bea").build();
    private final PosturasDTO.Postura postura =
            new PosturasDTO.Postura(1.0, Map.of("codoI", List.of(0.0, 0.0, 0.0, 1.0)));
    private final EjercicioPropioDTO dto = new EjercicioPropioDTO(
            null, " Remo raro ", "lats", null, "Tira.", new PosturasDTO(postura, postura), null);

    @BeforeEach
    void usuarios() {
        when(usuarios.findByUsername("ana")).thenReturn(Optional.of(ana));
        when(usuarios.findByUsername("bea")).thenReturn(Optional.of(bea));
        when(ejercicios.save(any())).thenAnswer(i -> i.getArgument(0));
    }

    private EjercicioPropio deAna() {
        EjercicioPropio e = new EjercicioPropio();
        e.setId(7L);
        e.setUsuario(ana);
        when(ejercicios.findById(7L)).thenReturn(Optional.of(e));
        return e;
    }

    @Test
    void guardaLasPosturasYLasDevuelveIguales() {
        EjercicioPropioDTO creado = servicio.crear(dto, "ana");

        assertEquals("Remo raro", creado.nombre());
        assertEquals(dto.posturas(), creado.posturas());
    }

    @Test
    void noDejaPasarDeCincuenta() {
        when(ejercicios.countByUsuario(ana)).thenReturn(50L);

        assertThrows(OperacionNoPermitida.class, () -> servicio.crear(dto, "ana"));
    }

    @Test
    void nadieTocaLosDeOtraPersona() {
        deAna();

        assertThrows(OperacionNoPermitida.class, () -> servicio.detalle(7L, "bea"));
        assertThrows(OperacionNoPermitida.class, () -> servicio.cambiar(7L, dto, "bea"));
        assertThrows(OperacionNoPermitida.class, () -> servicio.borrar(7L, "bea"));
    }

    @Test
    void alBorrarloDesapareceDeLasRutinas() {
        EjercicioPropio e = deAna();
        EntrenamientoUsuario rutina = EntrenamientoUsuario.builder()
                .ejercicios(new ArrayList<>(List.of(
                        new EjercicioRutina("propio-7", 3, "10"), new EjercicioRutina("wger-1", 3, "10"))))
                .build();
        when(rutinas.findVisiblesByUsuario(ana)).thenReturn(List.of(rutina));

        servicio.borrar(7L, "ana");

        assertEquals(List.of(new EjercicioRutina("wger-1", 3, "10")), rutina.getEjercicios());
        verify(ejercicios).delete(e);
    }
}
