package com.example.digital_fit.service.Explorar;

import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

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
import com.example.digital_fit.model.Enums.TipoElementoOsm;
import com.example.digital_fit.model.Explorar.AvisoSitio;
import com.example.digital_fit.model.Explorar.MiSitioOsm;
import com.example.digital_fit.model.Explorar.ReferenciaOsm;
import com.example.digital_fit.model.Explorar.ReporteAbusoAviso;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Explorar.AvisoSitioRepository;
import com.example.digital_fit.repository.Explorar.MiSitioOsmRepository;
import com.example.digital_fit.repository.Explorar.ReporteAbusoAvisoRepository;
import com.example.digital_fit.util.LogSanitizer;
import com.example.digital_fit.util.PaginacionUtil;

/**
 * Servicio de negocio para gestionar avisos de sitios ausentes en OpenStreetMap
 * («Sin verificar»), control de abuso, detección de duplicados, reportes y moderación.
 */
@Service
public class AvisoSitioService {

    private static final String AVISO_DE_SITIO_NO_ENCONTRADO = "Aviso de sitio no encontrado";
    private static final String FECHA_CREACION = "fechaCreacion";

    private static final Logger log = LoggerFactory.getLogger(AvisoSitioService.class);

    public static final String TIPO_ORIGEN_AVISO = "AVISO_SIN_VERIFICAR";
    public static final String MARCA_SIN_VERIFICAR = "Sin verificar";
    public static final String ACCION_CREAR_AVISO = "AVISOS_CREAR";
    public static final String ACCION_REPORTAR_AVISO = "AVISOS_REPORTAR";

    public static final double RADIO_DUPLICADO_KM = 0.10;
    public static final double RADIO_DEFECTO_KM = 5.0;
    public static final double RADIO_MAX_KM = 20.0;

    public static final Set<EstadoAvisoSitio> ESTADOS_ABIERTOS = Set.of(
            EstadoAvisoSitio.SIN_VERIFICAR,
            EstadoAvisoSitio.EN_REVISION);

    public static final Set<String> CAMPOS_ORDEN_PUBLICOS = Set.of(
            FECHA_CREACION,
            "nombre",
            "actividad",
            "estado",
            "id");

    public static final Set<String> CAMPOS_ORDEN_ADMIN = Set.of(
            FECHA_CREACION,
            "fechaModeracion",
            "fechaResolucion",
            "estado",
            "nombre",
            "actividad",
            "id");

    private static final Sort ORDEN_POR_DEFECTO = Sort.by(Sort.Direction.DESC, FECHA_CREACION);

    private final AvisoSitioRepository avisoSitioRepository;
    private final ReporteAbusoAvisoRepository reporteAbusoAvisoRepository;
    private final MiSitioOsmRepository miSitioOsmRepository;
    private final UsuarioRepository usuarioRepository;
    private final ExploracionOsmService exploracionOsmService;
    private final RateLimiterAccionUsuarioService rateLimiterService;
    private final TransactionTemplate transactionTemplate;

    private final int maxPeticionesCrearPorVentana;
    private final int ventanaSegundosCrear;
    private final int maxAvisosAbiertosPorUsuario;
    private final int maxPeticionesReportarPorVentana;
    private final int ventanaSegundosReportar;

    @Autowired
    public AvisoSitioService(
            AvisoSitioRepository avisoSitioRepository,
            ReporteAbusoAvisoRepository reporteAbusoAvisoRepository,
            MiSitioOsmRepository miSitioOsmRepository,
            UsuarioRepository usuarioRepository,
            ExploracionOsmService exploracionOsmService,
            RateLimiterAccionUsuarioService rateLimiterService,
            TransactionTemplate transactionTemplate,
            @Value("${app.rate-limit.avisos.max-peticiones:5}") int maxPeticionesCrearPorVentana,
            @Value("${app.rate-limit.avisos.ventana-segundos:600}") int ventanaSegundosCrear,
            @Value("${app.avisos.max-abiertos-por-usuario:5}") int maxAvisosAbiertosPorUsuario,
            @Value("${app.rate-limit.reportes-aviso.max-peticiones:10}") int maxPeticionesReportarPorVentana,
            @Value("${app.rate-limit.reportes-aviso.ventana-segundos:600}") int ventanaSegundosReportar) {
        this.avisoSitioRepository = avisoSitioRepository;
        this.reporteAbusoAvisoRepository = reporteAbusoAvisoRepository;
        this.miSitioOsmRepository = miSitioOsmRepository;
        this.usuarioRepository = usuarioRepository;
        this.exploracionOsmService = exploracionOsmService;
        this.rateLimiterService = rateLimiterService != null ? rateLimiterService : new RateLimiterAccionUsuarioService();
        this.transactionTemplate = transactionTemplate;
        this.maxPeticionesCrearPorVentana = maxPeticionesCrearPorVentana;
        this.ventanaSegundosCrear = ventanaSegundosCrear;
        this.maxAvisosAbiertosPorUsuario = maxAvisosAbiertosPorUsuario;
        this.maxPeticionesReportarPorVentana = maxPeticionesReportarPorVentana;
        this.ventanaSegundosReportar = ventanaSegundosReportar;
    }

