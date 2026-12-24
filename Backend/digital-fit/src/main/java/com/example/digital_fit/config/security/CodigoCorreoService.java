package com.example.digital_fit.config.security;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.example.digital_fit.exception.OperacionNoPermitida;

import tools.jackson.databind.ObjectMapper;

/**
 * Códigos de un solo uso enviados por correo con Brevo. Solo actúa si están la clave y el remitente en el entorno.
 * Los códigos viven en memoria: un reinicio los borra y el usuario pide otro.
 */
@Service
public class CodigoCorreoService {

    public enum Motivo {
        REGISTRO, RECUPERAR
    }

    private static final Logger log = LoggerFactory.getLogger(CodigoCorreoService.class);
    private static final URI ENVIO = URI.create("https://api.brevo.com/v3/smtp/email");
    private static final Duration VALIDEZ = Duration.ofMinutes(10);
    private static final int INTENTOS = 5;

    private record Pendiente(String codigo, Instant caduca, int fallos) {
    }

    private final Map<String, Pendiente> pendientes = new ConcurrentHashMap<>();
    private final SecureRandom azar = new SecureRandom();
    private final String clave;
    private final String remitente;
    private final HttpClient cliente;
    private final Clock reloj;

    @Autowired
    public CodigoCorreoService(@Value("${BREVO_API_KEY:}") String clave,
            @Value("${CORREO_REMITENTE:}") String remitente) {
        this(clave, remitente, HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build(),
                Clock.systemUTC());
    }

    CodigoCorreoService(String clave, String remitente, HttpClient cliente, Clock reloj) {
        this.clave = clave.trim();
        this.remitente = remitente.trim();
        this.cliente = cliente;
        this.reloj = reloj;
    }

    public boolean activo() {
        return !clave.isEmpty() && !remitente.isEmpty();
    }

    /** Genera un código nuevo (anula el anterior) y lo envía sin esperar la respuesta. */
    public void enviar(Motivo motivo, String email, String usuario) {
        Instant ahora = reloj.instant();
        pendientes.values().removeIf(p -> p.caduca().isBefore(ahora));
        String codigo = String.format("%06d", azar.nextInt(1_000_000));
        pendientes.put(indice(motivo, email), new Pendiente(codigo, ahora.plus(VALIDEZ), 0));

        String asunto = motivo == Motivo.REGISTRO ? "Tu código para crear la cuenta" : "Tu código para cambiar la contraseña";
        String texto = "Tu código de Digital-FIT es " + codigo + ". Caduca en 10 minutos."
                + (usuario == null ? "" : "\nTu nombre de usuario es " + usuario + ".")
                + "\nSi no lo has pedido, ignora este correo.";
        String cuerpo = new ObjectMapper().writeValueAsString(Map.of(
                "sender", Map.of("name", "Digital-FIT", "email", remitente),
                "to", List.of(Map.of("email", email)),
                "subject", asunto,
                "textContent", texto));
        HttpRequest peticion = HttpRequest.newBuilder(ENVIO)
                .timeout(Duration.ofSeconds(10))
                .header("api-key", clave)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(cuerpo))
                .build();
        cliente.sendAsync(peticion, HttpResponse.BodyHandlers.discarding()).whenComplete((respuesta, error) -> {
            if (error != null) {
                log.warn("No se pudo enviar el código: {}", error.getClass().getSimpleName());
            } else if (respuesta.statusCode() >= 300) {
                log.warn("Brevo rechazó el envío: estado {}", respuesta.statusCode());
            }
        });
    }

    /** Lanza si no coincide. No lo gasta: eso lo hace {@link #consumir} cuando la operación termina bien. */
    public void comprobar(Motivo motivo, String email, String codigo) {
        boolean[] valido = new boolean[1];
        pendientes.computeIfPresent(indice(motivo, email), (k, p) -> {
            if (p.caduca().isBefore(reloj.instant())) {
                return null;
            }
            if (codigo != null && p.codigo().equals(codigo.trim())) {
                valido[0] = true;
                return p;
            }
            return p.fallos() + 1 >= INTENTOS ? null : new Pendiente(p.codigo(), p.caduca(), p.fallos() + 1);
        });
        if (!valido[0]) {
            throw new OperacionNoPermitida("El código no es correcto o ha caducado.");
        }
    }

    public void consumir(Motivo motivo, String email) {
        pendientes.remove(indice(motivo, email));
    }

    String codigoPendiente(Motivo motivo, String email) {
        Pendiente p = pendientes.get(indice(motivo, email));
        return p == null ? null : p.codigo();
    }

    private static String indice(Motivo motivo, String email) {
        return motivo + ":" + email.trim().toLowerCase(Locale.ROOT);
    }
}
