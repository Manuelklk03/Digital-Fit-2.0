package com.example.digital_fit.service.Explorar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import com.example.digital_fit.config.security.RateLimiterAccionUsuarioService;
import com.example.digital_fit.dto.Explorar.AvisoSitioAdminDTO;
import com.example.digital_fit.dto.Explorar.AvisoSitioPublicoDTO;
import com.example.digital_fit.dto.Explorar.CrearAvisoSitioDTO;
import com.example.digital_fit.dto.Explorar.LugarExploracionDTO;
import com.example.digital_fit.dto.Explorar.MiAvisoSitioDTO;
import com.example.digital_fit.dto.Explorar.ModerarAvisoSitioDTO;
import com.example.digital_fit.dto.Explorar.ReportarAbusoAvisoDTO;
import com.example.digital_fit.dto.comun.PaginaResponse;
import com.example.digital_fit.exception.DemasiadasPeticionesException;
import com.example.digital_fit.exception.ErrorArgumentoException;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoDuplicadoException;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.AccionModeracionAviso;
import com.example.digital_fit.model.Enums.EstadoAvisoSitio;
import com.example.digital_fit.model.Enums.EstadoMiSitio;
import com.example.digital_fit.model.Enums.Rol;
import com.example.digital_fit.model.Enums.TipoElementoOsm;
import com.example.digital_fit.model.Explorar.AvisoSitio;
import com.example.digital_fit.model.Explorar.MiSitioOsm;
import com.example.digital_fit.model.Explorar.ReferenciaOsm;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Explorar.AvisoSitioRepository;
import com.example.digital_fit.repository.Explorar.MiSitioOsmRepository;
import com.example.digital_fit.repository.Explorar.ReporteAbusoAvisoRepository;

@ExtendWith(MockitoExtension.class)
class AvisoSitioServiceTest {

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

    private RateLimiterAccionUsuarioService rateLimiterService;
    private AvisoSitioService avisoSitioService;

    private Usuario usuarioA;
    private Usuario usuarioB;
    private Usuario admin;
    private AvisoSitio avisoAbierto;
    private LugarExploracionDTO snapshotOsm;

    @BeforeEach
    void setUp() {
        rateLimiterService = new RateLimiterAccionUsuarioService();
        avisoSitioService = new AvisoSitioService(
                avisoSitioRepository,
                reporteAbusoAvisoRepository,
                miSitioOsmRepository,
                usuarioRepository,
                exploracionOsmService,
                rateLimiterService,
                null,
                3,
                600,
                2,
                2,
                600);

        usuarioA = Usuario.builder().id(1L).username("usuarioA").email("a@test.com").password("h").rol(Rol.USER).build();
        usuarioB = Usuario.builder().id(2L).username("usuarioB").email("b@test.com").password("h").rol(Rol.USER).build();
        admin = Usuario.builder().id(9L).username("admin1").email("admin@test.com").password("h").rol(Rol.ADMIN).build();

        avisoAbierto = AvisoSitio.builder()
                .id(15L)
                .autor(usuarioA)
                .nombre("Barras Parque Norte")
                .actividad("CALISTENIA")
                .latitud(39.4750)
                .longitud(-0.3750)
                .direccionAproximada("Parque Norte s/n")
                .notaAutor("Faltan paralelas en OSM")
                .estado(EstadoAvisoSitio.SIN_VERIFICAR)
                .fechaCreacion(LocalDateTime.of(2026, 12, 11, 10, 0))
                .build();

        snapshotOsm = LugarExploracionDTO.builder()
                .osmTipo(TipoElementoOsm.NODE)
                .osmId(555001L)
                .nombre("Barras Parque Norte")
                .categoria("CALISTENIA")
                .actividades(List.of("CALISTENIA"))
                .tipoOrigen("OSM")
                .direccion("Parque Norte")
                .latitud(39.4751)
                .longitud(-0.3751)
                .acceso("yes")
                .build();
    }

