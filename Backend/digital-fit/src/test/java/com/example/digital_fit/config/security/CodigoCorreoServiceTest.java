package com.example.digital_fit.config.security;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.net.http.HttpClient;
import java.net.http.HttpResponse;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.concurrent.CompletableFuture;

import org.junit.jupiter.api.Test;

import com.example.digital_fit.config.security.CodigoCorreoService.Motivo;
import com.example.digital_fit.exception.OperacionNoPermitida;

class CodigoCorreoServiceTest {

    private static final String EMAIL = "ana@ejemplo.invalid";

    private final Clock reloj = mock(Clock.class);
    private final HttpClient cliente = mock(HttpClient.class);

    private CodigoCorreoService servicio() {
        when(reloj.instant()).thenReturn(Instant.now().atZone(ZoneOffset.UTC).toInstant());
        when(cliente.sendAsync(any(), any())).thenReturn(CompletableFuture.completedFuture(respuesta()));
        return new CodigoCorreoService("clave", "app@ejemplo.invalid", cliente, reloj);
    }

    @SuppressWarnings("unchecked")
    private static <T> HttpResponse<T> respuesta() {
        return mock(HttpResponse.class);
    }

    @Test
    void sinClaveORemitenteNoEstaActivo() {
        assertFalse(new CodigoCorreoService("", "a@b.invalid", cliente, reloj).activo());
        assertFalse(new CodigoCorreoService("clave", " ", cliente, reloj).activo());
    }

    @Test
    void elCodigoEnviadoValeUnaVezYSinImportarMayusculasDelCorreo() {
        CodigoCorreoService servicio = servicio();
        String id = servicio.enviar(Motivo.REGISTRO, EMAIL, null, "fr");
        String codigo = servicio.codigoPendiente(id);

        verify(cliente).sendAsync(any(), any());
        assertTrue(codigo.matches("\\d{6}"));
        assertDoesNotThrow(() -> servicio.comprobar(Motivo.REGISTRO, EMAIL.toUpperCase(), id, codigo));
        servicio.consumir(id);
        assertThrows(OperacionNoPermitida.class, () -> servicio.comprobar(Motivo.REGISTRO, EMAIL, id, codigo));
    }

    @Test
    void noSirveParaOtroMotivoNiTrasCincoFallos() {
        CodigoCorreoService servicio = servicio();
        String id = servicio.enviar(Motivo.REGISTRO, EMAIL, null, "es");
        String codigo = servicio.codigoPendiente(id);

        assertThrows(OperacionNoPermitida.class, () -> servicio.comprobar(Motivo.RECUPERAR, EMAIL, id, codigo));
        for (int i = 0; i < 5; i++) {
            assertThrows(OperacionNoPermitida.class, () -> servicio.comprobar(Motivo.REGISTRO, EMAIL, id, "x"));
        }
        assertThrows(OperacionNoPermitida.class, () -> servicio.comprobar(Motivo.REGISTRO, EMAIL, id, codigo));
    }

    @Test
    void quienSoloConoceElCorreoNoAnulaElCodigoDeOtro() {
        CodigoCorreoService servicio = servicio();
        String mio = servicio.enviar(Motivo.RECUPERAR, EMAIL, "ana", null);
        String codigo = servicio.codigoPendiente(mio);
        servicio.enviar(Motivo.RECUPERAR, EMAIL, "ana", "xx");

        for (int i = 0; i < 10; i++) {
            assertThrows(OperacionNoPermitida.class, () -> servicio.comprobar(Motivo.RECUPERAR, EMAIL, "otro", "000000"));
        }
        assertDoesNotThrow(() -> servicio.comprobar(Motivo.RECUPERAR, EMAIL, mio, codigo));
    }

    @Test
    void caducaALosDiezMinutos() {
        CodigoCorreoService servicio = servicio();
        String id = servicio.enviar(Motivo.RECUPERAR, EMAIL, "ana", "en");
        String codigo = servicio.codigoPendiente(id);
        Instant despues = reloj.instant().plus(Duration.ofMinutes(11));
        when(reloj.instant()).thenReturn(despues);

        assertThrows(OperacionNoPermitida.class, () -> servicio.comprobar(Motivo.RECUPERAR, EMAIL, id, codigo));
    }
}
