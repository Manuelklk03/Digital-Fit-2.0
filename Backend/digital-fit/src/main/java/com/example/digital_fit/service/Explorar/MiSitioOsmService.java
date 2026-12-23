package com.example.digital_fit.service.Explorar;

import com.example.digital_fit.model.CentroPrivado.CentroPrivadoBase;
import com.example.digital_fit.model.LugarPublico.LugarPublicoBase;
import com.example.digital_fit.repository.CentroPrivado.CentroPrivadoBaseRepository;
import com.example.digital_fit.repository.LugarPublico.LugarPublicoBaseRepository;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.digital_fit.config.security.RateLimiterAccionUsuarioService;
import com.example.digital_fit.dto.Explorar.ActualizarMiSitioOsmDTO;
import com.example.digital_fit.dto.Explorar.CrearMiSitioOsmDTO;
import com.example.digital_fit.dto.Explorar.LugarExploracionDTO;
import com.example.digital_fit.dto.Explorar.MiSitioOsmDTO;
import com.example.digital_fit.dto.comun.PaginaResponse;
import com.example.digital_fit.exception.ErrorArgumentoException;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoDuplicadoException;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.exception.ServicioExternoNoDisponibleException;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.EstadoAvisoSitio;
import com.example.digital_fit.model.Enums.EstadoMiSitio;
import com.example.digital_fit.model.Explorar.AvisoSitio;
import com.example.digital_fit.model.Explorar.MiSitioOsm;
import com.example.digital_fit.model.Explorar.ReferenciaOsm;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Explorar.AvisoSitioRepository;
import com.example.digital_fit.repository.Explorar.MiSitioOsmRepository;
import com.example.digital_fit.util.LogSanitizer;
import com.example.digital_fit.util.PaginacionUtil;

/**
 * Servicio de negocio para gestionar los sitios OpenStreetMap y avisos sin verificar guardados en «Mis sitios».
 * Obtiene siempre el usuario de la sesión autenticada, aplica límite de frecuencia por usuario
 * antes de consultar Overpass y conserva la última instantánea conocida ante referencias obsoletas.
 */
@Service
public class MiSitioOsmService {

    private static final Logger log = LoggerFactory.getLogger(MiSitioOsmService.class);

    public static final String ACCION_RATE_LIMIT_OVERPASS = "MIS_SITIOS_ESCRITURA";

    public static final Set<String> CAMPOS_ORDEN_PERMITIDOS = Set.of(
            "fechaCreacion",
            "fechaActualizacionOsm",
            "nombreSnapshot",
            "estado",
            "id");

    private static final Sort ORDEN_POR_DEFECTO = Sort.by(Sort.Direction.DESC, "fechaCreacion");

    private static final int MAX_NOMBRE = 255;
    private static final int MAX_DIRECCION = 255;
    private static final int MAX_ACTIVIDADES = 500;
    private static final int MAX_ACCESO = 64;

    private final MiSitioOsmRepository miSitioOsmRepository;
    private final AvisoSitioRepository avisoSitioRepository;
    private final UsuarioRepository usuarioRepository;
    private final ExploracionOsmService exploracionOsmService;
    private final CentroPrivadoBaseRepository centroRepository;
    private final LugarPublicoBaseRepository lugarRepository;
    private final RateLimiterAccionUsuarioService rateLimiterService;
    private final int maxPeticionesPorVentana;
    private final int ventanaSegundos;