    @Test
    void crearConMinimoDeCamposIniciaSinVerificarYRechazaActividadInvalida() {
        CrearAvisoSitioDTO dto = CrearAvisoSitioDTO.builder()
                .nombre("Mesa Ping Pong Plaza")
                .actividad("ping_pong")
                .latitud(39.4700)
                .longitud(-0.3760)
                .notaAutor("Detalle privado para moderador")
                .build();

        when(usuarioRepository.findByUsername("usuarioA")).thenReturn(Optional.of(usuarioA));
        when(avisoSitioRepository.countByAutorAndEstadoIn(usuarioA, AvisoSitioService.ESTADOS_ABIERTOS)).thenReturn(0L);
        when(avisoSitioRepository.findByEstadoIn(AvisoSitioService.ESTADOS_ABIERTOS)).thenReturn(List.of());
        when(avisoSitioRepository.saveAndFlush(any(AvisoSitio.class))).thenAnswer(inv -> {
            AvisoSitio a = inv.getArgument(0);
            a.setId(21L);
            return a;
        });

        MiAvisoSitioDTO creado = avisoSitioService.crear(dto, "usuarioA");

        assertEquals(21L, creado.getId());
        assertEquals(EstadoAvisoSitio.SIN_VERIFICAR, creado.getEstado());
        assertEquals("AVISO_SIN_VERIFICAR", creado.getTipoOrigen());
        assertEquals("Sin verificar", creado.getMarca());
        assertFalse(creado.isVerificado());
        assertEquals("PING_PONG", creado.getActividad());
        assertNull(creado.getOsmResueltoTipo());
        assertNull(creado.getOsmResueltoId());
        assertEquals("Detalle privado para moderador", creado.getNotaAutor());
        verifyNoInteractions(exploracionOsmService);

        CrearAvisoSitioDTO juegosMesa = CrearAvisoSitioDTO.builder()
                .nombre("Club Cartas")
                .actividad("JUEGOS_MESA")
                .latitud(39.47)
                .longitud(-0.37)
                .build();
        assertThrows(ErrorArgumentoException.class, () -> avisoSitioService.crear(juegosMesa, "usuarioA"));
    }

    @Test
    void crearControlaFrecuenciaPorUsuarioYMaximoDeAvisosAbiertos() {
        when(usuarioRepository.findByUsername("usuarioA")).thenReturn(Optional.of(usuarioA));
        when(avisoSitioRepository.findByEstadoIn(AvisoSitioService.ESTADOS_ABIERTOS)).thenReturn(List.of());
        when(avisoSitioRepository.saveAndFlush(any(AvisoSitio.class))).thenAnswer(inv -> inv.getArgument(0));

        // 1º y 2º aviso válidos; 3º bloqueado por máximo de avisos abiertos (2)
        when(avisoSitioRepository.countByAutorAndEstadoIn(usuarioA, AvisoSitioService.ESTADOS_ABIERTOS))
                .thenReturn(0L, 1L, 2L);

        CrearAvisoSitioDTO dto = CrearAvisoSitioDTO.builder()
                .nombre("Pista Uno")
                .actividad("PADEL")
                .latitud(39.48)
                .longitud(-0.38)
                .build();
        avisoSitioService.crear(dto, "usuarioA");
        avisoSitioService.crear(dto, "usuarioA");

        DemasiadasPeticionesException exMaxAbiertos = assertThrows(DemasiadasPeticionesException.class,
                () -> avisoSitioService.crear(dto, "usuarioA"));
        assertTrue(exMaxAbiertos.getMessage().contains("máximo"));

        // El 4º intento en la misma ventana dispara además el rate limit de frecuencia (max 3 en 600s)
        DemasiadasPeticionesException exFrecuencia = assertThrows(DemasiadasPeticionesException.class,
                () -> avisoSitioService.crear(dto, "usuarioA"));
        assertTrue(exFrecuencia.getRetryAfterSeconds() > 0);
    }

