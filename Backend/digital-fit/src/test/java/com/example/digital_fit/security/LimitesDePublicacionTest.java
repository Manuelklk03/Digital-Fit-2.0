package com.example.digital_fit.security;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;

import java.net.http.HttpClient;
import java.util.concurrent.Semaphore;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import com.example.digital_fit.config.security.LoginRateLimiterService;
import com.example.digital_fit.service.Explorar.GeocodificacionService;

class LimitesDePublicacionTest {

    @Test
    void entrarConUnaCuentaPropiaNoBorraLosFallosDeLaIp() {
        LoginRateLimiterService limitador = new LoginRateLimiterService(5, 3, 60);
        limitador.recordFailure("10.0.0.1", "ajena");
        limitador.recordFailure("10.0.0.1", "otra");

        limitador.recordSuccess("10.0.0.1", "propia");
        limitador.recordFailure("10.0.0.1", "tercera");

        assertTrue(limitador.isBlocked("10.0.0.1", null));
    }

    @Test
    void losNombresInventadosNoCrecenSinTopeYLosBloqueosSeConservan() {
        LoginRateLimiterService limitador = new LoginRateLimiterService(1, 100_000, 60);
        limitador.recordFailure("10.0.0.2", "bloqueada");
        limitador.recordFailure("10.0.0.2", "bloqueada");

        for (int i = 0; i < 10_050; i++) {
            limitador.recordFailure("10.0.0.2", "inventado" + i);
        }

        assertTrue(limitador.isBlocked("10.0.0.3", "bloqueada"));
        assertFalse(limitador.isBlocked("10.0.0.3", "inventado0"));
    }

    @Test
    void sinCupoLaGeocodificacionNoLlamaFuera() {
        HttpClient cliente = mock(HttpClient.class);
        GeocodificacionService servicio = new GeocodificacionService(cliente);
        ReflectionTestUtils.setField(servicio, "cupoExterno", new Semaphore(0));

        assertTrue(servicio.buscar("Calle Colón").isEmpty());
        assertNull(servicio.reversa(39.47, -0.37));
        verifyNoInteractions(cliente);
    }
}
