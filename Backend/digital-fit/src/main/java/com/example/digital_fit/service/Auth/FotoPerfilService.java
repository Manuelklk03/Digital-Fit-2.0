package com.example.digital_fit.service.Auth;

import java.util.Base64;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.Auth.FotoPerfil;
import com.example.digital_fit.repository.FotoPerfilRepository;
import com.example.digital_fit.repository.Auth.UsuarioRepository;

import lombok.RequiredArgsConstructor;

/** Foto de perfil: la cambia su dueño y la ven los demás usuarios. */
@Service
@RequiredArgsConstructor
public class FotoPerfilService {

    private final FotoPerfilRepository fotos;
    private final UsuarioRepository usuarios;

    public String leer(String username) {
        return fotos.findById(idDe(username)).map(FotoPerfil::getDatos).orElse(null);
    }

    /** La imagen de cualquier usuario, ya separada de su {@code data:} URL. */
    public Imagen imagen(Long usuarioId) {
        String datos = fotos.findById(usuarioId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Ese usuario no tiene foto"))
                .getDatos();
        // El formato ya se validó al guardar: data:image/(jpeg|png|webp);base64,...
        return new Imagen(datos.substring("data:".length(), datos.indexOf(';')),
                Base64.getDecoder().decode(datos.substring(datos.indexOf(',') + 1)));
    }

    public record Imagen(String tipo, byte[] bytes) {
    }

    @Transactional
    public void guardar(String username, String datos) {
        fotos.save(new FotoPerfil(idDe(username), datos));
    }

    @Transactional
    public void quitar(String username) {
        fotos.findById(idDe(username)).ifPresent(fotos::delete);
    }

    private Long idDe(String username) {
        return usuarios.findByUsername(username)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"))
                .getId();
    }
}