    @Test
    void crearDetectaDuplicadoCercanoPorActividadONombreYPermiteOtraActividad() {
        when(usuarioRepository.findByUsername("usuarioB")).thenReturn(Optional.of(usuarioB));
        when(avisoSitioRepository.countByAutorAndEstadoIn(usuarioB, AvisoSitioService.ESTADOS_ABIERTOS)).thenReturn(0L);
        when(avisoSitioRepository.findByEstadoIn(AvisoSitioService.ESTADOS_ABIERTOS)).thenReturn(List.of(avisoAbierto));

        // Misma actividad a ~15 metros de distancia -> 409 duplicado
        CrearAvisoSitioDTO duplicadoActividad = CrearAvisoSitioDTO.builder()
                .nombre("Circuito street workout")
                .actividad("CALISTENIA")
                .latitud(39.4751)
                .longitud(-0.3751)
                .build();
        assertThrows(RecursoDuplicadoException.class, () -> avisoSitioService.crear(duplicadoActividad, "usuarioB"));

        // Mismo nombre normalizado (con distinta capitalización/espacios) aunque cambie actividad -> 409 duplicado
        CrearAvisoSitioDTO duplicadoNombre = CrearAvisoSitioDTO.builder()
                .nombre("  barras   parque norte ")
                .actividad("POLIDEPORTIVO")
                .latitud(39.4751)
                .longitud(-0.3751)
                .build();
        assertThrows(RecursoDuplicadoException.class, () -> avisoSitioService.crear(duplicadoNombre, "usuarioB"));

        // Distinta actividad y distinto nombre en la misma zona -> permitido
        when(avisoSitioRepository.saveAndFlush(any(AvisoSitio.class))).thenAnswer(inv -> {
            AvisoSitio a = inv.getArgument(0);
            a.setId(99L);
            return a;
        });
        CrearAvisoSitioDTO distintaActividad = CrearAvisoSitioDTO.builder()
                .nombre("Mesa ping pong Parque Norte")
                .actividad("PING_PONG")
                .latitud(39.4751)
                .longitud(-0.3751)
                .build();
        MiAvisoSitioDTO creado = avisoSitioService.crear(distintaActividad, "usuarioB");
        assertEquals(99L, creado.getId());
    }

    @Test
    void propiedadSoloAutorPuedeRetirarSuAvisoYSoloSiSigueSinVerificar() {
        when(usuarioRepository.findByUsername("usuarioB")).thenReturn(Optional.of(usuarioB));
        when(usuarioRepository.findByUsername("usuarioA")).thenReturn(Optional.of(usuarioA));
        when(avisoSitioRepository.findById(15L)).thenReturn(Optional.of(avisoAbierto));

        // Usuario B no puede retirar aviso de A -> 403
        assertThrows(OperacionNoPermitida.class, () -> avisoSitioService.retirarMio(15L, "usuarioB"));
        verify(avisoSitioRepository, never()).delete(any());

        // Guardados ajenos se conservan marcados como obsoletos; el guardado propio se elimina
        MiSitioOsm guardadoPropio = MiSitioOsm.builder().id(1L).usuario(usuarioA).avisoSitio(avisoAbierto).build();
        MiSitioOsm guardadoAjeno = MiSitioOsm.builder().id(2L).usuario(usuarioB).avisoSitio(avisoAbierto).build();
        when(miSitioOsmRepository.findByAvisoSitio(avisoAbierto)).thenReturn(List.of(guardadoPropio, guardadoAjeno));

        avisoSitioService.retirarMio(15L, "usuarioA");

        verify(miSitioOsmRepository).delete(guardadoPropio);
        assertNull(guardadoAjeno.getAvisoSitio());
        assertTrue(guardadoAjeno.isReferenciaObsoleta());
        verify(miSitioOsmRepository).save(guardadoAjeno);
        verify(avisoSitioRepository).delete(avisoAbierto);

        // Si ya pasó a EN_REVISION, el autor ya no puede retirarlo -> 400
        avisoAbierto.setEstado(EstadoAvisoSitio.EN_REVISION);
        assertThrows(ErrorArgumentoException.class, () -> avisoSitioService.retirarMio(15L, "usuarioA"));
    }

