package com.example.digital_fit.service.Explorar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import java.lang.reflect.Method;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;

import com.example.digital_fit.config.security.RateLimiterAccionUsuarioService;
import com.example.digital_fit.dto.Explorar.ActualizarMiSitioOsmDTO;
import com.example.digital_fit.dto.Explorar.CrearMiSitioOsmDTO;
import com.example.digital_fit.dto.Explorar.LugarExploracionDTO;
import com.example.digital_fit.dto.Explorar.MiSitioOsmDTO;
import com.example.digital_fit.dto.comun.PaginaResponse;
import com.example.digital_fit.exception.DemasiadasPeticionesException;
import com.example.digital_fit.exception.ErrorArgumentoException;
import com.example.digital_fit.exception.OperacionNoPermitida;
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
import com.example.digital_fit.model.Explorar.ReferenciaOsm;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Explorar.AvisoSitioRepository;
import com.example.digital_fit.repository.Explorar.MiSitioOsmRepository;

@ExtendWith(MockitoExtension.class)
class MiSitioOsmServiceTest {

    @Mock
    private MiSitioOsmRepository miSitioOsmRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private ExploracionOsmService exploracionOsmService;

    private MiSitioOsmService miSitioOsmService;

    private Usuario usuarioA;
    private Usuario usuarioB;
    private MiSitioOsm sitioDeA;
    private LugarExploracionDTO snapshotOsm;

    @BeforeEach
    void setUp() {
        miSitioOsmService = new MiSitioOsmService(
                miSitioOsmRepository,
                usuarioRepository,
                exploracionOsmService);

        usuarioA = Usuario.builder()
                .id(1L)
                .username("usuarioA")
                .email("a@ejemplo.com")
                .password("hash")
                .rol(Rol.USER)
                .build();

        usuarioB = Usuario.builder()
                .id(2L)
                .username("usuarioB")
                .email("b@ejemplo.com")
                .password("hash")
                .rol(Rol.USER)
                .build();

        snapshotOsm = LugarExploracionDTO.builder()
                .osmTipo(TipoElementoOsm.WAY)
                .osmId(12345L)
                .nombre("Club Padel Turia")
                .categoria("PADEL")
                .actividades(List.of("PADEL", "POLIDEPORTIVO"))
                .tipoOrigen("OSM")
                .direccion("Calle Mayor 12, Valencia")
                .latitud(39.4699)
                .longitud(-0.3763)
                .acceso("public")
                .build();

        sitioDeA = MiSitioOsm.builder()
                .id(10L)
                .usuario(usuarioA)
                .osmTipo(TipoElementoOsm.WAY)
                .osmId(12345L)
                .estado(EstadoMiSitio.FAVORITO)
                .notaPrivada("Nota inicial")
                .nombreSnapshot("Club Padel Turia")
                .latitudSnapshot(39.4699)
                .longitudSnapshot(-0.3763)
                .direccionSnapshot("Calle Mayor 12, Valencia")
                .actividadesSnapshot("PADEL,POLIDEPORTIVO")
                .accesoSnapshot("public")
                .fechaActualizacionOsm(LocalDateTime.now())
                .fechaCreacion(LocalDateTime.now())
                .build();
    }

