package com.example.digital_fit.controller.Explorar.Admin;

import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.digital_fit.dto.Explorar.AvisoSitioAdminDTO;
import com.example.digital_fit.dto.Explorar.ModerarAvisoSitioDTO;
import com.example.digital_fit.dto.comun.PaginaResponse;
import com.example.digital_fit.model.Enums.EstadoAvisoSitio;
import com.example.digital_fit.service.Explorar.AvisoSitioService;

import jakarta.validation.Valid;

/**
 * Controlador REST exclusivo para moderación administrativa de avisos de sitios sin verificar.
 */
@RestController
@RequestMapping("/api/admin/avisos-sitios")
@PreAuthorize("hasRole('ADMIN')")
public class AdminAvisoSitioRestController {

    private final AvisoSitioService avisoSitioService;

    public AdminAvisoSitioRestController(AvisoSitioService avisoSitioService) {
        this.avisoSitioService = avisoSitioService;
    }

    @GetMapping
    public ResponseEntity<PaginaResponse<AvisoSitioAdminDTO>> listar(
            @RequestParam(required = false) EstadoAvisoSitio estado,
            @RequestParam(required = false, defaultValue = "false") boolean soloReportados,
            @PageableDefault(page = 0, size = 20) Pageable pageable) {

        return ResponseEntity.status(HttpStatus.OK)
                .body(avisoSitioService.listarAdmin(estado, soloReportados, pageable));
    }

    @GetMapping("/{id:[0-9]+}")
    public ResponseEntity<AvisoSitioAdminDTO> obtenerPorId(@PathVariable Long id) {
        return ResponseEntity.status(HttpStatus.OK)
                .body(avisoSitioService.obtenerAdminPorId(id));
    }

    @PutMapping("/{id:[0-9]+}/moderar")
    public ResponseEntity<AvisoSitioAdminDTO> moderar(
            @PathVariable Long id,
            @Valid @RequestBody ModerarAvisoSitioDTO dto,
            Authentication authentication) {

        return ResponseEntity.status(HttpStatus.OK)
                .body(avisoSitioService.moderar(id, dto, authentication.getName()));
    }
}
