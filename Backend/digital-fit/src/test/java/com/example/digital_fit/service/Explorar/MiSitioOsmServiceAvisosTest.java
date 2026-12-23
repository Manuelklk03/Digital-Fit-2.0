package com.example.digital_fit.service.Explorar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.example.digital_fit.config.security.RateLimiterAccionUsuarioService;
import com.example.digital_fit.dto.Explorar.CrearMiSitioOsmDTO;
import com.example.digital_fit.dto.Explorar.LugarExploracionDTO;
import com.example.digital_fit.dto.Explorar.MiSitioOsmDTO;
import com.example.digital_fit.exception.ErrorArgumentoException;
import com.example.digital_fit.exception.RecursoDuplicadoException;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.exception.ServicioExternoNoDisponibleException;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.EstadoAvisoSitio;
import com.example.digital_fit.model.Enums.EstadoMiSitio;
import com.example.digital_fit.model.Enums.Rol;
import com.example.digital_fit.model.Enums.TipoElementoOsm;
import com.example.digital_fit.model.Explorar.AvisoSitio;
import com.example.digital_fit.model.Explorar.MiSitioOsm;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Explorar.AvisoSitioRepository;
import com.example.digital_fit.repository.Explorar.MiSitioOsmRepository;

/** Guardado de avisos y refresco de la instantánea en {@link MiSitioOsmService}. */
@ExtendWith(MockitoExtension.class)
class MiSitioOsmServiceAvisosTest {

    @Mock
    private MiSitioOsmRepository miSitioOsmRepository;
    @Mock
    private AvisoSitioRepository avisoSitioRepository;
    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private ExploracionOsmService exploracionOsmService;

    private MiSitioOsmService servicio;
    private Usuario usuario;
    private AvisoSitio aviso;

    @BeforeEach
    void setUp() {
        servicio = new MiSitioOsmService(miSitioOsmRepository, avisoSitioRepository, usuarioRepository,
                exploracionOsmService, new RateLimiterAccionUsuarioService(), null, null, 10, 60);
        usuario = Usuario.builder().id(1L).username("usuarioA").email("a@test.com").password("h").rol(Rol.USER).build();
        aviso = AvisoSitio.builder()
                .id(15L).autor(usuario).nombre("Barras Parque Norte").actividad("CALISTENIA")
                .latitud(39.475).longitud(-0.375).direccionAproximada("Parque Norte")
                .estado(EstadoAvisoSitio.SIN_VERIFICAR)
                .fechaCreacion(LocalDateTime.of(2026, 12, 11, 10, 0))
                .build();
        when(usuarioRepository.findByUsername("usuarioA")).thenReturn(Optional.of(usuario));
    }

    private CrearMiSitioOsmDTO dtoAviso(Long avisoId) {
        CrearMiSitioOsmDTO dto = new CrearMiSitioOsmDTO();
        dto.setAvisoId(avisoId);
        dto.setEstado(EstadoMiSitio.PENDIENTE);
        return dto;
    }

    private MiSitioOsm sitioOsm() {
        return MiSitioOsm.builder()
                .id(10L).usuario(usuario).osmTipo(TipoElementoOsm.NODE).osmId(555L)
                .estado(EstadoMiSitio.FAVORITO).notaPrivada("mi nota")
                .nombreSnapshot("Antiguo").fechaCreacion(LocalDateTime.now())
                .fechaActualizacionOsm(LocalDateTime.now()).build();
    }

    @Test
    void guardarSinAvisoNiReferenciaOsmCompletaSeRechaza() {
        CrearMiSitioOsmDTO dto = new CrearMiSitioOsmDTO();
        dto.setEstado(EstadoMiSitio.FAVORITO);

        assertThrows(ErrorArgumentoException.class, () -> servicio.guardar(dto, "usuarioA"));
    }

    @Test
    void guardarAvisoAbiertoCreaLaEntradaSinReferenciaOsm() {
        when(avisoSitioRepository.findById(15L)).thenReturn(Optional.of(aviso));
        when(miSitioOsmRepository.existsByUsuarioAndAvisoSitio(usuario, aviso)).thenReturn(false);
        when(miSitioOsmRepository.saveAndFlush(any(MiSitioOsm.class))).thenAnswer(i -> i.getArgument(0));

        MiSitioOsmDTO dto = servicio.guardar(dtoAviso(15L), "usuarioA");

        assertEquals("Barras Parque Norte", dto.getNombre());
        assertFalse(dto.isReferenciaObsoleta());
    }

    @Test
    void guardarAvisoRechazaRechazadosResueltosDuplicadosYYaGuardados() {
        AvisoSitio rechazado = AvisoSitio.builder().id(16L).autor(usuario).estado(EstadoAvisoSitio.RECHAZADO).build();
        AvisoSitio resuelto = AvisoSitio.builder().id(17L).autor(usuario).estado(EstadoAvisoSitio.RESUELTO)
                .osmResueltoTipo(TipoElementoOsm.NODE).osmResueltoId(99L).build();
        AvisoSitio duplicado = AvisoSitio.builder().id(18L).autor(usuario).estado(EstadoAvisoSitio.DUPLICADO).build();
        when(avisoSitioRepository.findById(16L)).thenReturn(Optional.of(rechazado));
        when(avisoSitioRepository.findById(17L)).thenReturn(Optional.of(resuelto));
        when(avisoSitioRepository.findById(18L)).thenReturn(Optional.of(duplicado));
        when(avisoSitioRepository.findById(15L)).thenReturn(Optional.of(aviso));
        when(avisoSitioRepository.findById(99L)).thenReturn(Optional.empty());
        when(miSitioOsmRepository.existsByUsuarioAndAvisoSitio(usuario, aviso)).thenReturn(true);

        assertThrows(RecursoNoEncontradoException.class, () -> servicio.guardar(dtoAviso(16L), "usuarioA"));
        assertThrows(ErrorArgumentoException.class, () -> servicio.guardar(dtoAviso(17L), "usuarioA"));
        assertThrows(ErrorArgumentoException.class, () -> servicio.guardar(dtoAviso(18L), "usuarioA"));
        assertThrows(RecursoDuplicadoException.class, () -> servicio.guardar(dtoAviso(15L), "usuarioA"));
        assertThrows(RecursoNoEncontradoException.class, () -> servicio.guardar(dtoAviso(99L), "usuarioA"));
        verify(miSitioOsmRepository, never()).saveAndFlush(any());
    }