    @Test
    void guardarSinTransaccionAbiertaDuranteOverpassRellenaSnapshotDesdeServidor() throws Exception {
        Method metodoGuardar = MiSitioOsmService.class.getMethod("guardar", CrearMiSitioOsmDTO.class, String.class);
        assertFalse(metodoGuardar.isAnnotationPresent(Transactional.class),
                "guardar no debe mantener una transacción JDBC abierta durante la llamada externa a Overpass");

        CrearMiSitioOsmDTO entrada = CrearMiSitioOsmDTO.builder()
                .osmTipo(TipoElementoOsm.WAY)
                .osmId(12345L)
                .estado(EstadoMiSitio.FAVORITO)
                .notaPrivada("  Buena pista  ")
                .build();

        when(usuarioRepository.findByUsername("usuarioA")).thenReturn(Optional.of(usuarioA));
        when(miSitioOsmRepository.existsByUsuarioAndOsmTipoAndOsmId(usuarioA, TipoElementoOsm.WAY, 12345L))
                .thenReturn(false);
        when(exploracionOsmService.obtenerSitioOsmPorReferencia(new ReferenciaOsm(TipoElementoOsm.WAY, 12345L)))
                .thenReturn(snapshotOsm);
        when(miSitioOsmRepository.saveAndFlush(any(MiSitioOsm.class))).thenAnswer(inv -> {
            MiSitioOsm s = inv.getArgument(0);
            s.setId(10L);
            return s;
        });

        MiSitioOsmDTO resultado = miSitioOsmService.guardar(entrada, "usuarioA");

        assertNotNull(resultado);
        assertEquals(10L, resultado.getId());
        assertEquals(TipoElementoOsm.WAY, resultado.getOsmTipo());
        assertEquals(12345L, resultado.getOsmId());
        assertEquals(EstadoMiSitio.FAVORITO, resultado.getEstado());
        assertEquals("Buena pista", resultado.getNotaPrivada());
        assertEquals("Club Padel Turia", resultado.getNombre());
        assertEquals(List.of("PADEL", "POLIDEPORTIVO"), resultado.getActividades());
        assertEquals("public", resultado.getAcceso());
        assertNotNull(resultado.getFechaActualizacionOsm());

        InOrder orden = inOrder(miSitioOsmRepository, exploracionOsmService);
        orden.verify(miSitioOsmRepository).existsByUsuarioAndOsmTipoAndOsmId(usuarioA, TipoElementoOsm.WAY, 12345L);
        orden.verify(exploracionOsmService).obtenerSitioOsmPorReferencia(new ReferenciaOsm(TipoElementoOsm.WAY, 12345L));
        orden.verify(miSitioOsmRepository).saveAndFlush(any(MiSitioOsm.class));
    }

    @Test
    void guardarDuplicadoPrevioLanza409SinLlamarAOverpass() {
        CrearMiSitioOsmDTO entrada = CrearMiSitioOsmDTO.builder()
                .osmTipo(TipoElementoOsm.WAY)
                .osmId(12345L)
                .estado(EstadoMiSitio.FAVORITO)
                .build();

        when(usuarioRepository.findByUsername("usuarioA")).thenReturn(Optional.of(usuarioA));
        when(miSitioOsmRepository.existsByUsuarioAndOsmTipoAndOsmId(usuarioA, TipoElementoOsm.WAY, 12345L))
                .thenReturn(true);

        assertThrows(RecursoDuplicadoException.class, () -> miSitioOsmService.guardar(entrada, "usuarioA"));
        verifyNoInteractions(exploracionOsmService);
        verify(miSitioOsmRepository, never()).saveAndFlush(any());
    }

    @Test
    void guardarConcurrenciaDataIntegrityViolationLanza409() {
        CrearMiSitioOsmDTO entrada = CrearMiSitioOsmDTO.builder()
                .osmTipo(TipoElementoOsm.WAY)
                .osmId(12345L)
                .estado(EstadoMiSitio.HABITUAL)
                .build();

        when(usuarioRepository.findByUsername("usuarioA")).thenReturn(Optional.of(usuarioA));
        when(miSitioOsmRepository.existsByUsuarioAndOsmTipoAndOsmId(usuarioA, TipoElementoOsm.WAY, 12345L))
                .thenReturn(false);
        when(exploracionOsmService.obtenerSitioOsmPorReferencia(new ReferenciaOsm(TipoElementoOsm.WAY, 12345L)))
                .thenReturn(snapshotOsm);
        when(miSitioOsmRepository.saveAndFlush(any(MiSitioOsm.class)))
                .thenThrow(new DataIntegrityViolationException("uk_mis_sitios_usuario_osm"));

        assertThrows(RecursoDuplicadoException.class, () -> miSitioOsmService.guardar(entrada, "usuarioA"));
    }

    @Test
    void guardarCuandoOverpassFallaPropaga503YNoPersisteNada() {
        CrearMiSitioOsmDTO entrada = CrearMiSitioOsmDTO.builder()
                .osmTipo(TipoElementoOsm.WAY)
                .osmId(12345L)
                .estado(EstadoMiSitio.PENDIENTE)
                .build();

        when(usuarioRepository.findByUsername("usuarioA")).thenReturn(Optional.of(usuarioA));
        when(miSitioOsmRepository.existsByUsuarioAndOsmTipoAndOsmId(usuarioA, TipoElementoOsm.WAY, 12345L))
                .thenReturn(false);
        when(exploracionOsmService.obtenerSitioOsmPorReferencia(any()))
                .thenThrow(new ServicioExternoNoDisponibleException("Overpass no responde"));

        assertThrows(ServicioExternoNoDisponibleException.class, () -> miSitioOsmService.guardar(entrada, "usuarioA"));
        verify(miSitioOsmRepository, never()).saveAndFlush(any());
        verify(miSitioOsmRepository, never()).save(any());
    }

