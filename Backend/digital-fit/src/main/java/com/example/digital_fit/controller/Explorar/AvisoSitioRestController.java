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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.digital_fit.dto.Explorar.AvisoSitioPublicoDTO;
import com.example.digital_fit.dto.Explorar.CrearAvisoSitioDTO;
import com.example.digital_fit.dto.Explorar.MiAvisoSitioDTO;
import com.example.digital_fit.dto.Explorar.ReportarAbusoAvisoDTO;
import com.example.digital_fit.dto.comun.PaginaResponse;
import com.example.digital_fit.service.Explorar.AvisoSitioService;

import jakarta.validation.Valid;

/**
 * Controlador REST para avisos de sitios ausentes en OpenStreetMap («Sin verificar»).
 * Las consultas públicas son visibles para todos, siempre marcadas como «Sin verificar»
 * y separadas de los resultados OSM de /api/explorar.
 */
@RestController
@RequestMapping("/api/avisos-sitios")
public class AvisoSitioRestController {

    private final AvisoSitioService avisoSitioService;

    public AvisoSitioRestController(AvisoSitioService avisoSitioService) {
        this.avisoSitioService = avisoSitioService;
    }

    @GetMapping
    public ResponseEntity<PaginaResponse<AvisoSitioPublicoDTO>> listarPublicos(
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lon,
            @RequestParam(required = false) Double radioKm,
            @RequestParam(required = false) String actividad,
            @PageableDefault(page = 0, size = 20) Pageable pageable) {

        return ResponseEntity.status(HttpStatus.OK)
                .body(avisoSitioService.listarPublicos(lat, lon, radioKm, actividad, pageable));
    }

    @GetMapping("/{id:[0-9]+}")
    public ResponseEntity<AvisoSitioPublicoDTO> obtenerPublicoPorId(@PathVariable Long id) {
        return ResponseEntity.status(HttpStatus.OK)
                .body(avisoSitioService.obtenerPublicoPorId(id));
    }

    @GetMapping("/mios")
    public ResponseEntity<PaginaResponse<MiAvisoSitioDTO>> listarMios(
            Authentication authentication,
            @PageableDefault(page = 0, size = 20) Pageable pageable) {

        return ResponseEntity.status(HttpStatus.OK)
                .body(avisoSitioService.listarMios(authentication.getName(), pageable));
    }

    @PostMapping
    public ResponseEntity<MiAvisoSitioDTO> crear(
            @Valid @RequestBody CrearAvisoSitioDTO dto,
            Authentication authentication) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(avisoSitioService.crear(dto, authentication.getName()));
    }

    @DeleteMapping("/{id:[0-9]+}")
    public ResponseEntity<Void> retirarMio(
            @PathVariable Long id,
            Authentication authentication) {

        avisoSitioService.retirarMio(id, authentication.getName());
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }

    @PostMapping("/{id:[0-9]+}/reportar")
    public ResponseEntity<Void> reportarAbuso(
            @PathVariable Long id,
            @Valid @RequestBody ReportarAbusoAvisoDTO dto,
            Authentication authentication) {

        avisoSitioService.reportarAbuso(id, dto, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }
}
