package com.example.digital_fit.controller.Auth;

import java.time.Duration;
import java.util.Base64;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.digital_fit.service.Auth.FotoPerfilService;

import lombok.RequiredArgsConstructor;

/** Fotos de perfil de la comunidad; solo con sesión. */
@RestController
@RequestMapping("/api/fotos")
@RequiredArgsConstructor
public class FotoPublicaRestController {

    private final FotoPerfilService fotos;

    @GetMapping("/{usuarioId}")
    public ResponseEntity<byte[]> foto(@PathVariable Long usuarioId) {
        // El formato ya se validó al guardar: data:image/(jpeg|png|webp);base64,...
        String datos = fotos.de(usuarioId);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, datos.substring("data:".length(), datos.indexOf(';')))
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePrivate())
                .body(Base64.getDecoder().decode(datos.substring(datos.indexOf(',') + 1)));
    }
}
