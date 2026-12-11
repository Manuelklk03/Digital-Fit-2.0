package com.example.digital_fit.config.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.example.digital_fit.exception.DemasiadasPeticionesException;

/**
 * Servicio en memoria de limitación de frecuencia por usuario y tipo de acción.
 * Protege operaciones sensibles o costosas (creación de avisos, reportes de abuso
 * y escrituras en «Mis sitios» que consultan Overpass) antes de bloquear recursos compartidos.
 */
@Service
public class RateLimiterAccionUsuarioService {

    private final Clock clock;
    private final Map<String, Deque<Instant>> registros = new ConcurrentHashMap<>();
    private static final int PETICIONES_ENTRE_LIMPIEZAS = 256;
    private static final Duration INACTIVIDAD_MAXIMA = Duration.ofHours(1);
    private final AtomicInteger contador = new AtomicInteger();

    @Autowired
    public RateLimiterAccionUsuarioService() {
        this(Clock.systemUTC());
    }

    public RateLimiterAccionUsuarioService(Clock clock) {
        this.clock = clock != null ? clock : Clock.systemUTC();
    }

    /**
     * Comprueba y registra una petición dentro de una ventana deslizante para {@code accion} y {@code username}.
     * Si el usuario supera {@code maxPeticiones} en {@code ventanaSegundos}, lanza
     * {@link DemasiadasPeticionesException} con {@code Retry-After} calculado sin registrar el intento rechazado.
     */
    public void verificarYRegistrar(
            String accion,
            String username,
            int maxPeticiones,
            int ventanaSegundos,
            String mensajeLimite) {

        if (!StringUtils.hasText(accion) || !StringUtils.hasText(username)
                || maxPeticiones <= 0 || ventanaSegundos <= 0) {
            return;
        }

        String clave = accion.trim().toUpperCase(Locale.ROOT)
                + ":" + username.trim().toLowerCase(Locale.ROOT);
        Instant ahora = clock.instant();
        Duration ventana = Duration.ofSeconds(ventanaSegundos);
        Instant limiteInferior = ahora.minus(ventana);

        final long[] retryAfter = new long[1];
        registros.compute(clave, (k, existente) -> {
            Deque<Instant> cola = (existente != null) ? existente : new ArrayDeque<>();
            while (!cola.isEmpty() && !cola.peekFirst().isAfter(limiteInferior)) {
                cola.pollFirst();
            }
            if (cola.size() >= maxPeticiones) {
                Instant masAntigua = cola.peekFirst();
                long restantes = Duration.between(ahora, masAntigua.plus(ventana)).getSeconds() + 1L;
                retryAfter[0] = Math.max(1L, restantes);
                return cola;
            }
            cola.addLast(ahora);
            return cola;
        });

        if (contador.incrementAndGet() % PETICIONES_ENTRE_LIMPIEZAS == 0) {
            purgarInactivos(ahora);
        }

        if (retryAfter[0] > 0) {
            throw new DemasiadasPeticionesException(mensajeLimite, retryAfter[0]);
        }
    }

    /** Elimina las claves sin actividad reciente para que el mapa no crezca con cada usuario y acción. */
    private void purgarInactivos(Instant ahora) {
        Instant corte = ahora.minus(INACTIVIDAD_MAXIMA);
        for (String clave : registros.keySet()) {
            registros.computeIfPresent(clave,
                    (k, cola) -> cola.isEmpty() || cola.peekLast().isBefore(corte) ? null : cola);
        }
    }

    int clavesActivas() {
        return registros.size();
    }

    /**
     * Limpia todos los contadores en memoria (útil para aislar pruebas).
     */
    public void resetAll() {
        registros.clear();
    }
}
