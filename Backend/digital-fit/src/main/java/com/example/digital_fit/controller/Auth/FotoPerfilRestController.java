package com.example.digital_fit.controller.Auth;

import java.security.Principal;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.digital_fit.dto.FotoPerfilDTO;
import com.example.digital_fit.service.Auth.FotoPerfilService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/cuenta/foto")
@RequiredArgsConstructor
public class FotoPerfilRestController {

    private final FotoPerfilService fotos;

    @GetMapping
    public java.util.Map<String, String> leer(Principal yo) {
        return java.util.Collections.singletonMap("foto", fotos.leer(yo.getName()));
    }

    @PutMapping
    public ResponseEntity<Void> guardar(@Valid @RequestBody FotoPerfilDTO dto, Principal yo) {
        fotos.guardar(yo.getName(), dto.getFoto());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping
    public ResponseEntity<Void> quitar(Principal yo) {
        fotos.quitar(yo.getName());
        return ResponseEntity.noContent().build();
    }
}
