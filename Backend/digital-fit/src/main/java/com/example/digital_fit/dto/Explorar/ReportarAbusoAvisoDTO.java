package com.example.digital_fit.dto.Explorar;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Motivo enviado por un usuario autenticado para reportar abuso en un aviso público.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReportarAbusoAvisoDTO {

    @NotBlank(message = "El motivo del reporte es obligatorio")
    @Size(min = 5, max = 300, message = "El motivo debe tener entre 5 y 300 caracteres")
    private String motivo;
}
