package com.example.digital_fit.service.Chat;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.digital_fit.config.security.RateLimiterAccionUsuarioService;
import com.example.digital_fit.dto.Chat.AmigoDTO;
import com.example.digital_fit.dto.Chat.AmigosDTO;
import com.example.digital_fit.dto.Chat.SolicitudAmistadDTO;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Chat.Amistad;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Chat.AmistadRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AmistadService {

    private final AmistadRepository amistades;
    private final UsuarioRepository usuarios;
    private final RateLimiterAccionUsuarioService limitador;

    @Transactional(readOnly = true)
    public AmigosDTO listar(String username) {
        Usuario yo = buscar(username);
        List<AmigoDTO> amigos = new ArrayList<>();
        List<AmigoDTO> recibidas = new ArrayList<>();
        List<AmigoDTO> enviadas = new ArrayList<>();
        for (Amistad a : amistades.de(yo.getId())) {
            boolean mia = a.getSolicitante().getId().equals(yo.getId());
            Usuario otro = mia ? a.getDestinatario() : a.getSolicitante();
            List<AmigoDTO> lista = a.isAceptada() ? amigos : mia ? enviadas : recibidas;
            lista.add(new AmigoDTO(otro.getId(), otro.getNombrePublico()));
        }
        Comparator<AmigoDTO> porNombre = Comparator.comparing(AmigoDTO::nombre, String.CASE_INSENSITIVE_ORDER);
        amigos.sort(porNombre);
        return new AmigosDTO(amigos, recibidas, enviadas);
    }

    /** Si la otra persona ya lo había pedido, quedan como amigos. */
    @Transactional
    public void pedir(String username, SolicitudAmistadDTO solicitud) {
        limitador.verificarYRegistrar("AMIGOS", username, 20, 3600,
                "Has enviado muchas solicitudes. Prueba más tarde.");
        Usuario yo = buscar(username);
        Usuario otro = (solicitud.usuarioId() != null
                ? usuarios.findById(solicitud.usuarioId())
                : usuarios.findByUsername(solicitud.username() == null ? "" : solicitud.username().strip()))
                .filter(u -> !u.isBloqueado())
                .orElseThrow(() -> new RecursoNoEncontradoException("No hay ningún usuario con ese nombre."));
        if (otro.getId().equals(yo.getId())) {
            throw new OperacionNoPermitida("No puedes añadirte como amigo.");
        }
        amistades.entre(yo.getId(), otro.getId()).ifPresentOrElse(a -> {
            if (a.getDestinatario().getId().equals(yo.getId())) {
                a.setAceptada(true);
            }
        }, () -> {
            Amistad nueva = new Amistad();
            nueva.setSolicitante(yo);
            nueva.setDestinatario(otro);
            amistades.save(nueva);
        });
    }

    /** Solo acepta quien recibió la solicitud. */
    @Transactional
    public void aceptar(String username, Long otroId) {
        Usuario yo = buscar(username);
        Amistad a = amistades.entre(yo.getId(), otroId)
                .filter(x -> x.getDestinatario().getId().equals(yo.getId()))
                .orElseThrow(() -> new RecursoNoEncontradoException("No hay ninguna solicitud de esa persona."));
        a.setAceptada(true);
    }

    /** Rechaza, cancela o deja de ser amigos. */
    @Transactional
    public void quitar(String username, Long otroId) {
        Usuario yo = buscar(username);
        amistades.entre(yo.getId(), otroId).ifPresent(amistades::delete);
    }

    private Usuario buscar(String username) {
        return usuarios.findByUsername(username)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));
    }
}
