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
import java.util.UUID;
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

    /** Asunto del alta, asunto de la recuperación, código, usuario y aviso final. */
    private static final Map<String, String[]> TEXTOS = Map.of(
            "es", new String[] { "Tu código para crear la cuenta", "Tu código para cambiar la contraseña",
                    "Tu código de Digital-FIT es %s. Caduca en 10 minutos.", "Tu nombre de usuario es %s.",
                    "Si no lo has pedido, ignora este correo." },
            "ca", new String[] { "El teu codi per a crear el compte", "El teu codi per a canviar la contrasenya",
                    "El teu codi de Digital-FIT és %s. Caduca en 10 minuts.", "El teu nom d'usuari és %s.",
                    "Si no l'has demanat, ignora este correu." },
            "en", new String[] { "Your code to create the account", "Your code to change the password",
                    "Your Digital-FIT code is %s. It expires in 10 minutes.", "Your username is %s.",
                    "If you did not ask for it, ignore this email." },
            "fr", new String[] { "Votre code pour créer le compte", "Votre code pour changer le mot de passe",
                    "Votre code Digital-FIT est %s. Il expire dans 10 minutes.", "Votre identifiant est %s.",
                    "Si vous ne l'avez pas demandé, ignorez cet e-mail." });

    private record Pendiente(String destino, String codigo, Instant caduca, int fallos) {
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

    /** Envía un código nuevo sin esperar la respuesta y devuelve el identificador que hay que presentar con él. */
    public String enviar(Motivo motivo, String email, String usuario, String idioma) {
        Instant ahora = reloj.instant();
        pendientes.values().removeIf(p -> p.caduca().isBefore(ahora));
        String codigo = String.format("%06d", azar.nextInt(1_000_000));
        String solicitud = UUID.randomUUID().toString();
        pendientes.put(solicitud, new Pendiente(indice(motivo, email), codigo, ahora.plus(VALIDEZ), 0));

        String[] t = TEXTOS.getOrDefault(idioma == null ? "es" : idioma, TEXTOS.get("es"));
        String asunto = t[motivo == Motivo.REGISTRO ? 0 : 1];
        String texto = String.format(t[2], codigo)
                + (usuario == null ? "" : "\n" + String.format(t[3], usuario))
                + "\n" + t[4];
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
        return solicitud;
    }

    /** Lanza si no coincide. No lo gasta: eso lo hace {@link #consumir} cuando la operación termina bien. */
    public void comprobar(Motivo motivo, String email, String solicitud, String codigo) {
        boolean[] valido = new boolean[1];
        String destino = indice(motivo, email);
        pendientes.computeIfPresent(solicitud == null ? "" : solicitud, (k, p) -> {
            if (p.caduca().isBefore(reloj.instant())) {
                return null;
            }
            if (!p.destino().equals(destino)) {
                return p;
            }
            if (codigo != null && p.codigo().equals(codigo.trim())) {
                valido[0] = true;
                return p;
            }
            return p.fallos() + 1 >= INTENTOS ? null : new Pendiente(p.destino(), p.codigo(), p.caduca(), p.fallos() + 1);
        });
        if (!valido[0]) {
            throw new OperacionNoPermitida("El código no es correcto o ha caducado.");
        }
    }

    public void consumir(String solicitud) {
        if (solicitud != null) {
            pendientes.remove(solicitud);
        }
    }

    String codigoPendiente(String solicitud) {
        Pendiente p = pendientes.get(solicitud);
        return p == null ? null : p.codigo();
    }

    private static String indice(Motivo motivo, String email) {
        return motivo + ":" + email.trim().toLowerCase(Locale.ROOT);
    }
}
