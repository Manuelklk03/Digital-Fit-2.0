package com.example.digital_fit.service.Explorar;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.digital_fit.dto.Explorar.ActualizarMiSitioOsmDTO;
import com.example.digital_fit.dto.Explorar.CrearMiSitioOsmDTO;
import com.example.digital_fit.dto.Explorar.LugarExploracionDTO;
import com.example.digital_fit.dto.Explorar.MiSitioOsmDTO;
import com.example.digital_fit.dto.comun.PaginaResponse;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoDuplicadoException;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.EstadoMiSitio;
import com.example.digital_fit.model.Explorar.MiSitioOsm;
import com.example.digital_fit.model.Explorar.ReferenciaOsm;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Explorar.MiSitioOsmRepository;
import com.example.digital_fit.util.LogSanitizer;
import com.example.digital_fit.util.PaginacionUtil;

/**
 * Servicio de negocio para gestionar los sitios OpenStreetMap guardados en «Mis sitios».
 * Obtiene siempre el usuario de la sesión autenticada y la instantánea del sitio desde el servidor.
 */
@Service
public class MiSitioOsmService {

    private static final Logger log = LoggerFactory.getLogger(MiSitioOsmService.class);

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
    private final UsuarioRepository usuarioRepository;
    private final ExploracionOsmService exploracionOsmService;

    public MiSitioOsmService(
            MiSitioOsmRepository miSitioOsmRepository,
            UsuarioRepository usuarioRepository,
            ExploracionOsmService exploracionOsmService) {
        this.miSitioOsmRepository = miSitioOsmRepository;
        this.usuarioRepository = usuarioRepository;
        this.exploracionOsmService = exploracionOsmService;
    }

    /**
     * Guarda un sitio OSM en «Mis sitios» sin mantener transacción abierta durante la llamada a Overpass:
     * 1) verifica usuario y duplicado, 2) consulta Overpass, 3) persiste con saveAndFlush (transaccional por sí mismo).
     */
    public MiSitioOsmDTO guardar(CrearMiSitioOsmDTO dto, String username) {
        Usuario usuario = obtenerUsuarioAutenticado(username);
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
                .fechaActualizacionOsm(ahora)
                .fechaCreacion(ahora)
                .build();

        MiSitioOsm guardado;
        try {
            guardado = miSitioOsmRepository.saveAndFlush(entidad);
        } catch (DataIntegrityViolationException ex) {
            // Los demás campos y longitudes vienen validados/truncados desde servidor y DTO;
            // la violación de integridad esperada aquí corresponde a uk_mis_sitios_usuario_osm en concurrencia.
            throw new RecursoDuplicadoException("Ya tienes guardado este sitio en «Mis sitios»");
        }

        log.info("Sitio OSM {}/{} guardado con id {} para usuario {}",
                referencia.tipo(), referencia.id(), guardado.getId(), LogSanitizer.sanitize(username));

        return entityToDto(guardado);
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
        return MiSitioOsmDTO.builder()
                .id(sitio.getId())
                .osmTipo(sitio.getOsmTipo())
                .osmId(sitio.getOsmId())
                .estado(sitio.getEstado())
                .notaPrivada(sitio.getNotaPrivada())
                .nombre(sitio.getNombreSnapshot())
                .latitud(sitio.getLatitudSnapshot())
                .longitud(sitio.getLongitudSnapshot())
                .direccion(sitio.getDireccionSnapshot())
                .actividades(deserializarActividades(sitio.getActividadesSnapshot()))
                .acceso(sitio.getAccesoSnapshot())
                .fechaActualizacionOsm(sitio.getFechaActualizacionOsm())
                .fechaCreacion(sitio.getFechaCreacion())
                .build();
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