    /**
     * Crea un aviso de sitio ausente en OSM con los campos mínimos, aplicando límites
     * de frecuencia, máximo de avisos abiertos y detección de duplicados cercanos.
     */
    @Transactional
    public MiAvisoSitioDTO crear(CrearAvisoSitioDTO dto, String username) {
        Usuario autor = obtenerUsuarioAutenticado(username);
        String actividad = validarYNormalizarActividad(dto.getActividad(), false);
        validarCoordenadas(dto.getLatitud(), dto.getLongitud());

        rateLimiterService.verificarYRegistrar(
                ACCION_CREAR_AVISO,
                username,
                maxPeticionesCrearPorVentana,
                ventanaSegundosCrear,
                "Has enviado demasiados avisos en poco tiempo. Espera antes de crear otro.");

        long avisosAbiertos = avisoSitioRepository.countByAutorAndEstadoIn(autor, ESTADOS_ABIERTOS);
        if (avisosAbiertos >= maxAvisosAbiertosPorUsuario) {
            throw new DemasiadasPeticionesException(
                    "Has alcanzado el máximo de " + maxAvisosAbiertosPorUsuario
                            + " avisos abiertos pendientes de moderación.",
                    0L);
        }

        String nombreNormalizado = dto.getNombre().trim();
        verificarDuplicadoCercano(nombreNormalizado, actividad, dto.getLatitud(), dto.getLongitud());

        AvisoSitio nuevo = AvisoSitio.builder()
                .autor(autor)
                .nombre(nombreNormalizado)
                .actividad(actividad)
                .latitud(dto.getLatitud())
                .longitud(dto.getLongitud())
                .direccionAproximada(normalizarOpcional(dto.getDireccionAproximada()))
                .notaAutor(normalizarOpcional(dto.getNotaAutor()))
                .estado(EstadoAvisoSitio.SIN_VERIFICAR)
                .fechaCreacion(LocalDateTime.now())
                .build();

        AvisoSitio guardado = avisoSitioRepository.saveAndFlush(nuevo);
        log.info("Aviso sin verificar {} creado por usuario {} para actividad {}",
                guardado.getId(), LogSanitizer.sanitize(username), actividad);

        return entityToMiAvisoDto(guardado);
    }

    /**
     * Lista avisos públicos abiertos («Sin verificar»), separados de los objetos OSM
     * y sin exponer identidad ni nota privada del autor.
     */
    public PaginaResponse<AvisoSitioPublicoDTO> listarPublicos(
            Double lat,
            Double lon,
            Double radioKm,
            String actividadFiltro,
            Pageable pageable) {

        if ((lat == null) != (lon == null)) {
            throw new ErrorArgumentoException("Debes indicar latitud y longitud conjuntamente para filtrar por zona");
        }

        String actividad = validarYNormalizarActividad(actividadFiltro, true);
        Pageable paginacion = PaginacionUtil.normalizar(pageable, ORDEN_POR_DEFECTO, CAMPOS_ORDEN_PUBLICOS);

        if (lat != null && lon != null) {
            validarCoordenadas(lat, lon);
            double radio = validarYResolverRadio(radioKm);

            List<AvisoSitio> candidatos = (actividad != null)
                    ? avisoSitioRepository.findByEstadoInAndActividadIgnoreCase(ESTADOS_ABIERTOS, actividad)
                    : avisoSitioRepository.findByEstadoIn(ESTADOS_ABIERTOS);

            List<AvisoSitioPublicoDTO> cercanos = candidatos.stream()
                    .map(aviso -> {
                        double distExacta = calcularDistanciaExactaKm(lat, lon, aviso.getLatitud(), aviso.getLongitud());
                        if (distExacta > radio) {
                            return null;
                        }
                        double distRedondeada = Math.round(distExacta * 10.0) / 10.0;
                        return entityToPublicoDto(aviso, distRedondeada);
                    })
                    .filter(dto -> dto != null)
                    .sorted(Comparator.comparing(
                            AvisoSitioPublicoDTO::getDistanciaKm,
                            Comparator.nullsLast(Double::compareTo)))
                    .toList();

            return paginarListaEnMemoria(cercanos, paginacion);
        }

        Page<AvisoSitio> pagina = (actividad != null)
                ? avisoSitioRepository.findByEstadoInAndActividadIgnoreCase(ESTADOS_ABIERTOS, actividad, paginacion)
                : avisoSitioRepository.findByEstadoIn(ESTADOS_ABIERTOS, paginacion);

        return PaginaResponse.de(pagina, aviso -> entityToPublicoDto(aviso, null));
    }

