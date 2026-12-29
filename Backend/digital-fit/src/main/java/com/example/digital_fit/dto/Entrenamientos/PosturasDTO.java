package com.example.digital_fit.dto.Entrenamientos;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;

/** Postura inicial y final del maniquí: el giro de cada articulación y la altura de la cadera. */
public record PosturasDTO(@NotNull @Valid Postura inicial, @NotNull @Valid Postura fin) {

    public record Postura(
            @NotNull @DecimalMin("-5") @DecimalMax("5") Double altura,
            @NotNull @Size(max = 20) Map<@Pattern(regexp = "[a-zA-Z]{1,20}") String,
                    @NotNull @Size(min = 4, max = 4) List<@NotNull @DecimalMin("-1") @DecimalMax("1") Double>> giros) {
    }
}
