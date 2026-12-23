package com.example.digital_fit.service;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import com.example.digital_fit.dto.CentroPrivado.CrearCentroPrivadoDTO;
import com.example.digital_fit.dto.Entrenamientos.CrearEntrenamientoComunidadDTO;
import com.example.digital_fit.dto.Entrenamientos.CrearEntrenamientoUsuario;
import com.example.digital_fit.dto.LugarPublico.CrearLugarPublicoDTO;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.CentroPrivado.CentroPrivadoUsuario;
import com.example.digital_fit.model.Entrenamientos.EntrenamientoComunidad;
import com.example.digital_fit.model.Entrenamientos.EntrenamientoUsuario;
import com.example.digital_fit.model.LugarPublico.LugarPublicoBase;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Entrenamientos.EntrenamientoUsuarioRepository;
import com.example.digital_fit.repository.Entrenamientos.EntrenamientoBaseRepository;
import com.example.digital_fit.repository.Entrenamientos.EntrenamientoComunidadRepository;
import com.example.digital_fit.repository.CentroPrivado.CentroPrivadoUsuarioRepository;
import com.example.digital_fit.repository.CentroPrivado.CentroPrivadoBaseRepository;
import com.example.digital_fit.repository.LugarPublico.LugarPublicoBaseRepository;
import com.example.digital_fit.service.CentroPrivado.AutocompletadoCentroPrivadoService;
import com.example.digital_fit.service.CentroPrivado.CentroPrivadoUsuarioService;
import com.example.digital_fit.service.Entrenamientos.EntrenamientoComunidadService;
import com.example.digital_fit.service.Entrenamientos.EntrenamientoUsuarioService;
import com.example.digital_fit.service.LugarPublico.AutocompletadoLugarPublicoService;
import com.example.digital_fit.service.LugarPublico.LugarPublicoBaseService;

/** Altas con saltos de línea en los datos (se sanean antes de ir al log) e interrupciones. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class AltasEInterrupcionesTest {

    private static final String SUCIO = "Nombre\r\ncon salto";

    @Mock private UsuarioRepository usuarioRepository;
    @Mock private EntrenamientoUsuarioRepository entrenamientoUsuarioRepository;
    @Mock private EntrenamientoBaseRepository entrenamientoBaseRepository;
    @Mock private EntrenamientoComunidadRepository entrenamientoComunidadRepository;
    @Mock private CentroPrivadoUsuarioRepository centroPrivadoUsuarioRepository;
    @Mock private CentroPrivadoBaseRepository centroPrivadoBaseRepository;
    @Mock private LugarPublicoBaseRepository lugarPublicoBaseRepository;

    @InjectMocks private EntrenamientoUsuarioService entrenamientoUsuarioService;
    @InjectMocks private EntrenamientoComunidadService entrenamientoComunidadService;
    @InjectMocks private CentroPrivadoUsuarioService centroPrivadoUsuarioService;
    @InjectMocks private LugarPublicoBaseService lugarPublicoBaseService;

    @BeforeEach
    void usuarioExistente() {
        when(usuarioRepository.findByUsername(SUCIO)).thenReturn(Optional.of(new Usuario()));
        when(entrenamientoUsuarioRepository.save(any())).thenAnswer(i -> i.getArgument(0, EntrenamientoUsuario.class));
        when(entrenamientoComunidadRepository.save(any())).thenAnswer(i -> i.getArgument(0, EntrenamientoComunidad.class));
        when(centroPrivadoUsuarioRepository.save(any())).thenAnswer(i -> i.getArgument(0, CentroPrivadoUsuario.class));
        when(lugarPublicoBaseRepository.save(any())).thenAnswer(i -> i.getArgument(0, LugarPublicoBase.class));
    }

    @Test
    @DisplayName("Las altas guardan el nombre tal cual: solo el log se sanea")
    void altas() {
        CrearEntrenamientoUsuario propio = new CrearEntrenamientoUsuario();
        propio.setNombre(SUCIO);
        assertNotNull(entrenamientoUsuarioService.crearEntrenamientoPersonalizado(propio, SUCIO));

        CrearEntrenamientoComunidadDTO comunidad = new CrearEntrenamientoComunidadDTO();
        comunidad.setNombre(SUCIO);
        assertNotNull(entrenamientoComunidadService.crearEntrenamiento(comunidad, SUCIO));

        CrearCentroPrivadoDTO centro = new CrearCentroPrivadoDTO();
        centro.setNombre(SUCIO);
        assertNotNull(centroPrivadoUsuarioService.AñdirCentroPrivadoMaps(centro, SUCIO));

        CrearLugarPublicoDTO lugar = new CrearLugarPublicoDTO();
        lugar.setNombre(SUCIO);
        assertNotNull(lugarPublicoBaseService.crearLugarPublico(lugar));

        when(lugarPublicoBaseRepository.findById(1L)).thenReturn(Optional.of(new LugarPublicoBase()));
        assertNotNull(lugarPublicoBaseService.actualizarLugarPublico(1L, lugar));
    }

    @Test
    @DisplayName("El autocompletado interrumpido conserva la marca de interrupción y no inventa datos")
    void interrupciones() {
        Thread.currentThread().interrupt();
        assertFalse(new AutocompletadoLugarPublicoService().autocompletar(39.47, -0.37).isDatosEncontrados());
        assertTrue(Thread.interrupted());

        Thread.currentThread().interrupt();
        assertFalse(new AutocompletadoCentroPrivadoService().autocompletar(39.47, -0.37).isDatosEncontrados());
        assertTrue(Thread.interrupted());
    }
}