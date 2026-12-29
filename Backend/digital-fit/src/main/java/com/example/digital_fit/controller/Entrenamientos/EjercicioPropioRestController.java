package com.example.digital_fit.controller.Entrenamientos;

import com.example.digital_fit.dto.Entrenamientos.EjercicioPropioDTO;
import com.example.digital_fit.service.Entrenamientos.EjercicioPropioService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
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
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/mis-ejercicios")
@RequiredArgsConstructor
public class EjercicioPropioRestController {

    private final EjercicioPropioService servicio;

    @GetMapping
    public List<EjercicioPropioDTO> listar(Authentication authentication) {
        return servicio.listar(authentication.getName());
    }

    @GetMapping("/{id}")
    public EjercicioPropioDTO detalle(@PathVariable Long id, Authentication authentication) {
        return servicio.detalle(id, authentication.getName());
    }

    @PostMapping
    public ResponseEntity<EjercicioPropioDTO> crear(@Valid @RequestBody EjercicioPropioDTO dto,
            Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED).body(servicio.crear(dto, authentication.getName()));
    }

    @PutMapping("/{id}")
    public EjercicioPropioDTO cambiar(@PathVariable Long id, @Valid @RequestBody EjercicioPropioDTO dto,
            Authentication authentication) {
        return servicio.cambiar(id, dto, authentication.getName());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> borrar(@PathVariable Long id, Authentication authentication) {
        servicio.borrar(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }
}