    @Test
    void aislamientoEntreDosUsuariosEnListadoDetalleActualizacionYBorrado() {
        when(usuarioRepository.findByUsername("usuarioB")).thenReturn(Optional.of(usuarioB));
        when(miSitioOsmRepository.findByUsuario(any(), any()))
                .thenReturn(new PageImpl<>(List.of(), PageRequest.of(0, 20), 0));

        PaginaResponse<MiSitioOsmDTO> listaDeB = miSitioOsmService.listar("usuarioB", null, PageRequest.of(0, 20));
        assertTrue(listaDeB.content().isEmpty());
        verify(miSitioOsmRepository).findByUsuario(any(Usuario.class), any(Pageable.class));

        when(miSitioOsmRepository.findById(10L)).thenReturn(Optional.of(sitioDeA));

        assertThrows(OperacionNoPermitida.class, () -> miSitioOsmService.obtenerPorId(10L, "usuarioB"));

        ActualizarMiSitioOsmDTO cambio = ActualizarMiSitioOsmDTO.builder()
                .estado(EstadoMiSitio.HABITUAL)
                .notaPrivada("Intento ajeno")
                .build();
        assertThrows(OperacionNoPermitida.class, () -> miSitioOsmService.actualizar(10L, cambio, "usuarioB"));
        verify(miSitioOsmRepository, never()).save(any());

        assertThrows(OperacionNoPermitida.class, () -> miSitioOsmService.eliminar(10L, "usuarioB"));
        verify(miSitioOsmRepository, never()).delete(any());
    }

    @Test
    void actualizarSinNotaPrivadaBorraLaNotaPrevia() {
        when(usuarioRepository.findByUsername("usuarioA")).thenReturn(Optional.of(usuarioA));
        when(miSitioOsmRepository.findById(10L)).thenReturn(Optional.of(sitioDeA));
        when(miSitioOsmRepository.save(any(MiSitioOsm.class))).thenAnswer(inv -> inv.getArgument(0));

        ActualizarMiSitioOsmDTO sinNota = ActualizarMiSitioOsmDTO.builder()
                .estado(EstadoMiSitio.HABITUAL)
                .notaPrivada(null)
                .build();

        MiSitioOsmDTO actualizado = miSitioOsmService.actualizar(10L, sinNota, "usuarioA");

        assertEquals(EstadoMiSitio.HABITUAL, actualizado.getEstado());
        assertNull(actualizado.getNotaPrivada());

        ArgumentCaptor<MiSitioOsm> captor = ArgumentCaptor.forClass(MiSitioOsm.class);
        verify(miSitioOsmRepository).save(captor.capture());
        assertNull(captor.getValue().getNotaPrivada());
    }

    @Test
    void listarRechazaCampoSortNoPermitidoConError400YAceptaPermitido() {
        when(usuarioRepository.findByUsername("usuarioA")).thenReturn(Optional.of(usuarioA));

        Pageable sortIlegal = PageRequest.of(0, 20, Sort.by("usuario.password"));
        assertThrows(ErrorArgumentoException.class, () -> miSitioOsmService.listar("usuarioA", null, sortIlegal));
        verify(miSitioOsmRepository, never()).findByUsuario(any(), any());

        Page<MiSitioOsm> paginaValida = new PageImpl<>(List.of(sitioDeA), PageRequest.of(0, 20, Sort.by("nombreSnapshot")), 1);
        when(miSitioOsmRepository.findByUsuarioAndEstado(any(), any(), any())).thenReturn(paginaValida);

        PaginaResponse<MiSitioOsmDTO> res = miSitioOsmService.listar(
                "usuarioA",
                EstadoMiSitio.FAVORITO,
                PageRequest.of(0, 20, Sort.by("nombreSnapshot")));
        assertEquals(1, res.totalElements());
        assertEquals("Club Padel Turia", res.content().get(0).getNombre());
    }