    @Test
    void moderarEnRevisionConNotaOsmSigueSinVerificarYAprobarResuelveEnlazandoSinPerderConflictos() {
        when(usuarioRepository.findByUsername("admin1")).thenReturn(Optional.of(admin));
        when(avisoSitioRepository.findById(15L)).thenReturn(Optional.of(avisoAbierto));
        when(avisoSitioRepository.saveAndFlush(any(AvisoSitio.class))).thenAnswer(inv -> inv.getArgument(0));
        when(reporteAbusoAvisoRepository.countByAviso(avisoAbierto)).thenReturn(0L);

        // 1. Poner EN_REVISION con nota pública de OSM -> sigue sin verificar
        ModerarAvisoSitioDTO enRevision = ModerarAvisoSitioDTO.builder()
                .accion(AccionModeracionAviso.EN_REVISION)
                .notaOsmUrl("https://www.openstreetmap.org/note/12345")
                .comentarioModeracion("Nota abierta en OSM")
                .build();
        AvisoSitioAdminDTO dtoRevision = avisoSitioService.moderar(15L, enRevision, "admin1");
        assertEquals(EstadoAvisoSitio.EN_REVISION, dtoRevision.getEstado());
        assertEquals("Sin verificar", dtoRevision.getMarca());
        assertFalse(dtoRevision.isVerificado());
        assertNull(dtoRevision.getOsmResueltoId());

        // 2. APROBAR resolviendo contra objeto OSM verificado:
        //    - usuarioA solo guardó el aviso -> se migra a (NODE, 555001) conservando FAVORITO y notaPrivada
        //    - usuarioB ya tenía guardado tanto el aviso como (NODE, 555001) -> se conservan ambos sin sobrescribir
        MiSitioOsm guardadoSoloAviso = MiSitioOsm.builder()
                .id(101L)
                .usuario(usuarioA)
                .avisoSitio(avisoAbierto)
                .estado(EstadoMiSitio.FAVORITO)
                .notaPrivada("Mi sitio favorito de barras")
                .build();
        MiSitioOsm guardadoConConflicto = MiSitioOsm.builder()
                .id(102L)
                .usuario(usuarioB)
                .avisoSitio(avisoAbierto)
                .estado(EstadoMiSitio.PENDIENTE)
                .notaPrivada("Nota del aviso que no debe perderse")
                .build();

        when(exploracionOsmService.obtenerSitioOsmPorReferencia(new ReferenciaOsm(TipoElementoOsm.NODE, 555001L)))
                .thenReturn(snapshotOsm);
        when(miSitioOsmRepository.findByAvisoSitio(avisoAbierto))
                .thenReturn(List.of(guardadoSoloAviso, guardadoConConflicto));
        when(miSitioOsmRepository.existsByUsuarioAndOsmTipoAndOsmId(usuarioA, TipoElementoOsm.NODE, 555001L))
                .thenReturn(false);
        when(miSitioOsmRepository.existsByUsuarioAndOsmTipoAndOsmId(usuarioB, TipoElementoOsm.NODE, 555001L))
                .thenReturn(true);

        ModerarAvisoSitioDTO aprobar = ModerarAvisoSitioDTO.builder()
                .accion(AccionModeracionAviso.APROBAR)
                .osmTipo(TipoElementoOsm.NODE)
                .osmId(555001L)
                .comentarioModeracion("Dado de alta en OSM")
                .build();

        AvisoSitioAdminDTO resuelto = avisoSitioService.moderar(15L, aprobar, "admin1");
        assertEquals(EstadoAvisoSitio.RESUELTO, resuelto.getEstado());
        assertTrue(resuelto.isVerificado());
        assertEquals(TipoElementoOsm.NODE, resuelto.getOsmResueltoTipo());
        assertEquals(555001L, resuelto.getOsmResueltoId());
        assertNotNull(resuelto.getFechaResolucion());

        // usuarioA migrado a OSM preservando estado y nota
        assertEquals(TipoElementoOsm.NODE, guardadoSoloAviso.getOsmTipo());
        assertEquals(555001L, guardadoSoloAviso.getOsmId());
        assertNull(guardadoSoloAviso.getAvisoSitio());
        assertEquals(EstadoMiSitio.FAVORITO, guardadoSoloAviso.getEstado());
        assertEquals("Mi sitio favorito de barras", guardadoSoloAviso.getNotaPrivada());
        verify(miSitioOsmRepository).save(guardadoSoloAviso);

        // usuarioB conserva su guardado del aviso sin pisar su guardado previo de OSM
        assertEquals(avisoAbierto, guardadoConConflicto.getAvisoSitio());
        assertNull(guardadoConConflicto.getOsmId());
        assertEquals(EstadoMiSitio.PENDIENTE, guardadoConConflicto.getEstado());
        assertEquals("Nota del aviso que no debe perderse", guardadoConConflicto.getNotaPrivada());
        verify(miSitioOsmRepository, never()).save(guardadoConConflicto);

        // Un aviso ya resuelto no admite segunda moderación
        assertThrows(ErrorArgumentoException.class, () -> avisoSitioService.moderar(15L, aprobar, "admin1"));
    }

