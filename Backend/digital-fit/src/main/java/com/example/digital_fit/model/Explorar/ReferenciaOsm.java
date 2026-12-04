package com.example.digital_fit.model.Explorar;

import java.util.Objects;

import com.example.digital_fit.model.Enums.TipoElementoOsm;

public record ReferenciaOsm(TipoElementoOsm tipo, long id) {

    public ReferenciaOsm {
        Objects.requireNonNull(tipo, "El tipo OSM es obligatorio");
        if (id <= 0) {
            throw new IllegalArgumentException("El ID OSM debe ser positivo");
        }
    }
}