    /**
     * Devuelve el detalle público de un aviso si no ha sido rechazado.
     */
    public AvisoSitioPublicoDTO obtenerPublicoPorId(Long id) {
        AvisoSitio aviso = avisoSitioRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(AVISO_DE_SITIO_NO_ENCONTRADO));

        if (aviso.getEstado() == EstadoAvisoSitio.RECHAZADO) {
            throw new RecursoNoEncontradoException(AVISO_DE_SITIO_NO_ENCONTRADO);
        }
        return entityToPublicoDto(aviso, null);
    }

    /**
     * Lista los avisos enviados por el propio usuario autenticado (todos los estados).
     */
    public PaginaResponse<MiAvisoSitioDTO> listarMios(String username, Pageable pageable) {
        Usuario usuario = obtenerUsuarioAutenticado(username);
        Pageable paginacion = PaginacionUtil.normalizar(pageable, ORDEN_POR_DEFECTO, CAMPOS_ORDEN_PUBLICOS);
        Page<AvisoSitio> pagina = avisoSitioRepository.findByAutor(usuario, paginacion);
        return PaginaResponse.de(pagina, this::entityToMiAvisoDto);
    }

    /**
     * Permite al autor retirar un aviso mientras siga en estado SIN_VERIFICAR.
     * Si otros usuarios lo tenían guardado en «Mis sitios», conserva su entrada marcada como obsoleta.
     */
    @Transactional
    public void retirarMio(Long id, String username) {
        Usuario usuario = obtenerUsuarioAutenticado(username);
        AvisoSitio aviso = avisoSitioRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(AVISO_DE_SITIO_NO_ENCONTRADO));

        if (!aviso.getAutor().getId().equals(usuario.getId())) {
            log.warn("Usuario {} intentó retirar sin permiso el aviso {}", LogSanitizer.sanitize(username), id);
            throw new OperacionNoPermitida("No tienes permiso para retirar este aviso");
        }

        if (aviso.getEstado() != EstadoAvisoSitio.SIN_VERIFICAR) {
            throw new ErrorArgumentoException("Solo puedes retirar un aviso mientras siga en estado SIN_VERIFICAR");
        }

        List<MiSitioOsm> guardados = miSitioOsmRepository.findByAvisoSitio(aviso);
        for (MiSitioOsm guardado : guardados) {
            if (guardado.getUsuario().getId().equals(usuario.getId())) {
                miSitioOsmRepository.delete(guardado);
            } else {
                guardado.setAvisoSitio(null);
                guardado.setReferenciaObsoleta(true);
                guardado.setMotivoObsolescencia("El aviso fue retirado por su autor");
                miSitioOsmRepository.save(guardado);
            }
        }

        avisoSitioRepository.delete(aviso);
        log.info("Aviso {} retirado por su autor {}", id, LogSanitizer.sanitize(username));
    }

    /**
     * Permite a un usuario autenticado reportar un aviso público abierto por abuso o datos falsos.
     */
    @Transactional
    public void reportarAbuso(Long id, ReportarAbusoAvisoDTO dto, String username) {
        Usuario usuario = obtenerUsuarioAutenticado(username);

        rateLimiterService.verificarYRegistrar(
                ACCION_REPORTAR_AVISO,
                username,
                maxPeticionesReportarPorVentana,
                ventanaSegundosReportar,
                "Has enviado demasiados reportes en poco tiempo. Espera antes de volver a reportar.");

        AvisoSitio aviso = avisoSitioRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(AVISO_DE_SITIO_NO_ENCONTRADO));

        if (!ESTADOS_ABIERTOS.contains(aviso.getEstado())) {
            throw new ErrorArgumentoException("Solo pueden reportarse avisos abiertos en revisión o sin verificar");
        }

        if (reporteAbusoAvisoRepository.existsByAvisoAndUsuario(aviso, usuario)) {
            throw new RecursoDuplicadoException("Ya habías reportado este aviso anteriormente");
        }

        ReporteAbusoAviso reporte = ReporteAbusoAviso.builder()
                .aviso(aviso)
                .usuario(usuario)
                .motivo(dto.getMotivo().trim())
                .fechaCreacion(LocalDateTime.now())
                .build();

        try {
            reporteAbusoAvisoRepository.saveAndFlush(reporte);
        } catch (DataIntegrityViolationException ex) {
            throw new RecursoDuplicadoException("Ya habías reportado este aviso anteriormente");
        }

        log.info("Reporte de abuso registrado sobre aviso {} por usuario {}", id, LogSanitizer.sanitize(username));
    }

    /**
     * Listado de moderación exclusivo para ADMIN.
     */
    public PaginaResponse<AvisoSitioAdminDTO> listarAdmin(
            EstadoAvisoSitio estado,
            boolean soloReportados,
            Pageable pageable) {

        Pageable paginacion = PaginacionUtil.normalizar(pageable, ORDEN_POR_DEFECTO, CAMPOS_ORDEN_ADMIN);
        Page<AvisoSitio> pagina;

        if (soloReportados) {
            pagina = (estado != null)
                    ? avisoSitioRepository.findReportadosPorEstado(estado, paginacion)
                    : avisoSitioRepository.findReportados(paginacion);
        } else {
            pagina = (estado != null)
                    ? avisoSitioRepository.findByEstado(estado, paginacion)
                    : avisoSitioRepository.findAll(paginacion);
        }

        return PaginaResponse.de(pagina, this::entityToAdminDto);
    }

    /**
     * Detalle completo para moderación ADMIN (incluye avisos rechazados y duplicados).
     */
    public AvisoSitioAdminDTO obtenerAdminPorId(Long id) {
        AvisoSitio aviso = avisoSitioRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(AVISO_DE_SITIO_NO_ENCONTRADO));
        return entityToAdminDto(aviso);
    }

    /**
     * Modera un aviso sin mantener transacción abierta durante llamadas externas a Overpass.
     */
    public AvisoSitioAdminDTO moderar(Long id, ModerarAvisoSitioDTO dto, String adminUsername) {
        validarEntradaModeracion(id, dto);

        LugarExploracionDTO snapshotOsm = null;
        if (dto.getOsmTipo() != null && dto.getOsmId() != null
                && (dto.getAccion() == AccionModeracionAviso.APROBAR
                        || dto.getAccion() == AccionModeracionAviso.MARCAR_DUPLICADO)) {
            snapshotOsm = exploracionOsmService.obtenerSitioOsmPorReferencia(
                    new ReferenciaOsm(dto.getOsmTipo(), dto.getOsmId()));
        }

        final LugarExploracionDTO snapshotFinal = snapshotOsm;
        if (transactionTemplate != null) {
            return transactionTemplate.execute(status -> aplicarModeracionEnBd(id, dto, adminUsername, snapshotFinal));
        }
        return aplicarModeracionEnBd(id, dto, adminUsername, snapshotFinal);
    }

    protected AvisoSitioAdminDTO aplicarModeracionEnBd(
            Long id,
            ModerarAvisoSitioDTO dto,
            String adminUsername,
            LugarExploracionDTO snapshotOsm) {

        Usuario admin = obtenerUsuarioAutenticado(adminUsername);
        AvisoSitio aviso = avisoSitioRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(AVISO_DE_SITIO_NO_ENCONTRADO));

        if (!ESTADOS_ABIERTOS.contains(aviso.getEstado())) {
            throw new ErrorArgumentoException("El aviso ya fue moderado en estado " + aviso.getEstado());
        }

        LocalDateTime ahora = LocalDateTime.now();
        String notaOsmUrl = normalizarOpcional(dto.getNotaOsmUrl());
        String comentario = normalizarOpcional(dto.getComentarioModeracion());

        switch (dto.getAccion()) {
            case EN_REVISION -> {
                aviso.setEstado(EstadoAvisoSitio.EN_REVISION);
                if (notaOsmUrl != null) {
                    aviso.setNotaOsmUrl(notaOsmUrl);
                }
            }
            case APROBAR -> {
                aviso.setEstado(EstadoAvisoSitio.RESUELTO);
                aviso.setOsmResueltoTipo(dto.getOsmTipo());
                aviso.setOsmResueltoId(dto.getOsmId());
                if (notaOsmUrl != null) {
                    aviso.setNotaOsmUrl(notaOsmUrl);
                }
                aviso.setFechaResolucion(ahora);
                enlazarGuardadosConOsm(aviso, dto.getOsmTipo(), dto.getOsmId(), snapshotOsm, ahora);
            }
            case RECHAZAR -> {
                aviso.setEstado(EstadoAvisoSitio.RECHAZADO);
                aviso.setFechaResolucion(ahora);
                marcarGuardadosComoObsoletos(aviso, "El aviso fue rechazado por moderación");
            }
            case MARCAR_DUPLICADO -> {
                aviso.setEstado(EstadoAvisoSitio.DUPLICADO);
                aviso.setFechaResolucion(ahora);
                if (dto.getAvisoDuplicadoDeId() != null) {
                    AvisoSitio canonico = obtenerAvisoCanonicoParaDuplicado(id, dto.getAvisoDuplicadoDeId());
                    aviso.setAvisoDuplicadoDe(canonico);
                    fusionarGuardadosConAvisoCanonico(aviso, canonico);
                } else {
                    aviso.setOsmResueltoTipo(dto.getOsmTipo());
                    aviso.setOsmResueltoId(dto.getOsmId());
                    enlazarGuardadosConOsm(aviso, dto.getOsmTipo(), dto.getOsmId(), snapshotOsm, ahora);
                }
            }
        }

        aviso.setModeradoPor(admin);
        aviso.setComentarioModeracion(comentario);
        aviso.setFechaModeracion(ahora);

        AvisoSitio actualizado = avisoSitioRepository.saveAndFlush(aviso);
        log.info("Aviso {} moderado con acción {} por {}",
                id, dto.getAccion(), LogSanitizer.sanitize(adminUsername));

        return entityToAdminDto(actualizado);
    }

    private void validarEntradaModeracion(Long id, ModerarAvisoSitioDTO dto) {
        if (dto == null || dto.getAccion() == null) {
            throw new ErrorArgumentoException("La acción de moderación es obligatoria");
        }

        String notaUrl = normalizarOpcional(dto.getNotaOsmUrl());
        if (notaUrl != null && !notaUrl.startsWith("https://") && !notaUrl.startsWith("http://")) {
            throw new ErrorArgumentoException("La URL de la nota OSM debe comenzar por http:// o https://");
        }

        boolean tieneOsmCompleto = dto.getOsmTipo() != null && dto.getOsmId() != null;
        boolean tieneOsmParcial = (dto.getOsmTipo() != null) != (dto.getOsmId() != null);
        if (tieneOsmParcial) {
            throw new ErrorArgumentoException("Debes indicar osmTipo y osmId conjuntamente");
        }

        switch (dto.getAccion()) {
            case EN_REVISION -> {
                if (tieneOsmCompleto || dto.getAvisoDuplicadoDeId() != null) {
                    throw new ErrorArgumentoException("EN_REVISION no puede resolver contra un objeto OSM ni marcar duplicado");
                }
            }
            case APROBAR -> {
                if (!tieneOsmCompleto || dto.getAvisoDuplicadoDeId() != null) {
                    throw new ErrorArgumentoException("Para aprobar/resolver un aviso debes indicar la referencia OSM verificada (osmTipo y osmId)");
                }
            }
            case RECHAZAR -> {
                if (normalizarOpcional(dto.getComentarioModeracion()) == null) {
                    throw new ErrorArgumentoException("Debes indicar un motivo en comentarioModeracion al rechazar un aviso");
                }
                if (tieneOsmCompleto || dto.getAvisoDuplicadoDeId() != null) {
                    throw new ErrorArgumentoException("Un aviso rechazado no puede vincularse a un sitio OSM ni a un duplicado");
                }
            }
            case MARCAR_DUPLICADO -> {
                boolean tieneAviso = dto.getAvisoDuplicadoDeId() != null;
                if (tieneAviso == tieneOsmCompleto) {
                    throw new ErrorArgumentoException(
                            "Al marcar duplicado debes indicar avisoDuplicadoDeId o bien (osmTipo y osmId), pero no ambos");
                }
                if (tieneAviso && id.equals(dto.getAvisoDuplicadoDeId())) {
                    throw new ErrorArgumentoException("Un aviso no puede marcarse como duplicado de sí mismo");
                }
            }
        }
    }

    private AvisoSitio obtenerAvisoCanonicoParaDuplicado(Long idActual, Long idCanonico) {
        if (idActual.equals(idCanonico)) {
            throw new ErrorArgumentoException("Un aviso no puede marcarse como duplicado de sí mismo");
        }
        AvisoSitio canonico = avisoSitioRepository.findById(idCanonico)
                .orElseThrow(() -> new RecursoNoEncontradoException("El aviso canónico indicado no existe"));

        if (canonico.getEstado() == EstadoAvisoSitio.RECHAZADO || canonico.getEstado() == EstadoAvisoSitio.DUPLICADO) {
            throw new ErrorArgumentoException("El aviso canónico destino no puede estar en estado " + canonico.getEstado());
        }
        return canonico;
    }

    /**
     * Al resolverse un aviso contra OSM (APROBAR o MARCAR_DUPLICADO contra OSM),
     * migra los guardados del aviso hacia (osmTipo, osmId) conservando estado y nota privada.
     * Si el usuario ya tenía guardado tanto el aviso como el objeto OSM, conserva ambos sin pérdida.
     */
    private void enlazarGuardadosConOsm(
            AvisoSitio aviso,
            TipoElementoOsm osmTipo,
            Long osmId,
            LugarExploracionDTO snapshotOsm,
            LocalDateTime ahora) {

        List<MiSitioOsm> guardados = miSitioOsmRepository.findByAvisoSitio(aviso);
        for (MiSitioOsm guardado : guardados) {
            boolean yaTieneOsm = miSitioOsmRepository.existsByUsuarioAndOsmTipoAndOsmId(
                    guardado.getUsuario(), osmTipo, osmId);

            if (!yaTieneOsm) {
                guardado.setOsmTipo(osmTipo);
                guardado.setOsmId(osmId);
                guardado.setAvisoSitio(null);
                guardado.setReferenciaObsoleta(false);
                guardado.setMotivoObsolescencia(null);
                if (snapshotOsm != null) {
                    aplicarSnapshotOsm(guardado, snapshotOsm, ahora);
                }
                miSitioOsmRepository.save(guardado);
            }
            // Si ya tenía guardado tanto el aviso como el sitio OSM, conservamos ambos registros
            // con su estado y nota privada sin sobrescribir ni violar uk_mis_sitios_usuario_osm.
        }
    }

    private void fusionarGuardadosConAvisoCanonico(AvisoSitio duplicado, AvisoSitio canonico) {
        List<MiSitioOsm> guardados = miSitioOsmRepository.findByAvisoSitio(duplicado);
        for (MiSitioOsm guardado : guardados) {
            if (canonico.getEstado() == EstadoAvisoSitio.RESUELTO
                    && canonico.getOsmResueltoTipo() != null
                    && canonico.getOsmResueltoId() != null) {
                boolean yaTieneOsm = miSitioOsmRepository.existsByUsuarioAndOsmTipoAndOsmId(
                        guardado.getUsuario(),
                        canonico.getOsmResueltoTipo(),
                        canonico.getOsmResueltoId());
                if (!yaTieneOsm) {
                    guardado.setOsmTipo(canonico.getOsmResueltoTipo());
                    guardado.setOsmId(canonico.getOsmResueltoId());
                    guardado.setAvisoSitio(null);
                    guardado.setReferenciaObsoleta(false);
                    guardado.setMotivoObsolescencia(null);
                    miSitioOsmRepository.save(guardado);
                }
                continue;
            }

            boolean yaTieneCanonico = miSitioOsmRepository.existsByUsuarioAndAvisoSitio(
                    guardado.getUsuario(), canonico);
            if (!yaTieneCanonico) {
                guardado.setAvisoSitio(canonico);
                guardado.setNombreSnapshot(truncar(canonico.getNombre(), 255));
                guardado.setLatitudSnapshot(canonico.getLatitud());
                guardado.setLongitudSnapshot(canonico.getLongitud());
                guardado.setDireccionSnapshot(truncar(canonico.getDireccionAproximada(), 255));
                guardado.setActividadesSnapshot(canonico.getActividad());
                miSitioOsmRepository.save(guardado);
            }
        }
    }

    private void marcarGuardadosComoObsoletos(AvisoSitio aviso, String motivo) {
        List<MiSitioOsm> guardados = miSitioOsmRepository.findByAvisoSitio(aviso);
        for (MiSitioOsm guardado : guardados) {
            guardado.setReferenciaObsoleta(true);
            guardado.setMotivoObsolescencia(motivo);
            miSitioOsmRepository.save(guardado);
        }
    }

    private void aplicarSnapshotOsm(MiSitioOsm sitio, LugarExploracionDTO snapshot, LocalDateTime ahora) {
        sitio.setNombreSnapshot(truncar(snapshot.getNombre(), 255));
        sitio.setLatitudSnapshot(snapshot.getLatitud());
        sitio.setLongitudSnapshot(snapshot.getLongitud());
        sitio.setDireccionSnapshot(truncar(snapshot.getDireccion(), 255));
        if (snapshot.getActividades() != null && !snapshot.getActividades().isEmpty()) {
            sitio.setActividadesSnapshot(truncar(String.join(",", snapshot.getActividades()), 500));
        }
        sitio.setAccesoSnapshot(truncar(snapshot.getAcceso(), 64));
        sitio.setFechaActualizacionOsm(ahora);
    }

    private void verificarDuplicadoCercano(String nombre, String actividad, double latitud, double longitud) {
        String nombreNormalizado = normalizarTextoComparacion(nombre);
        List<AvisoSitio> abiertos = avisoSitioRepository.findByEstadoIn(ESTADOS_ABIERTOS);
        for (AvisoSitio existente : abiertos) {
            double distKm = calcularDistanciaExactaKm(
                    latitud, longitud, existente.getLatitud(), existente.getLongitud());
            if (distKm <= RADIO_DUPLICADO_KM) {
                boolean mismaActividad = actividad.equalsIgnoreCase(existente.getActividad());
                boolean mismoNombre = nombreNormalizado.equals(normalizarTextoComparacion(existente.getNombre()));
                if (mismaActividad || mismoNombre) {
                    throw new RecursoDuplicadoException(
                            "Ya existe un aviso abierto muy cercano (#" + existente.getId()
                                    + ") para este sitio o actividad");
                }
            }
        }
    }

    private String validarYNormalizarActividad(String actividadRaw, boolean permitirTodosONull) {
        if (actividadRaw == null || actividadRaw.isBlank()) {
            if (permitirTodosONull) {
                return null;
            }
            throw new ErrorArgumentoException("La actividad es obligatoria");
        }
        String normalizada = actividadRaw.trim().toUpperCase(Locale.ROOT);
        if ("TODOS".equals(normalizada)) {
            if (permitirTodosONull) {
                return null;
            }
            throw new ErrorArgumentoException("Debes indicar una actividad deportiva concreta");
        }
        if (!ExploracionOsmService.ACTIVIDADES_VALIDAS.contains(normalizada)) {
            throw new ErrorArgumentoException("Actividad no admitida: " + actividadRaw);
        }
        return normalizada;
    }

    private void validarCoordenadas(Double latitud, Double longitud) {
        if (latitud == null || !Double.isFinite(latitud) || latitud < -90.0 || latitud > 90.0) {
            throw new ErrorArgumentoException("La latitud debe estar entre -90 y 90 grados");
        }
        if (longitud == null || !Double.isFinite(longitud) || longitud < -180.0 || longitud > 180.0) {
            throw new ErrorArgumentoException("La longitud debe estar entre -180 y 180 grados");
        }
    }

    private double validarYResolverRadio(Double radioKm) {
        if (radioKm == null) {
            return RADIO_DEFECTO_KM;
        }
        if (!Double.isFinite(radioKm) || radioKm <= 0.0 || radioKm > RADIO_MAX_KM) {
            throw new ErrorArgumentoException("El radio de búsqueda debe ser mayor que 0 y como máximo " + RADIO_MAX_KM + " km");
        }
        return radioKm;
    }

    private PaginaResponse<AvisoSitioPublicoDTO> paginarListaEnMemoria(
            List<AvisoSitioPublicoDTO> lista,
            Pageable pageable) {
        int total = lista.size();
        int start = (int) Math.min((long) pageable.getPageNumber() * pageable.getPageSize(), total);
        int end = Math.min(start + pageable.getPageSize(), total);
        Page<AvisoSitioPublicoDTO> page = new PageImpl<>(lista.subList(start, end), pageable, total);
        return PaginaResponse.de(page);
    }

    private Usuario obtenerUsuarioAutenticado(String username) {
        return usuarioRepository.findByUsername(username)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));
    }

    private AvisoSitioPublicoDTO entityToPublicoDto(AvisoSitio aviso, Double distanciaKm) {
        boolean resuelto = aviso.getEstado() == EstadoAvisoSitio.RESUELTO;
        return AvisoSitioPublicoDTO.builder()
                .id(aviso.getId())
                .tipoOrigen(TIPO_ORIGEN_AVISO)
                .marca(resolverMarcaPublica(aviso.getEstado()))
                .verificado(resuelto)
                .estado(aviso.getEstado())
                .nombre(aviso.getNombre())
                .actividad(aviso.getActividad())
                .latitud(aviso.getLatitud())
                .longitud(aviso.getLongitud())
                .direccionAproximada(aviso.getDireccionAproximada())
                .notaOsmUrl(aviso.getNotaOsmUrl())
                .osmResueltoTipo(aviso.getOsmResueltoTipo())
                .osmResueltoId(aviso.getOsmResueltoId())
                .avisoDuplicadoDeId(aviso.getAvisoDuplicadoDe() != null ? aviso.getAvisoDuplicadoDe().getId() : null)
                .distanciaKm(distanciaKm)
                .fechaCreacion(aviso.getFechaCreacion())
                .fechaResolucion(aviso.getFechaResolucion())
                .build();
    }

    private MiAvisoSitioDTO entityToMiAvisoDto(AvisoSitio aviso) {
        boolean resuelto = aviso.getEstado() == EstadoAvisoSitio.RESUELTO;
        return MiAvisoSitioDTO.builder()
                .id(aviso.getId())
                .tipoOrigen(TIPO_ORIGEN_AVISO)
                .marca(resolverMarcaPublica(aviso.getEstado()))
                .verificado(resuelto)
                .estado(aviso.getEstado())
                .nombre(aviso.getNombre())
                .actividad(aviso.getActividad())
                .latitud(aviso.getLatitud())
                .longitud(aviso.getLongitud())
                .direccionAproximada(aviso.getDireccionAproximada())
                .notaAutor(aviso.getNotaAutor())
                .notaOsmUrl(aviso.getNotaOsmUrl())
                .osmResueltoTipo(aviso.getOsmResueltoTipo())
                .osmResueltoId(aviso.getOsmResueltoId())
                .avisoDuplicadoDeId(aviso.getAvisoDuplicadoDe() != null ? aviso.getAvisoDuplicadoDe().getId() : null)
                .comentarioModeracion(aviso.getComentarioModeracion())
                .fechaModeracion(aviso.getFechaModeracion())
                .fechaResolucion(aviso.getFechaResolucion())
                .fechaCreacion(aviso.getFechaCreacion())
                .build();
    }

    private AvisoSitioAdminDTO entityToAdminDto(AvisoSitio aviso) {
        boolean resuelto = aviso.getEstado() == EstadoAvisoSitio.RESUELTO;
        long totalReportes = reporteAbusoAvisoRepository.countByAviso(aviso);
        return AvisoSitioAdminDTO.builder()
                .id(aviso.getId())
                .tipoOrigen(TIPO_ORIGEN_AVISO)
                .marca(resolverMarcaPublica(aviso.getEstado()))
                .verificado(resuelto)
                .estado(aviso.getEstado())
                .autorUsername(aviso.getAutor() != null ? aviso.getAutor().getUsername() : null)
                .nombre(aviso.getNombre())
                .actividad(aviso.getActividad())
                .latitud(aviso.getLatitud())
                .longitud(aviso.getLongitud())
                .direccionAproximada(aviso.getDireccionAproximada())
                .notaAutor(aviso.getNotaAutor())
                .notaOsmUrl(aviso.getNotaOsmUrl())
                .osmResueltoTipo(aviso.getOsmResueltoTipo())
                .osmResueltoId(aviso.getOsmResueltoId())
                .avisoDuplicadoDeId(aviso.getAvisoDuplicadoDe() != null ? aviso.getAvisoDuplicadoDe().getId() : null)
                .moderadoPorUsername(aviso.getModeradoPor() != null ? aviso.getModeradoPor().getUsername() : null)
                .comentarioModeracion(aviso.getComentarioModeracion())
                .totalReportesAbuso(totalReportes)
                .fechaModeracion(aviso.getFechaModeracion())
                .fechaResolucion(aviso.getFechaResolucion())
                .fechaCreacion(aviso.getFechaCreacion())
                .build();
    }

    private String resolverMarcaPublica(EstadoAvisoSitio estado) {
        if (estado == null) {
            return MARCA_SIN_VERIFICAR;
        }
        return switch (estado) {
            case SIN_VERIFICAR, EN_REVISION -> MARCA_SIN_VERIFICAR;
            case RESUELTO -> "Resuelto en OSM";
            case DUPLICADO -> "Duplicado";
            case RECHAZADO -> "Rechazado";
        };
    }

    private String normalizarOpcional(String valor) {
        if (valor == null) {
            return null;
        }
        String recortado = valor.trim();
        return recortado.isEmpty() ? null : recortado;
    }

    private String normalizarTextoComparacion(String texto) {
        if (texto == null) {
            return "";
        }
        String sinAcentos = Normalizer.normalize(texto, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "");
        return Arrays.stream(sinAcentos.trim().toLowerCase(Locale.ROOT).split("\\s+"))
                .filter(s -> !s.isEmpty())
                .reduce((a, b) -> a + " " + b)
                .orElse("");
    }

    private double calcularDistanciaExactaKm(double lat1, double lon1, double lat2, double lon2) {
        final double R = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    private String truncar(String valor, int maximo) {
        if (valor == null) {
            return null;
        }
        return valor.length() > maximo ? valor.substring(0, maximo) : valor;
    }
}
