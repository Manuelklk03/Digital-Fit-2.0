package com.example.digital_fit.config.security;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.example.digital_fit.exception.OperacionNoPermitida;

import tools.jackson.databind.ObjectMapper;

/** Captcha visible de Cloudflare en el registro. Solo actúa si están las dos claves en el entorno. */
@Service
public class TurnstileService {

    private static final URI VERIFICACION = URI.create("https://challenges.cloudflare.com/turnstile/v0/siteverify");

    private final String claveSitio;
    private final String secreto;
    private final HttpClient cliente;

    @Autowired
    public TurnstileService(@Value("${TURNSTILE_SITE_KEY:}") String claveSitio,
            @Value("${TURNSTILE_SECRET:}") String secreto) {
        this(claveSitio, secreto, HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build());
    }

    TurnstileService(String claveSitio, String secreto, HttpClient cliente) {
        this.claveSitio = claveSitio.trim();
        this.secreto = secreto.trim();
        this.cliente = cliente;
    }

    /** Clave pública del widget, o {@code null} si no está configurado. */
    public String claveSitio() {
        return activo() ? claveSitio : null;
    }

    public void verificar(String token) {
        if (!activo()) {
            return;
        }
        if (token == null || token.isBlank() || token.length() > 2048 || !aceptado(token)) {
            throw new OperacionNoPermitida("La comprobación anti-robots ha fallado. Vuelve a intentarlo.");
        }
    }

    private boolean activo() {
        return !claveSitio.isEmpty() && !secreto.isEmpty();
    }

    private boolean aceptado(String token) {
        HttpRequest peticion = HttpRequest.newBuilder(VERIFICACION)
                .timeout(Duration.ofSeconds(8))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString("secret=" + codificar(secreto) + "&response=" + codificar(token)))
                .build();
        try {
            HttpResponse<String> respuesta = cliente.send(peticion, HttpResponse.BodyHandlers.ofString());
            return new ObjectMapper().readTree(respuesta.body()).path("success").asBoolean(false);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        } catch (Exception e) {
            return false;
        }
    }

    private static String codificar(String valor) {
        return URLEncoder.encode(valor, StandardCharsets.UTF_8);
    }
}
