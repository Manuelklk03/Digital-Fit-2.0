package com.example.digital_fit.service.Chat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.digital_fit.config.security.RateLimiterAccionUsuarioService;
import com.example.digital_fit.dto.Chat.MensajeChatDTO;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Chat.MensajeChat;
import com.example.digital_fit.model.Enums.Rol;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Chat.MensajeChatRepository;

/** Chat general: lo lee y escribe cualquier usuario con sesión. */
@Service
public class ChatService {

    static final Duration CADUCIDAD = Duration.ofDays(30);

    private final MensajeChatRepository mensajes;
    private final UsuarioRepository usuarios;
    private final RateLimiterAccionUsuarioService limitador;
    private final Clock reloj;

    @Autowired
    public ChatService(MensajeChatRepository mensajes, UsuarioRepository usuarios,
            RateLimiterAccionUsuarioService limitador) {
        this(mensajes, usuarios, limitador, Clock.systemUTC());
    }

    ChatService(MensajeChatRepository mensajes, UsuarioRepository usuarios,
            RateLimiterAccionUsuarioService limitador, Clock reloj) {
        this.mensajes = mensajes;
        this.usuarios = usuarios;
        this.limitador = limitador;
        this.reloj = reloj;
    }

    /** Los últimos 100 sin caducar, del más antiguo al más nuevo. */
    @Transactional(readOnly = true)
    public List<MensajeChatDTO> listar(String username) {
        Usuario yo = buscar(username);
        return mensajes.findTop100ByFechaAfterOrderByIdDesc(reloj.instant().minus(CADUCIDAD))
                .reversed().stream()
                .map(m -> aDto(m, yo))
                .toList();
    }

    @Transactional
    public MensajeChatDTO enviar(String username, String texto) {
        limitador.verificarYRegistrar("CHAT", username, 8, 30, "Vas muy rápido. Espera unos segundos.");
        Usuario yo = buscar(username);
        Instant ahora = reloj.instant();
        mensajes.deleteByFechaBefore(ahora.minus(CADUCIDAD));
        MensajeChat mensaje = new MensajeChat();
        mensaje.setAutor(yo);
        mensaje.setTexto(texto.strip());
        mensaje.setFecha(ahora);
        return aDto(mensajes.save(mensaje), yo);
    }

    /** Lo borra quien lo escribió o un administrador. */
    @Transactional
    public void borrar(String username, Long id) {
        Usuario yo = buscar(username);
        MensajeChat mensaje = mensaje(id);
        if (yo.getRol() != Rol.ADMIN && !mensaje.getAutor().getId().equals(yo.getId())) {
            throw new OperacionNoPermitida("Ese mensaje no es tuyo.");
        }
        mensajes.delete(mensaje);
    }

    @Transactional
    public void denunciar(String username, Long id) {
        Usuario yo = buscar(username);
        MensajeChat mensaje = mensaje(id);
        if (mensaje.getAutor().getId().equals(yo.getId())) {
            throw new OperacionNoPermitida("No puedes denunciar tu propio mensaje.");
        }
        mensaje.getDenunciantes().add(yo.getId());
    }

    private MensajeChatDTO aDto(MensajeChat m, Usuario yo) {
        Usuario autor = m.getAutor();
        return new MensajeChatDTO(m.getId(), autor.getId(), autor.getNombrePublico(), m.getTexto(), m.getFecha(),
                autor.getId().equals(yo.getId()), m.getDenunciantes().contains(yo.getId()),
                yo.getRol() == Rol.ADMIN ? m.getDenunciantes().size() : null);
    }

    private MensajeChat mensaje(Long id) {
        return mensajes.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Mensaje no encontrado"));
    }

    private Usuario buscar(String username) {
        return usuarios.findByUsername(username)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));
    }
}