    @Test
    void guardarAplicaLimiteDeFrecuenciaPorUsuarioAntesDeLlamarAOverpass() {
        AvisoSitioRepository avisoRepo = org.mockito.Mockito.mock(AvisoSitioRepository.class);
        RateLimiterAccionUsuarioService limiter = new RateLimiterAccionUsuarioService();
        MiSitioOsmService servicioLimitado = new MiSitioOsmService(
                miSitioOsmRepository,
                avisoRepo,
                usuarioRepository,
                exploracionOsmService,
                limiter,
                null,
                null,
                2,
                60);

        when(usuarioRepository.findByUsername("usuarioA")).thenReturn(Optional.of(usuarioA));
        when(miSitioOsmRepository.existsByUsuarioAndOsmTipoAndOsmId(any(), any(), any())).thenReturn(false);
        when(exploracionOsmService.obtenerSitioOsmPorReferencia(any())).thenReturn(snapshotOsm);
        when(miSitioOsmRepository.saveAndFlush(any(MiSitioOsm.class))).thenAnswer(inv -> {
            MiSitioOsm s = inv.getArgument(0);
            s.setId(50L);
            return s;
        });

        CrearMiSitioOsmDTO entrada1 = CrearMiSitioOsmDTO.builder()
                .osmTipo(TipoElementoOsm.WAY).osmId(101L).estado(EstadoMiSitio.FAVORITO).build();
        CrearMiSitioOsmDTO entrada2 = CrearMiSitioOsmDTO.builder()
                .osmTipo(TipoElementoOsm.WAY).osmId(102L).estado(EstadoMiSitio.HABITUAL).build();
        CrearMiSitioOsmDTO entrada3 = CrearMiSitioOsmDTO.builder()
                .osmTipo(TipoElementoOsm.WAY).osmId(103L).estado(EstadoMiSitio.PENDIENTE).build();

        servicioLimitado.guardar(entrada1, "usuarioA");
        servicioLimitado.guardar(entrada2, "usuarioA");

        DemasiadasPeticionesException ex = assertThrows(DemasiadasPeticionesException.class,
                () -> servicioLimitado.guardar(entrada3, "usuarioA"));
        assertTrue(ex.getRetryAfterSeconds() > 0);
        verifyNoMoreInteractions(exploracionOsmService);
    }

    @Test
    void guardarDelCatalogoCopiaLosDatosDelCentroSinConsultarOsm() {
        var centros = org.mockito.Mockito.mock(com.example.digital_fit.repository.CentroPrivado.CentroPrivadoBaseRepository.class);
        var centro = org.mockito.Mockito.mock(com.example.digital_fit.model.CentroPrivado.CentroPrivadoBase.class);
        when(centro.getNombre()).thenReturn("Gimnasio Centro");
        when(centro.getLatitud()).thenReturn(39.47);
        when(centro.getLongitud()).thenReturn(-0.37);
        when(centros.findById(3L)).thenReturn(Optional.of(centro));
        when(usuarioRepository.findByUsername("usuarioA")).thenReturn(Optional.of(usuarioA));
        when(miSitioOsmRepository.saveAndFlush(any(MiSitioOsm.class))).thenAnswer(inv -> inv.getArgument(0));
        MiSitioOsmService servicio = new MiSitioOsmService(miSitioOsmRepository, null, usuarioRepository,
                exploracionOsmService, new RateLimiterAccionUsuarioService(), centros, null, 10, 60);

        var guardado = servicio.guardar(
                CrearMiSitioOsmDTO.builder().centroId(3L).estado(EstadoMiSitio.FAVORITO).build(), "usuarioA");

        org.junit.jupiter.api.Assertions.assertEquals("CATALOGO", guardado.getTipoReferencia());
        org.junit.jupiter.api.Assertions.assertEquals("Gimnasio Centro", guardado.getNombre());
        org.mockito.Mockito.verifyNoInteractions(exploracionOsmService);
    }

