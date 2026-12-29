package com.example.digital_fit.dto.Entrenamientos;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** La rutina entera, en orden: sustituye a la que hubiera. */
public record ListaEjerciciosDTO(@NotNull @Size(max = 30) List<@NotNull @Valid EjercicioRutinaDTO> ejercicios) {
}
