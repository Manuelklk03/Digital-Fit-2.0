package com.example.digital_fit.dto.CentroPrivado;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class CrearCentroPrivadoDTO {

    @NotBlank(message = "El nombre es obligatorio")
    @Size(max = 255, message = "El nombre no puede tener más de 255 caracteres")
    private String nombre;

    @NotBlank(message = "La dirección es obligatoria")
    @Size(max = 255, message = "La dirección no puede tener más de 255 caracteres")
    private String direccion;

    @Size(max = 255, message = "El teléfono no puede tener más de 255 caracteres")
    private String telefono;

    @Size(max = 255, message = "El horario no puede tener más de 255 caracteres")
    private String horario;

    @DecimalMin(value = "0.0", message = "El precio mensual debe ser mayor o igual que 0")
    private Double precioMensual;

    @Size(max = 1500, message = "La descripción no puede tener más de 1500 caracteres")
    private String descripcion;

    @NotNull(message = "La latitud es obligatoria")
    private Double latitud;

    @NotNull(message = "La longitud es obligatoria")
    private Double longitud;
}