    @Test
    void refrescarOsmActualizaLaInstantaneaYConservaLaNotaDelUsuario() {
        MiSitioOsm sitio = sitioOsm();
        when(miSitioOsmRepository.findById(10L)).thenReturn(Optional.of(sitio));
        when(exploracionOsmService.obtenerSitioOsmPorReferencia(any())).thenReturn(
                LugarExploracionDTO.builder().nombre("Nuevo nombre").latitud(39.5).longitud(-0.4)
                        .actividades(List.of("CALISTENIA")).direccion("Calle Nueva").acceso("public").build());
        when(miSitioOsmRepository.save(any(MiSitioOsm.class))).thenAnswer(i -> i.getArgument(0));

        MiSitioOsmDTO dto = servicio.refrescar(10L, "usuarioA");

        assertEquals("Nuevo nombre", dto.getNombre());
        assertEquals("mi nota", dto.getNotaPrivada());
        assertFalse(dto.isReferenciaObsoleta());
    }

    @Test
    void refrescarOsmAusenteMarcaLaReferenciaObsoleta() {
        MiSitioOsm sitio = sitioOsm();
        when(miSitioOsmRepository.findById(10L)).thenReturn(Optional.of(sitio));
        when(exploracionOsmService.obtenerSitioOsmPorReferencia(any()))
                .thenThrow(new RecursoNoEncontradoException("no existe"));
        when(miSitioOsmRepository.save(any(MiSitioOsm.class))).thenAnswer(i -> i.getArgument(0));

        MiSitioOsmDTO dto = servicio.refrescar(10L, "usuarioA");

        assertTrue(dto.isReferenciaObsoleta());
        assertEquals("Antiguo", dto.getNombre());
    }

    @Test
    void refrescarConOsmCaidoConservaLaInstantaneaSinGuardar() {
        MiSitioOsm sitio = sitioOsm();
        when(miSitioOsmRepository.findById(10L)).thenReturn(Optional.of(sitio));
        when(exploracionOsmService.obtenerSitioOsmPorReferencia(any()))
                .thenThrow(new ServicioExternoNoDisponibleException("Overpass caído"));

        MiSitioOsmDTO dto = servicio.refrescar(10L, "usuarioA");

        assertTrue(dto.isReferenciaObsoleta());
        verify(miSitioOsmRepository, never()).save(any());
    }

    @Test
    void refrescarUnAvisoCopiaSusDatosOLoMarcaObsoletoSiSeRechazo() {
        MiSitioOsm deAviso = MiSitioOsm.builder().id(11L).usuario(usuario).avisoSitio(aviso)
                .estado(EstadoMiSitio.PENDIENTE).nombreSnapshot("Viejo").fechaCreacion(LocalDateTime.now())
                .fechaActualizacionOsm(LocalDateTime.now()).build();
        when(miSitioOsmRepository.findById(11L)).thenReturn(Optional.of(deAviso));
        when(miSitioOsmRepository.save(any(MiSitioOsm.class))).thenAnswer(i -> i.getArgument(0));

        assertEquals("Barras Parque Norte", servicio.refrescar(11L, "usuarioA").getNombre());

        aviso.setEstado(EstadoAvisoSitio.RECHAZADO);
        assertTrue(servicio.refrescar(11L, "usuarioA").isReferenciaObsoleta());
    }

    @Test
    void refrescarUnSitioSinReferenciaDevuelveLoGuardado() {
        MiSitioOsm huerfano = MiSitioOsm.builder().id(12L).usuario(usuario).estado(EstadoMiSitio.HABITUAL)
                .nombreSnapshot("Sin referencia").referenciaObsoleta(true).fechaCreacion(LocalDateTime.now())
                .fechaActualizacionOsm(LocalDateTime.now()).build();
        when(miSitioOsmRepository.findById(12L)).thenReturn(Optional.of(huerfano));

        assertEquals("Sin referencia", servicio.refrescar(12L, "usuarioA").getNombre());
        verify(miSitioOsmRepository, never()).save(any());
    }

    @Test
    void laMarcaDelAvisoDependeDeSuEstado() {
        for (EstadoAvisoSitio estado : EstadoAvisoSitio.values()) {
            aviso.setEstado(estado);
            MiSitioOsm sitio = MiSitioOsm.builder().id(20L).usuario(usuario).avisoSitio(aviso)
                    .estado(EstadoMiSitio.PENDIENTE).nombreSnapshot("x").fechaCreacion(LocalDateTime.now())
                    .fechaActualizacionOsm(LocalDateTime.now()).build();
            when(miSitioOsmRepository.findById(20L)).thenReturn(Optional.of(sitio));

            String esperada = switch (estado) {
                case SIN_VERIFICAR, EN_REVISION -> AvisoSitioService.MARCA_SIN_VERIFICAR;
                case RESUELTO -> "Resuelto en OSM";
                case DUPLICADO -> "Duplicado";
                case RECHAZADO -> "Rechazado";
            };
            assertEquals(esperada, servicio.obtenerPorId(20L, "usuarioA").getMarca());
        }
    }
}
