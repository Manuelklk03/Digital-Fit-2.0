package com.example.digital_fit.service.CentroPrivado;

import lombok.RequiredArgsConstructor;
import java.util.ArrayList;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import com.example.digital_fit.dto.CentroPrivado.CentroPrivadoBaseDTO;
import com.example.digital_fit.dto.CentroPrivado.CrearCentroPrivadoDTO;
import com.example.digital_fit.dto.comun.PaginaResponse;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.CentroPrivado.CentroPrivadoBase;
import com.example.digital_fit.repository.CentroPrivado.CentroPrivadoBaseRepository;
import com.example.digital_fit.util.LogSanitizer;
import com.example.digital_fit.util.PaginacionUtil;

import jakarta.transaction.Transactional;

@Service
@RequiredArgsConstructor
public class CentroPrivadoBaseService {

    private static final String SUFIJO_NO_ENCONTRADO = " No encontrado.";
    private static final String CENTRO_CON_ID = "Centro con id: ";

    private final CentroPrivadoBaseRepository centroPrivadoBaseRepository;

    private static final Logger log = LoggerFactory.getLogger(CentroPrivadoBaseService.class);

    public PaginaResponse<CentroPrivadoBaseDTO> listarOFiltrarPaginado(
            String nombre,
            String direccion,
            Double precioMensual,
            Pageable pageable) {

        log.debug("Listando centros privados con paginación");

        Pageable paginacion = PaginacionUtil.normalizar(pageable);
        Page<CentroPrivadoBase> pagina;

        if (nombre != null) {
            pagina = centroPrivadoBaseRepository.findByNombreContainingIgnoreCase(nombre, paginacion);
        } else if (direccion != null) {
            pagina = centroPrivadoBaseRepository.findByDireccionContainingIgnoreCase(direccion, paginacion);
        } else if (precioMensual != null) {
            pagina = centroPrivadoBaseRepository.findByPrecioMensualLessThanEqual(precioMensual, paginacion);
        } else {
            pagina = centroPrivadoBaseRepository.findAll(paginacion);
        }

        return PaginaResponse.de(pagina, this::entityToDto);
    }

    public List<CentroPrivadoBaseDTO> listarOFiltrar(String nombre, String direccion, Double precioMensual) {

        log.debug("Listando centros privados");

        List<CentroPrivadoBase> centros;

        if (nombre != null) {
            centros = centroPrivadoBaseRepository.findByNombreContainingIgnoreCase(nombre);
        } else if (direccion != null) {
            centros = centroPrivadoBaseRepository.findByDireccionContainingIgnoreCase(direccion);
        } else if (precioMensual != null) {
            centros = centroPrivadoBaseRepository.findByPrecioMensualLessThanEqual(precioMensual);
        } else {
            centros = centroPrivadoBaseRepository.findAll();
        }

        List<CentroPrivadoBaseDTO> centrosDTO = new ArrayList<>();

        for (CentroPrivadoBase centro : centros) {
            centrosDTO.add(entityToDto(centro));
        }

        return centrosDTO;
    }

    public CentroPrivadoBaseDTO obtenerPorId(Long id) {

        log.debug("Buscando centro privado con id: {}", id);

        CentroPrivadoBase entidad = centroPrivadoBaseRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(CENTRO_CON_ID + id + SUFIJO_NO_ENCONTRADO));