    @Autowired
    public MiSitioOsmService(
            MiSitioOsmRepository miSitioOsmRepository,
            AvisoSitioRepository avisoSitioRepository,
            UsuarioRepository usuarioRepository,
            ExploracionOsmService exploracionOsmService,
            RateLimiterAccionUsuarioService rateLimiterService,
            CentroPrivadoBaseRepository centroRepository,
            LugarPublicoBaseRepository lugarRepository,
            @Value("${app.rate-limit.mis-sitios.max-peticiones:10}") int maxPeticionesPorVentana,
            @Value("${app.rate-limit.mis-sitios.ventana-segundos:60}") int ventanaSegundos) {
        this.miSitioOsmRepository = miSitioOsmRepository;
        this.avisoSitioRepository = avisoSitioRepository;
        this.usuarioRepository = usuarioRepository;
        this.exploracionOsmService = exploracionOsmService;
        this.centroRepository = centroRepository;
        this.lugarRepository = lugarRepository;
        this.rateLimiterService = rateLimiterService != null ? rateLimiterService : new RateLimiterAccionUsuarioService();
        this.maxPeticionesPorVentana = maxPeticionesPorVentana;
        this.ventanaSegundos = ventanaSegundos;
    }

    public MiSitioOsmService(
            MiSitioOsmRepository miSitioOsmRepository,
            UsuarioRepository usuarioRepository,
            ExploracionOsmService exploracionOsmService) {
        this(
                miSitioOsmRepository,
                null,
                usuarioRepository,
                exploracionOsmService,
                new RateLimiterAccionUsuarioService(),
                null,
                null,
                10,
                60);
    }

    /**
     * Guarda un sitio OSM o un aviso sin verificar en «Mis sitios» sin mantener transacción
     * abierta durante la llamada externa a Overpass. Aplica control de frecuencia por usuario.
     */
    public MiSitioOsmDTO guardar(CrearMiSitioOsmDTO dto, String username) {
        Usuario usuario = obtenerUsuarioAutenticado(username);

        rateLimiterService.verificarYRegistrar(
                ACCION_RATE_LIMIT_OVERPASS,
                username,
                maxPeticionesPorVentana,
                ventanaSegundos,
                "Has realizado demasiadas peticiones sobre «Mis sitios». Espera unos segundos.");

        if (dto.getAvisoId() != null) {
            return guardarDesdeAviso(dto, usuario, username);
        }
        if (dto.getCentroId() != null || dto.getLugarId() != null) {
            return guardarDelCatalogo(dto, usuario, username);
        }

        if (dto.getOsmTipo() == null || dto.getOsmId() == null) {
            throw new ErrorArgumentoException("Debes indicar una referencia OSM completa o un avisoId");
        }

        ReferenciaOsm referencia = new ReferenciaOsm(dto.getOsmTipo(), dto.getOsmId());

        if (miSitioOsmRepository.existsByUsuarioAndOsmTipoAndOsmId(usuario, referencia.tipo(), referencia.id())) {
            throw new RecursoDuplicadoException("Ya tienes guardado este sitio en «Mis sitios»");
        }

        LugarExploracionDTO snapshot = exploracionOsmService.obtenerSitioOsmPorReferencia(referencia);
        LocalDateTime ahora = LocalDateTime.now();

        MiSitioOsm entidad = MiSitioOsm.builder()
                .usuario(usuario)
                .osmTipo(referencia.tipo())
                .osmId(referencia.id())
                .estado(dto.getEstado())
                .notaPrivada(normalizarNota(dto.getNotaPrivada()))
                .nombreSnapshot(truncar(snapshot.getNombre(), MAX_NOMBRE))
                .latitudSnapshot(snapshot.getLatitud())
                .longitudSnapshot(snapshot.getLongitud())
                .direccionSnapshot(truncar(snapshot.getDireccion(), MAX_DIRECCION))
                .actividadesSnapshot(serializarActividades(snapshot.getActividades()))
                .accesoSnapshot(truncar(snapshot.getAcceso(), MAX_ACCESO))
                .referenciaObsoleta(false)
                .motivoObsolescencia(null)
                .fechaActualizacionOsm(ahora)
                .fechaCreacion(ahora)
                .build();

        MiSitioOsm guardado;
        try {
            guardado = miSitioOsmRepository.saveAndFlush(entidad);
        } catch (DataIntegrityViolationException ex) {
            throw new RecursoDuplicadoException("Ya tienes guardado este sitio en «Mis sitios»");
        }

        log.info("Sitio OSM {}/{} guardado con id {} para usuario {}",
                referencia.tipo(), referencia.id(), guardado.getId(), LogSanitizer.sanitize(username));

        return entityToDto(guardado);
    }

