package com.example.digital_fit.service.Explorar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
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
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import com.example.digital_fit.config.security.RateLimiterAccionUsuarioService;
import com.example.digital_fit.dto.Explorar.AvisoSitioAdminDTO;
import com.example.digital_fit.dto.Explorar.AvisoSitioPublicoDTO;
import com.example.digital_fit.dto.Explorar.MiAvisoSitioDTO;
import com.example.digital_fit.dto.comun.PaginaResponse;
import com.example.digital_fit.exception.ErrorArgumentoException;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.EstadoAvisoSitio;
import com.example.digital_fit.model.Enums.Rol;
import com.example.digital_fit.model.Explorar.AvisoSitio;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Explorar.AvisoSitioRepository;
import com.example.digital_fit.repository.Explorar.MiSitioOsmRepository;
import com.example.digital_fit.repository.Explorar.ReporteAbusoAvisoRepository;

/** Listados, detalle y validaciones de entrada de {@link AvisoSitioService}. */
@ExtendWith(MockitoExtension.class)
class AvisoSitioServiceListadosTest {

    @Mock
    private AvisoSitioRepository avisoSitioRepository;
    @Mock
    private ReporteAbusoAvisoRepository reporteAbusoAvisoRepository;
    @Mock
    private MiSitioOsmRepository miSitioOsmRepository;
    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private ExploracionOsmService exploracionOsmService;

    private AvisoSitioService servicio;
    private Usuario autor;
    private AvisoSitio cercano;
    private AvisoSitio lejano;
    private final Pageable pagina = PageRequest.of(0, 10);

    @BeforeEach
    void setUp() {
        servicio = new AvisoSitioService(
                avisoSitioRepository, reporteAbusoAvisoRepository, miSitioOsmRepository, usuarioRepository,
                exploracionOsmService, new RateLimiterAccionUsuarioService(), null, 3, 600, 2, 2, 600);

        autor = Usuario.builder().id(1L).username("usuarioA").email("a@test.com").password("h").rol(Rol.USER).build();
        cercano = aviso(15L, "Barras Parque Norte", 39.4750, -0.3750, EstadoAvisoSitio.SIN_VERIFICAR);
        lejano = aviso(16L, "Barras lejanas", 41.3800, 2.1700, EstadoAvisoSitio.SIN_VERIFICAR);
    }

    private AvisoSitio aviso(Long id, String nombre, double lat, double lon, EstadoAvisoSitio estado) {
        return AvisoSitio.builder()
                .id(id).autor(autor).nombre(nombre).actividad("CALISTENIA")
                .latitud(lat).longitud(lon).estado(estado)
                .fechaCreacion(LocalDateTime.of(2026, 12, 11, 10, 0))
                .build();
    }

    @Test
    void listarPublicosPorZonaDescartaLosLejanosYOrdenaPorDistancia() {
        when(avisoSitioRepository.findByEstadoIn(AvisoSitioService.ESTADOS_ABIERTOS))
                .thenReturn(List.of(lejano, cercano));

        PaginaResponse<AvisoSitioPublicoDTO> res = servicio.listarPublicos(39.4700, -0.3700, 5.0, null, pagina);

        assertEquals(1, res.content().size());
        assertEquals(15L, res.content().get(0).getId());
        assertTrue(res.content().get(0).getDistanciaKm() <= 5.0);
    }

    @Test
    void listarPublicosPorZonaYActividadUsaElFiltroDeActividadYRadioPorDefecto() {
        when(avisoSitioRepository.findByEstadoInAndActividadIgnoreCase(AvisoSitioService.ESTADOS_ABIERTOS, "CALISTENIA"))
                .thenReturn(List.of(cercano));

        PaginaResponse<AvisoSitioPublicoDTO> res = servicio.listarPublicos(39.4700, -0.3700, null, "calistenia", pagina);

        assertEquals(1, res.content().size());
    }

    @Test
    void listarPublicosSinZonaPagina() {
        Page<AvisoSitio> sinFiltro = new PageImpl<>(List.of(cercano), pagina, 1);
        when(avisoSitioRepository.findByEstadoIn(eq(AvisoSitioService.ESTADOS_ABIERTOS), any(Pageable.class)))
                .thenReturn(sinFiltro);
        when(avisoSitioRepository.findByEstadoInAndActividadIgnoreCase(
                eq(AvisoSitioService.ESTADOS_ABIERTOS), eq("CALISTENIA"), any(Pageable.class)))
                .thenReturn(sinFiltro);

        assertEquals(1, servicio.listarPublicos(null, null, null, null, pagina).content().size());
        assertEquals(1, servicio.listarPublicos(null, null, null, "CALISTENIA", pagina).content().size());
        assertEquals(1, servicio.listarPublicos(null, null, null, "todos", pagina).content().size());
    }

