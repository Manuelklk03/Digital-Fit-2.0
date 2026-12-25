package com.example.digital_fit.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Imagen ya reducida por el navegador, como {@code data:} URL. */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class FotoPerfilDTO {

    @NotNull(message = "La foto es obligatoria")
    @Size(max = 100_000, message = "La foto pesa demasiado")
    @Pattern(regexp = "data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}", message = "La foto no es una imagen válida")
    private String foto;
}
