package com.example.digital_fit.dto.Explorar;

import com.example.digital_fit.model.Enums.EstadoMiSitio;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Datos de entrada para actualizar el estado personal o nota privada de un sitio guardado.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ActualizarMiSitioOsmDTO {

    @NotNull(message = "El estado personal es obligatorio")
    private EstadoMiSitio estado;

    @Size(max = 1000, message = "La nota privada no puede superar los 1000 caracteres")
    private String notaPrivada;
}
