package com.example.digital_fit.dto;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.Set;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;

import com.example.digital_fit.dto.Entrenamientos.CrearEntrenamientoBaseDTO;

import jakarta.validation.Validation;

class CatalogoAdminValidacionTest {

    @Test
    void rechazaUnEntrenamientoBaseVacioODesmedido() {
        CrearEntrenamientoBaseDTO dto = new CrearEntrenamientoBaseDTO();
        dto.setNombre("x".repeat(256));
        dto.setDescripcion(" ");
        dto.setDuracionEnMinutos(0);
        try (var fabrica = Validation.buildDefaultValidatorFactory()) {
            Set<String> campos = fabrica.getValidator().validate(dto).stream()
                    .map(v -> v.getPropertyPath().toString()).collect(Collectors.toSet());
            assertEquals(Set.of("nombre", "descripcion", "duracionEnMinutos"), campos);
        }
    }
}
