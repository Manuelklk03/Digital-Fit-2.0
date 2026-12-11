package com.example.digital_fit.config.security;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

import com.example.digital_fit.exception.DemasiadasPeticionesException;

class RateLimiterAccionUsuarioServiceTest {

    private static final class MutableClock extends Clock {
        private Instant ahora;

        MutableClock(Instant inicial) {
            this.ahora = inicial;
        }

        void avanzarSegundos(long segundos) {
            this.ahora = this.ahora.plusSeconds(segundos);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return ahora;
        }
    }

    @Test
    void bloqueaAlSuperarMaximoEnVentanaYAislaPorUsuarioYAccion() {
        MutableClock clock = new MutableClock(Instant.parse("2026-12-11T10:00:00Z"));
        RateLimiterAccionUsuarioService limiter = new RateLimiterAccionUsuarioService(clock);

        assertDoesNotThrow(() -> limiter.verificarYRegistrar("AVISOS_CREAR", "usuario1", 2, 60, "Límite"));
        clock.avanzarSegundos(10);
        assertDoesNotThrow(() -> limiter.verificarYRegistrar("AVISOS_CREAR", "usuario1", 2, 60, "Límite"));

        DemasiadasPeticionesException ex = assertThrows(DemasiadasPeticionesException.class,
                () -> limiter.verificarYRegistrar("AVISOS_CREAR", "usuario1", 2, 60, "Límite alcanzado"));
        assertTrue(ex.getRetryAfterSeconds() >= 50 && ex.getRetryAfterSeconds() <= 51);
        assertEquals("Límite alcanzado", ex.getMessage());

        // Otro usuario u otra acción no quedan bloqueados
        assertDoesNotThrow(() -> limiter.verificarYRegistrar("AVISOS_CREAR", "usuario2", 2, 60, "Límite"));
        assertDoesNotThrow(() -> limiter.verificarYRegistrar("MIS_SITIOS_ESCRITURA", "usuario1", 2, 60, "Límite"));

        // Al expirar la ventana desde el primer intento se recupera el cupo
        clock.avanzarSegundos(50);
        assertDoesNotThrow(() -> limiter.verificarYRegistrar("AVISOS_CREAR", "usuario1", 2, 60, "Límite"));
    }

    @Test
    void purgaLasClavesDeUsuariosInactivos() {
        MutableClock reloj = new MutableClock(Instant.parse("2026-12-11T10:00:00Z"));
        RateLimiterAccionUsuarioService servicio = new RateLimiterAccionUsuarioService(reloj);

        for (int i = 0; i < 255; i++) {
            servicio.verificarYRegistrar("AVISO", "usuario" + i, 5, 60, "limite");
        }
        assertEquals(255, servicio.clavesActivas());

        reloj.avanzarSegundos(2 * 3600L);
        servicio.verificarYRegistrar("AVISO", "usuario-nuevo", 5, 60, "limite");

        assertEquals(1, servicio.clavesActivas());
    }
}