    @Test
    void guardarAvisoSinVerificarNoInventaOsmIdYMantieneMarcaSinVerificar() {
        AvisoSitioRepository avisoRepo = org.mockito.Mockito.mock(AvisoSitioRepository.class);
        MiSitioOsmService servicioConAvisos = new MiSitioOsmService(
                miSitioOsmRepository,
                avisoRepo,
                usuarioRepository,
                exploracionOsmService,
                new RateLimiterAccionUsuarioService(),
                null,
                null,
                10,
                60);

        AvisoSitio aviso = AvisoSitio.builder()
                .id(77L)
                .autor(usuarioB)
                .nombre("Pista Calistenia Barrio")
                .actividad("CALISTENIA")
                .latitud(39.471)
                .longitud(-0.371)
                .direccionAproximada("Plaza Nueva")
                .estado(EstadoAvisoSitio.SIN_VERIFICAR)
                .fechaCreacion(LocalDateTime.now())
                .build();

        when(usuarioRepository.findByUsername("usuarioA")).thenReturn(Optional.of(usuarioA));
        when(avisoRepo.findById(77L)).thenReturn(Optional.of(aviso));
        when(miSitioOsmRepository.existsByUsuarioAndAvisoSitio(usuarioA, aviso)).thenReturn(false);
        when(miSitioOsmRepository.saveAndFlush(any(MiSitioOsm.class))).thenAnswer(inv -> {
            MiSitioOsm s = inv.getArgument(0);
            s.setId(88L);
            return s;
        });

        CrearMiSitioOsmDTO entrada = CrearMiSitioOsmDTO.builder()
                .avisoId(77L)
                .estado(EstadoMiSitio.PENDIENTE)
                .notaPrivada("Pasar a ver")
                .build();

        MiSitioOsmDTO res = servicioConAvisos.guardar(entrada, "usuarioA");

        assertEquals(88L, res.getId());
        assertEquals("AVISO_SIN_VERIFICAR", res.getTipoReferencia());
        assertEquals("Sin verificar", res.getMarca());
        assertFalse(res.isVerificado());
        assertNull(res.getOsmTipo());
        assertNull(res.getOsmId());
        assertEquals(77L, res.getAvisoId());
        assertEquals(EstadoAvisoSitio.SIN_VERIFICAR, res.getEstadoAviso());
        verifyNoInteractions(exploracionOsmService);
    }

    @Test
    void refrescarConservaSnapshotYMarcaReferenciaObsoletaCuandoOsmRetiraOSiNoResponde() {
        when(usuarioRepository.findByUsername("usuarioA")).thenReturn(Optional.of(usuarioA));
        when(usuarioRepository.findByUsername("usuarioB")).thenReturn(Optional.of(usuarioB));
        when(miSitioOsmRepository.findById(10L)).thenReturn(Optional.of(sitioDeA));

        // Propiedad en refrescar
        assertThrows(OperacionNoPermitida.class, () -> miSitioOsmService.refrescar(10L, "usuarioB"));

        // Overpass responde 404 (retirado de OSM) -> conserva snapshot y persiste referenciaObsoleta=true
        when(exploracionOsmService.obtenerSitioOsmPorReferencia(new ReferenciaOsm(TipoElementoOsm.WAY, 12345L)))
                .thenThrow(new RecursoNoEncontradoException("No existe en OSM"));
        when(miSitioOsmRepository.save(any(MiSitioOsm.class))).thenAnswer(inv -> inv.getArgument(0));

        MiSitioOsmDTO obsoleto404 = miSitioOsmService.refrescar(10L, "usuarioA");
        assertTrue(obsoleto404.isReferenciaObsoleta());
        assertEquals("Club Padel Turia", obsoleto404.getNombre());
        assertNotNull(obsoleto404.getMotivoObsolescencia());

        // Permite consultarlo y borrarlo estando obsoleto
        MiSitioOsmDTO leido = miSitioOsmService.obtenerPorId(10L, "usuarioA");
        assertTrue(leido.isReferenciaObsoleta());
        miSitioOsmService.eliminar(10L, "usuarioA");
        verify(miSitioOsmRepository).delete(sitioDeA);

        // Overpass caído (503) -> conserva snapshot y advierte referenciaObsoleta=true
        sitioDeA.setReferenciaObsoleta(false);
        sitioDeA.setMotivoObsolescencia(null);
        org.mockito.Mockito.doThrow(new ServicioExternoNoDisponibleException("Overpass 503"))
                .when(exploracionOsmService)
                .obtenerSitioOsmPorReferencia(new ReferenciaOsm(TipoElementoOsm.WAY, 12345L));

        MiSitioOsmDTO obsoleto503 = miSitioOsmService.refrescar(10L, "usuarioA");
        assertTrue(obsoleto503.isReferenciaObsoleta());
        assertEquals("Club Padel Turia", obsoleto503.getNombre());
        assertTrue(obsoleto503.getMotivoObsolescencia().contains("OpenStreetMap"));
    }
}