    /** Centro o lugar del catálogo propio: los datos salen de la base, sin llamar a OpenStreetMap. */
    private MiSitioOsmDTO guardarDelCatalogo(CrearMiSitioOsmDTO dto, Usuario usuario, String username) {
        LocalDateTime ahora = LocalDateTime.now();
        MiSitioOsm.MiSitioOsmBuilder entidad = MiSitioOsm.builder()
                .usuario(usuario)
                .estado(dto.getEstado())
                .notaPrivada(normalizarNota(dto.getNotaPrivada()))
                .fechaActualizacionOsm(ahora)
                .fechaCreacion(ahora);
        boolean repetido;
        if (dto.getCentroId() != null) {
            CentroPrivadoBase centro = centroRepository.findById(dto.getCentroId())
                    .orElseThrow(() -> new RecursoNoEncontradoException("Centro no encontrado"));
            repetido = miSitioOsmRepository.existsByUsuarioAndCentroBaseId(usuario, centro.getId());
            entidad.centroBaseId(centro.getId())
                    .nombreSnapshot(truncar(centro.getNombre(), MAX_NOMBRE))
                    .latitudSnapshot(centro.getLatitud())
                    .longitudSnapshot(centro.getLongitud())
                    .direccionSnapshot(truncar(centro.getDireccion(), MAX_DIRECCION));
        } else {
            LugarPublicoBase lugar = lugarRepository.findById(dto.getLugarId())
                    .orElseThrow(() -> new RecursoNoEncontradoException("Lugar no encontrado"));
            repetido = miSitioOsmRepository.existsByUsuarioAndLugarBaseId(usuario, lugar.getId());
            entidad.lugarBaseId(lugar.getId())
                    .nombreSnapshot(truncar(lugar.getNombre(), MAX_NOMBRE))
                    .latitudSnapshot(lugar.getLatitud())
                    .longitudSnapshot(lugar.getLongitud())
                    .direccionSnapshot(truncar(lugar.getDireccion(), MAX_DIRECCION));
        }
        if (repetido) {
            throw new RecursoDuplicadoException("Ya tienes guardado este sitio en «Mis sitios»");
        }
        MiSitioOsm guardado;
        try {
            guardado = miSitioOsmRepository.saveAndFlush(entidad.build());
        } catch (DataIntegrityViolationException ex) {
            throw new RecursoDuplicadoException("Ya tienes guardado este sitio en «Mis sitios»");
        }
        log.info("Sitio del catálogo guardado con id {} para usuario {}", guardado.getId(), LogSanitizer.sanitize(username));
        return entityToDto(guardado);
    }

