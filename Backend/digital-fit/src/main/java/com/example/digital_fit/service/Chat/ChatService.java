package com.example.digital_fit.service.Chat;

import com.example.digital_fit.dto.Chat.AvisosChatDTO;
import com.example.digital_fit.dto.Chat.SinLeerDTO;
import java.util.stream.Collectors;
import java.util.Set;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.digital_fit.config.security.RateLimiterAccionUsuarioService;
import com.example.digital_fit.dto.Chat.MensajeChatDTO;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Chat.Amistad;
import com.example.digital_fit.model.Chat.MensajeChat;
import com.example.digital_fit.model.Enums.Rol;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Chat.AmistadRepository;
import com.example.digital_fit.repository.Chat.MensajeChatRepository;

/** Chat general, para cualquier usuario con sesión, y privado entre amigos. */
@Service
public class ChatService {

    static final Duration CADUCIDAD = Duration.ofDays(30);

    private final MensajeChatRepository mensajes;
    private final UsuarioRepository usuarios;
    private final AmistadRepository amistades;
    private final RateLimiterAccionUsuarioService limitador;
    private final Clock reloj;

    @Autowired
    public ChatService(MensajeChatRepository mensajes, UsuarioRepository usuarios, AmistadRepository amistades,
            RateLimiterAccionUsuarioService limitador) {
        this(mensajes, usuarios, amistades, limitador, Clock.systemUTC());
    }

    ChatService(MensajeChatRepository mensajes, UsuarioRepository usuarios, AmistadRepository amistades,
            RateLimiterAccionUsuarioService limitador, Clock reloj) {
        this.amistades = amistades;
        this.mensajes = mensajes;
        this.usuarios = usuarios;
        this.limitador = limitador;
        this.reloj = reloj;
    }

    /** Los últimos 100 sin caducar del chat general, del más antiguo al más nuevo. Verlos los da por leídos. */
    @Transactional
    public List<MensajeChatDTO> listar(String username) {
        Usuario yo = buscar(username);
        List<MensajeChat> lista = mensajes.findTop100ByDestinatarioIsNullAndFechaAfterOrderByIdDesc(desde());
        if (yo.isAvisosGeneral() && !lista.isEmpty()) {
            yo.setGeneralVisto(lista.getFirst().getId());
        }
        return aLista(lista, yo);
    }

    /** Abrir la conversación da por leído lo que ha mandado el amigo. */
    @Transactional
    public List<MensajeChatDTO> listarPrivados(String username, Long amigoId) {
        Usuario yo = buscar(username);
        amigo(yo, amigoId);
        mensajes.marcarLeidos(amigoId, yo.getId());
        return aLista(mensajes.privados(yo.getId(), amigoId, desde(), Limit.of(100)), yo);
    }

    /** Solo cuentan los de quien sigue siendo amigo y no está silenciado; el general, si se ha activado. */
    @Transactional(readOnly = true)
    public AvisosChatDTO avisos(String username) {
        Usuario usuario = buscar(username);
        Long yo = usuario.getId();
        Set<Long> amigos = amistades.de(yo).stream()
                .filter(Amistad::isAceptada)
                .map(a -> a.getSolicitante().getId().equals(yo) ? a.getDestinatario().getId() : a.getSolicitante().getId())
                .collect(Collectors.toSet());
        Set<Long> silenciados = mensajes.silenciados(yo);
        long general = usuario.isAvisosGeneral()
                ? mensajes.countByDestinatarioIsNullAndIdGreaterThanAndAutorIdNotAndFechaAfter(
                        usuario.getGeneralVisto(), yo, desde())
                : 0;
        return new AvisosChatDTO(usuario.isAvisosGeneral(), general, silenciados, mensajes.sinLeer(yo, desde()).stream()
                .filter(s -> amigos.contains(s.amigoId()) && !silenciados.contains(s.amigoId()))
                .toList());
    }

    /** Al activarlos se empieza a contar desde ahora. */
    @Transactional
    public void avisarDelGeneral(String username, boolean activado) {
        Usuario yo = buscar(username);
        yo.setAvisosGeneral(activado);
        if (activado) {
            yo.setGeneralVisto(mensajes.ultimoDelGeneral());
        }
    }

    @Transactional
    public void silenciar(String username, Long amigoId, boolean silenciado) {
        Usuario yo = buscar(username);
        if (silenciado) {
            amigo(yo, amigoId);
            mensajes.silenciar(yo.getId(), amigoId);
        } else {
            mensajes.quitarSilencio(yo.getId(), amigoId);
        }
    }

    @Transactional
    public MensajeChatDTO enviar(String username, String texto) {
        return guardar(buscar(username), null, texto);
    }

    @Transactional
    public MensajeChatDTO enviarPrivado(String username, Long amigoId, String texto) {
        Usuario yo = buscar(username);
        return guardar(yo, amigo(yo, amigoId), texto);
    }

    /** Los denunciados, para el administrador: es la única forma en que ve un mensaje privado. */
    @Transactional(readOnly = true)
    public List<MensajeChatDTO> denunciados(String username) {
        Usuario yo = buscar(username);
        return mensajes.findTop50ByDenunciantesIsNotEmptyAndFechaAfterOrderByIdDesc(desde()).stream()
                .map(m -> aDto(m, yo))
                .toList();
    }

    private MensajeChatDTO guardar(Usuario yo, Usuario destinatario, String texto) {
        limitador.verificarYRegistrar("CHAT", yo.getUsername(), 8, 30, "Vas muy rápido. Espera unos segundos.");
        Instant ahora = reloj.instant();
        mensajes.deleteByFechaBefore(ahora.minus(CADUCIDAD));
        MensajeChat mensaje = new MensajeChat();
        mensaje.setAutor(yo);
        mensaje.setDestinatario(destinatario);
        mensaje.setTexto(texto.strip());
        mensaje.setFecha(ahora);
        return aDto(mensajes.save(mensaje), yo);
    }

    /** El chat privado exige amistad aceptada en cada consulta y en cada envío. */
    private Usuario amigo(Usuario yo, Long amigoId) {
        Amistad amistad = amistades.entre(yo.getId(), amigoId)
                .filter(Amistad::isAceptada)
                .orElseThrow(() -> new OperacionNoPermitida("Solo puedes chatear en privado con tus amigos."));
        return amistad.getSolicitante().getId().equals(yo.getId())
                ? amistad.getDestinatario()
                : amistad.getSolicitante();
    }

    private Instant desde() {
        return reloj.instant().minus(CADUCIDAD);
    }

    private List<MensajeChatDTO> aLista(List<MensajeChat> nuevosPrimero, Usuario yo) {
        return nuevosPrimero.reversed().stream().map(m -> aDto(m, yo)).toList();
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
        // Un mensaje privado solo lo ven sus dos participantes: para el resto no existe.
        if (mensaje.getDestinatario() != null && !mensaje.getDestinatario().getId().equals(yo.getId())
                && !mensaje.getAutor().getId().equals(yo.getId())) {
            throw new RecursoNoEncontradoException("Mensaje no encontrado");
        }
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
