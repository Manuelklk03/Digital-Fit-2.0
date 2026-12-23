package com.example.digital_fit.dto.Auth;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ActualizarPerfilDTO {

    /** Vacío o nulo: los demás ven el nombre de usuario. */
    @Size(max = 40)
    @Pattern(regexp = "[\\p{L}\\p{N} ._'-]*", message = "El nombre solo admite letras, números, espacios y . _ ' -")
    private String nombreVisible;

    @Pattern(regexp = "estatua-cuerpo|estatua-mujer|estatua-halterofilo|atleta-lanzador")
    private String avatar;
}