    private MiSitioOsmDTO guardarDesdeAviso(CrearMiSitioOsmDTO dto, Usuario usuario, String username) {
        if (avisoSitioRepository == null) {
            throw new IllegalStateException("Repositorio de avisos no configurado");
        }

        AvisoSitio aviso = avisoSitioRepository.findById(dto.getAvisoId())
                .orElseThrow(() -> new RecursoNoEncontradoException("Aviso de sitio no encontrado"));

        if (aviso.getEstado() == EstadoAvisoSitio.RECHAZADO) {
            throw new RecursoNoEncontradoException("Aviso de sitio no encontrado");
        }
        if (aviso.getEstado() == EstadoAvisoSitio.RESUELTO
                && aviso.getOsmResueltoTipo() != null
                && aviso.getOsmResueltoId() != null) {
            throw new ErrorArgumentoException("Este aviso ya fue resuelto en OpenStreetMap ("
                    + aviso.getOsmResueltoTipo() + "/" + aviso.getOsmResueltoId()
                    + "); guárdalo mediante su referencia OSM");
        }
        if (aviso.getEstado() == EstadoAvisoSitio.DUPLICADO) {
            throw new ErrorArgumentoException("Este aviso fue marcado como duplicado; guarda la referencia canónica correspondiente");
        }

        if (miSitioOsmRepository.existsByUsuarioAndAvisoSitio(usuario, aviso)) {
            throw new RecursoDuplicadoException("Ya tienes guardado este aviso en «Mis sitios»");
        }

        LocalDateTime ahora = LocalDateTime.now();
        MiSitioOsm entidad = MiSitioOsm.builder()
                .usuario(usuario)
                .osmTipo(null)
                .osmId(null)
                .avisoSitio(aviso)
                .estado(dto.getEstado())
                .notaPrivada(normalizarNota(dto.getNotaPrivada()))
                .nombreSnapshot(truncar(aviso.getNombre(), MAX_NOMBRE))
                .latitudSnapshot(aviso.getLatitud())
                .longitudSnapshot(aviso.getLongitud())
                .direccionSnapshot(truncar(aviso.getDireccionAproximada(), MAX_DIRECCION))
                .actividadesSnapshot(truncar(aviso.getActividad(), MAX_ACTIVIDADES))
                .accesoSnapshot(null)
                .referenciaObsoleta(false)
                .motivoObsolescencia(null)
                .fechaActualizacionOsm(aviso.getFechaCreacion() != null ? aviso.getFechaCreacion() : ahora)
                .fechaCreacion(ahora)
                .build();

        MiSitioOsm guardado;
        try {
            guardado = miSitioOsmRepository.saveAndFlush(entidad);
        } catch (DataIntegrityViolationException ex) {
            throw new RecursoDuplicadoException("Ya tienes guardado este aviso en «Mis sitios»");
        }

        log.info("Aviso sin verificar {} guardado en «Mis sitios» con id {} para usuario {}",
                aviso.getId(), guardado.getId(), LogSanitizer.sanitize(username));

        return entityToDto(guardado);
    }

    /**
     * Comprueba y refresca la instantánea contra Overpass o contra el estado del aviso asociado.
     * Si OSM retiró el sitio (404) o no responde (503), conserva la última instantánea conocida
     * y la marca como obsoleta para advertir al usuario y permitir eliminarla.
     */
    public MiSitioOsmDTO refrescar(Long id, String username) {
        Usuario usuario = obtenerUsuarioAutenticado(username);
        MiSitioOsm sitio = buscarYComprobarPropiedad(id, usuario, username);

        if (sitio.getOsmTipo() != null && sitio.getOsmId() != null) {
            rateLimiterService.verificarYRegistrar(
                    ACCION_RATE_LIMIT_OVERPASS,
                    username,
                    maxPeticionesPorVentana,
                    ventanaSegundos,
                    "Has realizado demasiadas peticiones de actualización. Espera unos segundos.");

            try {
                LugarExploracionDTO snapshot = exploracionOsmService.obtenerSitioOsmPorReferencia(
                        new ReferenciaOsm(sitio.getOsmTipo(), sitio.getOsmId()));

                // La llamada externa puede tardar: se relee para no pisar cambios del usuario (estado o nota) hechos mientras tanto.
                sitio = buscarYComprobarPropiedad(id, usuario, username);
                sitio.setNombreSnapshot(truncar(snapshot.getNombre(), MAX_NOMBRE));
                sitio.setLatitudSnapshot(snapshot.getLatitud());
                sitio.setLongitudSnapshot(snapshot.getLongitud());
                sitio.setDireccionSnapshot(truncar(snapshot.getDireccion(), MAX_DIRECCION));
                sitio.setActividadesSnapshot(serializarActividades(snapshot.getActividades()));
                sitio.setAccesoSnapshot(truncar(snapshot.getAcceso(), MAX_ACCESO));
                sitio.setFechaActualizacionOsm(LocalDateTime.now());
                sitio.setReferenciaObsoleta(false);
                sitio.setMotivoObsolescencia(null);

                return entityToDto(miSitioOsmRepository.save(sitio));
            } catch (RecursoNoEncontradoException ex) {
                sitio = buscarYComprobarPropiedad(id, usuario, username);
                sitio.setReferenciaObsoleta(true);
                sitio.setMotivoObsolescencia("El sitio ya no aparece en OpenStreetMap o fue retirado");
                MiSitioOsm marcado = miSitioOsmRepository.save(sitio);
                log.info("Sitio guardado {} marcado con referencia obsoleta (ausente en OSM)", id);
                return entityToDto(marcado);
            } catch (ServicioExternoNoDisponibleException ex) {
                log.warn("OpenStreetMap no respondió al refrescar sitio guardado {}: se conserva la última instantánea", id);
                MiSitioOsmDTO dto = entityToDto(sitio);
                dto.setReferenciaObsoleta(true);
                dto.setMotivoObsolescencia("OpenStreetMap no respondió al comprobar la vigencia; se conserva la última instantánea conocida");
                return dto;
            }
        }

        if (sitio.getAvisoSitio() != null) {
            AvisoSitio aviso = sitio.getAvisoSitio();
            if (aviso.getEstado() == EstadoAvisoSitio.RECHAZADO) {
                sitio.setReferenciaObsoleta(true);
                sitio.setMotivoObsolescencia("El aviso fue rechazado por moderación");
            } else {
                sitio.setNombreSnapshot(truncar(aviso.getNombre(), MAX_NOMBRE));
                sitio.setLatitudSnapshot(aviso.getLatitud());
                sitio.setLongitudSnapshot(aviso.getLongitud());
                sitio.setDireccionSnapshot(truncar(aviso.getDireccionAproximada(), MAX_DIRECCION));
                sitio.setActividadesSnapshot(truncar(aviso.getActividad(), MAX_ACTIVIDADES));
            }
            return entityToDto(miSitioOsmRepository.save(sitio));
        }

        return entityToDto(sitio);
    }