    @Test
    void listarPublicosRechazaZonaIncompletaCoordenadasRadioYActividadInvalidos() {
        assertThrows(ErrorArgumentoException.class, () -> servicio.listarPublicos(39.4, null, null, null, pagina));
        assertThrows(ErrorArgumentoException.class, () -> servicio.listarPublicos(91.0, 0.0, null, null, pagina));
        assertThrows(ErrorArgumentoException.class, () -> servicio.listarPublicos(0.0, 181.0, null, null, pagina));
        assertThrows(ErrorArgumentoException.class, () -> servicio.listarPublicos(0.0, 0.0, 0.0, null, pagina));
        assertThrows(ErrorArgumentoException.class, () -> servicio.listarPublicos(0.0, 0.0, 9999.0, null, pagina));
        assertThrows(ErrorArgumentoException.class, () -> servicio.listarPublicos(null, null, null, "AJEDREZ", pagina));
    }

    @Test
    void obtenerPublicoPorIdOcultaLosRechazadosYLosInexistentes() {
        AvisoSitio rechazado = aviso(17L, "Rechazado", 39.4, -0.3, EstadoAvisoSitio.RECHAZADO);
        when(avisoSitioRepository.findById(15L)).thenReturn(Optional.of(cercano));
        when(avisoSitioRepository.findById(17L)).thenReturn(Optional.of(rechazado));
        when(avisoSitioRepository.findById(99L)).thenReturn(Optional.empty());

        assertEquals(15L, servicio.obtenerPublicoPorId(15L).getId());
        assertThrows(RecursoNoEncontradoException.class, () -> servicio.obtenerPublicoPorId(17L));
        assertThrows(RecursoNoEncontradoException.class, () -> servicio.obtenerPublicoPorId(99L));
    }

    @Test
    void listarMiosDevuelveLosAvisosDelAutor() {
        when(usuarioRepository.findByUsername("usuarioA")).thenReturn(Optional.of(autor));
        when(avisoSitioRepository.findByAutor(eq(autor), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(cercano), pagina, 1));

        PaginaResponse<MiAvisoSitioDTO> res = servicio.listarMios("usuarioA", pagina);

        assertEquals(1, res.content().size());
        assertThrows(RecursoNoEncontradoException.class, () -> servicio.listarMios("nadie", pagina));
    }

    @Test
    void listarAdminCombinaEstadoYSoloReportados() {
        Page<AvisoSitio> una = new PageImpl<>(List.of(cercano), pagina, 1);
        when(avisoSitioRepository.findReportadosPorEstado(eq(EstadoAvisoSitio.SIN_VERIFICAR), any(Pageable.class)))
                .thenReturn(una);
        when(avisoSitioRepository.findReportados(any(Pageable.class))).thenReturn(una);
        when(avisoSitioRepository.findByEstado(eq(EstadoAvisoSitio.EN_REVISION), any(Pageable.class))).thenReturn(una);
        when(avisoSitioRepository.findAll(any(Pageable.class))).thenReturn(una);

        assertEquals(1, servicio.listarAdmin(EstadoAvisoSitio.SIN_VERIFICAR, true, pagina).content().size());
        assertEquals(1, servicio.listarAdmin(null, true, pagina).content().size());
        assertEquals(1, servicio.listarAdmin(EstadoAvisoSitio.EN_REVISION, false, pagina).content().size());
        assertEquals(1, servicio.listarAdmin(null, false, pagina).content().size());
        verify(avisoSitioRepository).findAll(any(Pageable.class));
    }

    @Test
    void obtenerAdminPorIdDevuelveElDetalleOFalla() {
        when(avisoSitioRepository.findById(15L)).thenReturn(Optional.of(cercano));
        when(avisoSitioRepository.findById(99L)).thenReturn(Optional.empty());

        AvisoSitioAdminDTO dto = servicio.obtenerAdminPorId(15L);

        assertEquals(15L, dto.getId());
        assertThrows(RecursoNoEncontradoException.class, () -> servicio.obtenerAdminPorId(99L));
    }
}
