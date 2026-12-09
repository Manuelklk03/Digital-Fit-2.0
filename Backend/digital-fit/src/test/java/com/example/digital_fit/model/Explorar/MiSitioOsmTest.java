package com.example.digital_fit.model.Explorar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.LocalDateTime;

import org.junit.jupiter.api.Test;

import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.TipoElementoOsm;

class MiSitioOsmTest {

    @Test
    void referenciaOsmSeConstruyeDesdeTipoEId() {
        MiSitioOsm sitio = new MiSitioOsm();
        assertNull(sitio.getReferenciaOsm());

        sitio.asignarReferenciaOsm(new ReferenciaOsm(TipoElementoOsm.WAY, 42L));

        assertEquals(TipoElementoOsm.WAY, sitio.getOsmTipo());
        assertEquals(42L, sitio.getOsmId());
        assertEquals(new ReferenciaOsm(TipoElementoOsm.WAY, 42L), sitio.getReferenciaOsm());
    }

    @Test
    void asignarReferenciaNulaLanzaError() {
        MiSitioOsm sitio = new MiSitioOsm();

        assertThrows(IllegalArgumentException.class, () -> sitio.asignarReferenciaOsm(null));
    }

    @Test
    void fechaCreacionSeAsignaSoloSiFalta() {
        MiSitioOsm sinFecha = new MiSitioOsm();
        sinFecha.asignarFechaCreacionSiAusente();
        assertNotNull(sinFecha.getFechaCreacion());

        LocalDateTime fija = LocalDateTime.of(2026, 1, 2, 3, 4);
        MiSitioOsm conFecha = MiSitioOsm.builder().fechaCreacion(fija).build();
        conFecha.asignarFechaCreacionSiAusente();
        assertEquals(fija, conFecha.getFechaCreacion());
    }

    @Test
    void toStringNoIncluyeAlUsuario() {
        Usuario usuario = new Usuario();
        usuario.setUsername("secreto-usuario");
        MiSitioOsm sitio = MiSitioOsm.builder().usuario(usuario).nombreSnapshot("Pista").build();

        assertFalse(sitio.toString().contains("secreto-usuario"));
    }
}