        return entityToDto(entidad);
    }

    // METODOS ADMIN:

    @Transactional
    public CentroPrivadoBaseDTO crearCentroPrivado(CrearCentroPrivadoDTO dto) {

        log.info("Creando centro privado {}", LogSanitizer.sanitize(dto.getNombre()));

        if (centroPrivadoBaseRepository.findByNombreIgnoreCase(dto.getNombre()).isPresent()) {
            throw new OperacionNoPermitida("Ya existe un centro privado base con ese nombre.");
        }

        CentroPrivadoBase centroPrivadoBase = new CentroPrivadoBase();
        centroPrivadoBase.setNombre(dto.getNombre());
        centroPrivadoBase.setDireccion(dto.getDireccion());
        centroPrivadoBase.setTelefono(dto.getTelefono());
        centroPrivadoBase.setHorario(dto.getHorario());
        centroPrivadoBase.setPrecioMensual(dto.getPrecioMensual());
        centroPrivadoBase.setDescripcion(dto.getDescripcion());
        centroPrivadoBase.setLatitud(dto.getLatitud());
        centroPrivadoBase.setLongitud(dto.getLongitud());

        centroPrivadoBase = centroPrivadoBaseRepository.save(centroPrivadoBase);

        return entityToDto(centroPrivadoBase);
    }

    @Transactional
    public CentroPrivadoBaseDTO actualizarCentroPrivado(Long id, CrearCentroPrivadoDTO dto) {

        log.info("Actualizando centro privado con id: {}", id);

        CentroPrivadoBase centroPrivadoBase = centroPrivadoBaseRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(CENTRO_CON_ID + id + SUFIJO_NO_ENCONTRADO));

        centroPrivadoBaseRepository.findByNombreIgnoreCase(dto.getNombre()).ifPresent(existente -> {
            if (!existente.getId().equals(id)) {
                throw new OperacionNoPermitida("Ya existe otro centro privado base con ese nombre.");
            }
        });

        centroPrivadoBase.setNombre(dto.getNombre());
        centroPrivadoBase.setDireccion(dto.getDireccion());
        centroPrivadoBase.setTelefono(dto.getTelefono());
        centroPrivadoBase.setHorario(dto.getHorario());
        centroPrivadoBase.setPrecioMensual(dto.getPrecioMensual());
        centroPrivadoBase.setDescripcion(dto.getDescripcion());
        centroPrivadoBase.setLatitud(dto.getLatitud());
        centroPrivadoBase.setLongitud(dto.getLongitud());

        centroPrivadoBase = centroPrivadoBaseRepository.save(centroPrivadoBase);

        log.info("Centro privado actualizado con id: {}", id);

        return entityToDto(centroPrivadoBase);
    }

    @Transactional
    public void borrarCentroPrivado(Long id) {

        log.info("Borrando centro privado con id: {}", id);

        CentroPrivadoBase entidad = centroPrivadoBaseRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(CENTRO_CON_ID + id + SUFIJO_NO_ENCONTRADO));

        centroPrivadoBaseRepository.delete(entidad);

        log.info("Centro privado con id: {} borrado", id);
    }

    public CentroPrivadoBaseDTO entityToDto(CentroPrivadoBase entity) {
        CentroPrivadoBaseDTO dto = new CentroPrivadoBaseDTO();
        dto.setId(entity.getId());
        dto.setOsmId(entity.getOsmId());
        dto.setNombre(entity.getNombre());
        dto.setDireccion(entity.getDireccion());
        dto.setTelefono(entity.getTelefono());
        dto.setHorario(entity.getHorario());
        dto.setPrecioMensual(entity.getPrecioMensual());
        dto.setDescripcion(entity.getDescripcion());
        dto.setLatitud(entity.getLatitud());
        dto.setLongitud(entity.getLongitud());
        return dto;
    }

    public CentroPrivadoBase dtoToEntity(CentroPrivadoBaseDTO dto) {
        CentroPrivadoBase entity = new CentroPrivadoBase();
        entity.setId(dto.getId());
        entity.setOsmId(dto.getOsmId());
        entity.setNombre(dto.getNombre());
        entity.setDireccion(dto.getDireccion());
        entity.setTelefono(dto.getTelefono());
        entity.setHorario(dto.getHorario());
        entity.setPrecioMensual(dto.getPrecioMensual());
        entity.setDescripcion(dto.getDescripcion());
        entity.setLatitud(dto.getLatitud());
        entity.setLongitud(dto.getLongitud());
        return entity;
    }
    
}