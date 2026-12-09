package com.example.digital_fit.model.Explorar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

import com.example.digital_fit.model.Enums.TipoElementoOsm;

class ReferenciaOsmTest {

    @Test
    void distingueTiposAunqueCompartanNumero() {
        ReferenciaOsm nodo = new ReferenciaOsm(TipoElementoOsm.NODE, 123L);
        ReferenciaOsm via = new ReferenciaOsm(TipoElementoOsm.WAY, 123L);

        assertNotEquals(nodo, via);
        assertEquals(new ReferenciaOsm(TipoElementoOsm.NODE, 123L), nodo);
    }

    @Test
    void rechazaTipoAusente() {
        assertThrows(NullPointerException.class, () -> new ReferenciaOsm(null, 123L));
    }

    @Test
    void rechazaNumerosNoPositivos() {
        assertThrows(IllegalArgumentException.class, () -> new ReferenciaOsm(TipoElementoOsm.NODE, 0L));
        assertThrows(IllegalArgumentException.class, () -> new ReferenciaOsm(TipoElementoOsm.RELATION, -1L));
    }
}