    @Test
    void rechazarRetiraDeVistaPublicaYMarcaGuardadosComoObsoletos() {
        when(usuarioRepository.findByUsername("admin1")).thenReturn(Optional.of(admin));
        when(avisoSitioRepository.findById(15L)).thenReturn(Optional.of(avisoAbierto));
        when(avisoSitioRepository.saveAndFlush(any(AvisoSitio.class))).thenAnswer(inv -> inv.getArgument(0));
        when(reporteAbusoAvisoRepository.countByAviso(avisoAbierto)).thenReturn(2L);

        MiSitioOsm guardado = MiSitioOsm.builder()
                .id(200L)
                .usuario(usuarioB)
                .avisoSitio(avisoAbierto)
                .estado(EstadoMiSitio.HABITUAL)
                .build();
        when(miSitioOsmRepository.findByAvisoSitio(avisoAbierto)).thenReturn(List.of(guardado));

        // Sin motivo debe fallar con 400
        ModerarAvisoSitioDTO sinMotivo = ModerarAvisoSitioDTO.builder()
                .accion(AccionModeracionAviso.RECHAZAR)
                .build();
        assertThrows(ErrorArgumentoException.class, () -> avisoSitioService.moderar(15L, sinMotivo, "admin1"));

        ModerarAvisoSitioDTO rechazar = ModerarAvisoSitioDTO.builder()
                .accion(AccionModeracionAviso.RECHAZAR)
                .comentarioModeracion("Instalación privada falsa")
                .build();
        AvisoSitioAdminDTO res = avisoSitioService.moderar(15L, rechazar, "admin1");

        assertEquals(EstadoAvisoSitio.RECHAZADO, res.getEstado());
        assertEquals(2L, res.getTotalReportesAbuso());
        assertTrue(guardado.isReferenciaObsoleta());
        assertNotNull(guardado.getMotivoObsolescencia());
        verify(miSitioOsmRepository).save(guardado);

        // El aviso rechazado se retira de la consulta pública (404), pero sigue en admin
        assertThrows(RecursoNoEncontradoException.class, () -> avisoSitioService.obtenerPublicoPorId(15L));
        AvisoSitioAdminDTO adminDto = avisoSitioService.obtenerAdminPorId(15L);
        assertEquals(EstadoAvisoSitio.RECHAZADO, adminDto.getEstado());
    }

