package com.example.digital_fit.controller.Auth;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.digital_fit.service.Entrenamientos.EntrenamientoComunidadService;
import com.example.digital_fit.service.Valoracion.ValoracionService;

import lombok.RequiredArgsConstructor;

/** Borrado de contenido ajeno. Solo ADMIN, por la regla de /api/admin/**. */
@RestController
@RequestMapping("/api/admin/moderacion")
@RequiredArgsConstructor
public class ModeracionRestController {

    private final EntrenamientoComunidadService comunidad;
    private final ValoracionService valoraciones;

    @DeleteMapping("/comunidad/{id}")
    public ResponseEntity<Void> publicacion(@PathVariable Long id) {
        comunidad.moderar(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/valoraciones/{id}")
    public ResponseEntity<Void> valoracion(@PathVariable Long id) {
        valoraciones.moderar(id);
        return ResponseEntity.noContent().build();
    }
}
