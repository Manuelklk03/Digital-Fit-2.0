package com.example.digital_fit.config.security;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.io.IOException;
import java.net.http.HttpClient;
import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;

import com.example.digital_fit.exception.OperacionNoPermitida;

class TurnstileServiceTest {

    private final HttpClient cliente = mock(HttpClient.class);
    private final TurnstileService activo = new TurnstileService("publica", "secreta", cliente);

    @SuppressWarnings("unchecked")
    private void responde(String cuerpo) throws Exception {
        HttpResponse<String> respuesta = mock(HttpResponse.class);
        when(respuesta.body()).thenReturn(cuerpo);
        doReturn(respuesta).when(cliente).send(any(), any());
    }

    @Test
    void sinClavesNoPideNada() {
        TurnstileService apagado = new TurnstileService("publica", "", cliente);

        assertNull(apagado.claveSitio());
        assertDoesNotThrow(() -> apagado.verificar(null));
        verifyNoInteractions(cliente);
    }

    @Test
    void aceptaLoQueCloudflareDaPorBueno() throws Exception {
        responde("{\"success\":true}");

        assertEquals("publica", activo.claveSitio());
        assertDoesNotThrow(() -> activo.verificar("token"));
    }

    @Test
    void rechazaSinTokenConRespuestaNegativaOSinConexion() throws Exception {
        assertThrows(OperacionNoPermitida.class, () -> activo.verificar(" "));
        responde("{\"success\":false}");
        assertThrows(OperacionNoPermitida.class, () -> activo.verificar("token"));
        doThrow(new IOException()).when(cliente).send(any(), any());
        assertThrows(OperacionNoPermitida.class, () -> activo.verificar("token"));
    }
}
