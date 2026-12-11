package com.example.digital_fit.controller.Explorar;

import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.digital_fit.dto.Explorar.ActualizarMiSitioOsmDTO;
import com.example.digital_fit.dto.Explorar.CrearMiSitioOsmDTO;
import com.example.digital_fit.dto.Explorar.MiSitioOsmDTO;
import com.example.digital_fit.dto.comun.PaginaResponse;
import com.example.digital_fit.model.Enums.EstadoMiSitio;
import com.example.digital_fit.service.Explorar.MiSitioOsmService;

import jakarta.validation.Valid;

/**
 * Controlador REST para la gestión de sitios OpenStreetMap guardados por el usuario en «Mis sitios».
 * Todos los endpoints requieren sesión autenticada y operan exclusivamente con DTOs.
 */
@RestController
@RequestMapping("/api/mis-sitios")
public class MiSitioOsmRestController {

    private final MiSitioOsmService miSitioOsmService;

    public MiSitioOsmRestController(MiSitioOsmService miSitioOsmService) {
        this.miSitioOsmService = miSitioOsmService;
    }

    @GetMapping
    public ResponseEntity<PaginaResponse<MiSitioOsmDTO>> listar(
            Authentication authentication,
            @RequestParam(required = false) EstadoMiSitio estado,
            @PageableDefault(page = 0, size = 20) Pageable pageable) {

        return ResponseEntity.status(HttpStatus.OK)
                .body(miSitioOsmService.listar(authentication.getName(), estado, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<MiSitioOsmDTO> obtenerPorId(
            @PathVariable Long id,
            Authentication authentication) {

        return ResponseEntity.status(HttpStatus.OK)
                .body(miSitioOsmService.obtenerPorId(id, authentication.getName()));
    }

    @PostMapping
    public ResponseEntity<MiSitioOsmDTO> guardar(
            @Valid @RequestBody CrearMiSitioOsmDTO dto,
            Authentication authentication) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(miSitioOsmService.guardar(dto, authentication.getName()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<MiSitioOsmDTO> actualizar(
            @PathVariable Long id,
            @Valid @RequestBody ActualizarMiSitioOsmDTO dto,
            Authentication authentication) {

        return ResponseEntity.status(HttpStatus.OK)
                .body(miSitioOsmService.actualizar(id, dto, authentication.getName()));
    }

    @PostMapping("/{id}/refrescar")
    public ResponseEntity<MiSitioOsmDTO> refrescar(
            @PathVariable Long id,
            Authentication authentication) {

        return ResponseEntity.status(HttpStatus.OK)
                .body(miSitioOsmService.refrescar(id, authentication.getName()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(
            @PathVariable Long id,
            Authentication authentication) {

        miSitioOsmService.eliminar(id, authentication.getName());
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