    public PaginaResponse<MiSitioOsmDTO> listar(String username, EstadoMiSitio estado, Pageable pageable) {
        Usuario usuario = obtenerUsuarioAutenticado(username);
        Pageable paginacion = PaginacionUtil.normalizar(pageable, ORDEN_POR_DEFECTO, CAMPOS_ORDEN_PERMITIDOS);

        Page<MiSitioOsm> pagina = (estado != null)
                ? miSitioOsmRepository.findByUsuarioAndEstado(usuario, estado, paginacion)
                : miSitioOsmRepository.findByUsuario(usuario, paginacion);

        return PaginaResponse.de(pagina, this::entityToDto);
    }

    public MiSitioOsmDTO obtenerPorId(Long id, String username) {
        Usuario usuario = obtenerUsuarioAutenticado(username);
        MiSitioOsm sitio = buscarYComprobarPropiedad(id, usuario, username);
        return entityToDto(sitio);
    }

    @Transactional
    public MiSitioOsmDTO actualizar(Long id, ActualizarMiSitioOsmDTO dto, String username) {
        Usuario usuario = obtenerUsuarioAutenticado(username);
        MiSitioOsm sitio = buscarYComprobarPropiedad(id, usuario, username);

        sitio.setEstado(dto.getEstado());
        sitio.setNotaPrivada(normalizarNota(dto.getNotaPrivada()));

        MiSitioOsm actualizado = miSitioOsmRepository.save(sitio);
        log.info("Sitio guardado {} actualizado para usuario {}", actualizado.getId(), LogSanitizer.sanitize(username));

        return entityToDto(actualizado);
    }

    @Transactional
    public void eliminar(Long id, String username) {
        Usuario usuario = obtenerUsuarioAutenticado(username);
        MiSitioOsm sitio = buscarYComprobarPropiedad(id, usuario, username);

        miSitioOsmRepository.delete(sitio);
        log.info("Sitio guardado {} eliminado para usuario {}", id, LogSanitizer.sanitize(username));
    }