    @Test
    void marcarDuplicadoDeOtroAvisoFusionaGuardadosSinPerderExistentes() {
        AvisoSitio canonico = AvisoSitio.builder()
                .id(10L)
                .autor(usuarioB)
                .nombre("Calistenia Parque Norte Oficial")
                .actividad("CALISTENIA")
                .latitud(39.4750)
                .longitud(-0.3750)
                .estado(EstadoAvisoSitio.EN_REVISION)
                .fechaCreacion(LocalDateTime.now())
                .build();

        when(usuarioRepository.findByUsername("admin1")).thenReturn(Optional.of(admin));
        when(avisoSitioRepository.findById(15L)).thenReturn(Optional.of(avisoAbierto));
        when(avisoSitioRepository.findById(10L)).thenReturn(Optional.of(canonico));
        when(avisoSitioRepository.saveAndFlush(any(AvisoSitio.class))).thenAnswer(inv -> inv.getArgument(0));
        when(reporteAbusoAvisoRepository.countByAviso(avisoAbierto)).thenReturn(0L);

        MiSitioOsm guardadoUsuarioA = MiSitioOsm.builder()
                .id(301L)
                .usuario(usuarioA)
                .avisoSitio(avisoAbierto)
                .estado(EstadoMiSitio.FAVORITO)
                .notaPrivada("Nota que debe conservarse")
                .build();
        when(miSitioOsmRepository.findByAvisoSitio(avisoAbierto)).thenReturn(List.of(guardadoUsuarioA));
        when(miSitioOsmRepository.existsByUsuarioAndAvisoSitio(usuarioA, canonico)).thenReturn(false);

        ModerarAvisoSitioDTO duplicado = ModerarAvisoSitioDTO.builder()
                .accion(AccionModeracionAviso.MARCAR_DUPLICADO)
                .avisoDuplicadoDeId(10L)
                .comentarioModeracion("Duplicado del aviso 10")
                .build();

        AvisoSitioAdminDTO res = avisoSitioService.moderar(15L, duplicado, "admin1");
        assertEquals(EstadoAvisoSitio.DUPLICADO, res.getEstado());
        assertEquals(10L, res.getAvisoDuplicadoDeId());
        assertEquals(canonico, guardadoUsuarioA.getAvisoSitio());
        assertEquals(EstadoMiSitio.FAVORITO, guardadoUsuarioA.getEstado());
        assertEquals("Nota que debe conservarse", guardadoUsuarioA.getNotaPrivada());
        verify(miSitioOsmRepository).save(guardadoUsuarioA);
    }

    @Test
    void reportarAbusoRechazaDuplicadoYListarPublicosValidaSort() {
        when(usuarioRepository.findByUsername("usuarioB")).thenReturn(Optional.of(usuarioB));
        when(avisoSitioRepository.findById(15L)).thenReturn(Optional.of(avisoAbierto));
        when(reporteAbusoAvisoRepository.existsByAvisoAndUsuario(avisoAbierto, usuarioB))
                .thenReturn(false, true);

        ReportarAbusoAvisoDTO reporte = new ReportarAbusoAvisoDTO("Sitio inexistente en esa calle");
        avisoSitioService.reportarAbuso(15L, reporte, "usuarioB");
        verify(reporteAbusoAvisoRepository).saveAndFlush(any());

        assertThrows(RecursoDuplicadoException.class,
                () -> avisoSitioService.reportarAbuso(15L, reporte, "usuarioB"));

        // Sort no permitido en listarPublicos -> 400
        assertThrows(ErrorArgumentoException.class, () -> avisoSitioService.listarPublicos(
                null, null, null, null, PageRequest.of(0, 20, Sort.by("autor.password"))));

        // Listar público en orden válido nunca expone datos del autor
        when(avisoSitioRepository.findByEstadoIn(any(), any()))
                .thenReturn(new PageImpl<>(List.of(avisoAbierto)));
        PaginaResponse<AvisoSitioPublicoDTO> pagina = avisoSitioService.listarPublicos(
                null, null, null, null, PageRequest.of(0, 20));
        assertEquals(1, pagina.content().size());
        assertEquals("Sin verificar", pagina.content().get(0).getMarca());
    }
}
