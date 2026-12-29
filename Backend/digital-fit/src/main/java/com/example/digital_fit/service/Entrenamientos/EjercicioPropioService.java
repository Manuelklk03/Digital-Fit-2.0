package com.example.digital_fit.service.Entrenamientos;

import com.example.digital_fit.dto.Entrenamientos.EjercicioPropioDTO;
import com.example.digital_fit.dto.Entrenamientos.PosturasDTO;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Entrenamientos.EjercicioPropio;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Entrenamientos.EjercicioPropioRepository;
import com.example.digital_fit.repository.Entrenamientos.EntrenamientoUsuarioRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

@Service
@RequiredArgsConstructor
public class EjercicioPropioService {

    static final int MAXIMO = 50;
    /** Así apuntan las rutinas a un ejercicio propio. */
    private static final String PREFIJO = "propio-";
    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final EjercicioPropioRepository ejercicios;
    private final EntrenamientoUsuarioRepository rutinas;
    private final UsuarioRepository usuarios;

    @Transactional(readOnly = true)
    public List<EjercicioPropioDTO> listar(String username) {
        return ejercicios.findByUsuarioOrderByNombre(usuario(username)).stream().map(this::aDto).toList();
    }

    @Transactional(readOnly = true)
    public EjercicioPropioDTO detalle(Long id, String username) {
        return aDto(propio(id, username));
    }

    @Transactional
    public EjercicioPropioDTO crear(EjercicioPropioDTO dto, String username) {
        Usuario usuario = usuario(username);
        if (ejercicios.countByUsuario(usuario) >= MAXIMO) {
            throw new OperacionNoPermitida("Has llegado al máximo de " + MAXIMO + " ejercicios propios.");
        }
        EjercicioPropio ejercicio = new EjercicioPropio();
        ejercicio.setUsuario(usuario);
        return guardar(ejercicio, dto);
    }

    @Transactional
    public EjercicioPropioDTO cambiar(Long id, EjercicioPropioDTO dto, String username) {
        return guardar(propio(id, username), dto);
    }

    @Transactional
    public void borrar(Long id, String username) {
        EjercicioPropio ejercicio = propio(id, username);
        rutinas.findVisiblesByUsuario(ejercicio.getUsuario()).forEach(
                r -> r.getEjercicios().removeIf(e -> (PREFIJO + id).equals(e.getEjercicioId())));
        ejercicios.delete(ejercicio);
    }

    private EjercicioPropioDTO guardar(EjercicioPropio ejercicio, EjercicioPropioDTO dto) {
        ejercicio.setNombre(dto.nombre().strip());
        ejercicio.setMusculo(dto.musculo());
        ejercicio.setMaterial(dto.material());
        ejercicio.setPasos(dto.pasos());
        ejercicio.setPosturas(JSON.writeValueAsString(dto.posturas()));
        ejercicio.setMiniatura(dto.miniatura());
        return aDto(ejercicios.save(ejercicio));
    }

    private EjercicioPropioDTO aDto(EjercicioPropio e) {
        return new EjercicioPropioDTO(e.getId(), e.getNombre(), e.getMusculo(), e.getMaterial(), e.getPasos(),
                JSON.readValue(e.getPosturas(), PosturasDTO.class), e.getMiniatura());
    }

    private EjercicioPropio propio(Long id, String username) {
        Usuario usuario = usuario(username);
        EjercicioPropio ejercicio = ejercicios.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Ejercicio no encontrado"));
        if (!ejercicio.getUsuario().getId().equals(usuario.getId())) {
            throw new OperacionNoPermitida("No tienes permiso sobre este ejercicio");
        }
        return ejercicio;
    }

    private Usuario usuario(String username) {
        return usuarios.findByUsername(username)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));
    }
}