    private Usuario obtenerUsuarioAutenticado(String username) {
        return usuarioRepository.findByUsername(username)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));
    }

    private MiSitioOsm buscarYComprobarPropiedad(Long id, Usuario usuario, String username) {
        MiSitioOsm sitio = miSitioOsmRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Sitio guardado no encontrado"));

        if (!sitio.getUsuario().getId().equals(usuario.getId())) {
            log.warn("Usuario {} intentó acceder sin permiso al sitio guardado {}",
                    LogSanitizer.sanitize(username), id);
            throw new OperacionNoPermitida("No tienes permiso para acceder a este sitio guardado");
        }
        return sitio;
    }

    private MiSitioOsmDTO entityToDto(MiSitioOsm sitio) {
        boolean esOsm = sitio.getOsmTipo() != null && sitio.getOsmId() != null;
        AvisoSitio aviso = sitio.getAvisoSitio();

        boolean delCatalogo = sitio.getCentroBaseId() != null || sitio.getLugarBaseId() != null;
        String tipoReferencia = esOsm ? "OSM" : delCatalogo ? "CATALOGO" : AvisoSitioService.TIPO_ORIGEN_AVISO;
        boolean verificado = esOsm || delCatalogo || (aviso != null && aviso.getEstado() == EstadoAvisoSitio.RESUELTO);
        String marca = esOsm || delCatalogo ? null : resolverMarcaAviso(aviso);

        return MiSitioOsmDTO.builder()
                .id(sitio.getId())
                .tipoReferencia(tipoReferencia)
                .verificado(verificado)
                .marca(marca)
                .osmTipo(sitio.getOsmTipo())
                .osmId(sitio.getOsmId())
                .avisoId(aviso != null ? aviso.getId() : null)
                .centroId(sitio.getCentroBaseId())
                .lugarId(sitio.getLugarBaseId())
                .estadoAviso(aviso != null ? aviso.getEstado() : null)
                .estado(sitio.getEstado())
                .notaPrivada(sitio.getNotaPrivada())
                .nombre(sitio.getNombreSnapshot())
                .latitud(sitio.getLatitudSnapshot())
                .longitud(sitio.getLongitudSnapshot())
                .direccion(sitio.getDireccionSnapshot())
                .actividades(deserializarActividades(sitio.getActividadesSnapshot()))
                .acceso(sitio.getAccesoSnapshot())
                .referenciaObsoleta(sitio.isReferenciaObsoleta())
                .motivoObsolescencia(sitio.getMotivoObsolescencia())
                .fechaActualizacionOsm(sitio.getFechaActualizacionOsm())
                .fechaCreacion(sitio.getFechaCreacion())
                .build();
    }

    private String resolverMarcaAviso(AvisoSitio aviso) {
        if (aviso == null) {
            return AvisoSitioService.MARCA_SIN_VERIFICAR;
        }
        return switch (aviso.getEstado()) {
            case SIN_VERIFICAR, EN_REVISION -> AvisoSitioService.MARCA_SIN_VERIFICAR;
            case RESUELTO -> "Resuelto en OSM";
            case DUPLICADO -> "Duplicado";
            case RECHAZADO -> "Rechazado";
        };
    }

    private String normalizarNota(String notaPrivada) {
        if (notaPrivada == null) {
            return null;
        }
        String recortada = notaPrivada.trim();
        return recortada.isEmpty() ? null : recortada;
    }

    private String serializarActividades(List<String> actividades) {
        if (actividades == null || actividades.isEmpty()) {
            return null;
        }
        return truncar(String.join(",", actividades), MAX_ACTIVIDADES);
    }

    private List<String> deserializarActividades(String actividadesSnapshot) {
        if (actividadesSnapshot == null || actividadesSnapshot.isBlank()) {
            return List.of();
        }
        return Arrays.stream(actividadesSnapshot.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    private String truncar(String valor, int maximo) {
        if (valor == null) {
            return null;
        }
        return valor.length() > maximo ? valor.substring(0, maximo) : valor;
    }
}
