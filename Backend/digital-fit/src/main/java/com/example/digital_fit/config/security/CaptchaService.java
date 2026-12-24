package com.example.digital_fit.config.security;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.example.digital_fit.exception.OperacionNoPermitida;

/**
 * Prueba de trabajo para el registro, sin servicios externos: el navegador busca un número que, con el reto firmado,
 * dé un SHA-256 que empiece por varios bits a cero. Encarece las altas automáticas; no las hace imposibles.
 */
@Service
public class CaptchaService {

    private static final long VALIDEZ_MS = 5 * 60 * 1000L;

    private final byte[] clave = new byte[32];
    private final SecureRandom azar = new SecureRandom();
    /** Retos ya gastados, hasta que caducan. */
    private final Map<String, Long> usados = new ConcurrentHashMap<>();
    private final int bits;

    public CaptchaService(@Value("${app.captcha.bits:15}") int bits) {
        this.bits = bits;
        azar.nextBytes(clave);
    }

    public Reto nuevoReto() {
        byte[] nonce = new byte[12];
        azar.nextBytes(nonce);
        String reto = (System.currentTimeMillis() + VALIDEZ_MS) + "." + HexFormat.of().formatHex(nonce);
        return new Reto(reto, firmar(reto), bits, null, false);
    }

    /** @param respuesta {@code reto:firma:numero} */
    public void verificar(String respuesta) {
        String[] partes = respuesta == null ? new String[0] : respuesta.split(":");
        if (partes.length != 3 || partes[2].length() > 20
                || !MessageDigest.isEqual(firmar(partes[0]).getBytes(StandardCharsets.UTF_8),
                        partes[1].getBytes(StandardCharsets.UTF_8))) {
            throw rechazo();
        }
        long ahora = System.currentTimeMillis();
        long caduca = Long.parseLong(partes[0].substring(0, partes[0].indexOf('.')));
        if (caduca < ahora || cerosIniciales(partes[0] + ":" + partes[2]) < bits) {
            throw rechazo();
        }
        usados.values().removeIf(fin -> fin < ahora);
        if (usados.putIfAbsent(partes[0], caduca) != null) {
            throw rechazo();
        }
    }

    static int cerosIniciales(String texto) {
        try {
            byte[] huella = MessageDigest.getInstance("SHA-256").digest(texto.getBytes(StandardCharsets.UTF_8));
            int ceros = 0;
            for (byte octeto : huella) {
                if (octeto != 0) {
                    return ceros + Integer.numberOfLeadingZeros(octeto & 0xff) - 24;
                }
                ceros += 8;
            }
            return ceros;
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private String firmar(String reto) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(clave, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(reto.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private static OperacionNoPermitida rechazo() {
        return new OperacionNoPermitida("La comprobación anti-robots ha fallado. Vuelve a intentarlo.");
    }

    public record Reto(String reto, String firma, int bits, String turnstile, boolean correo) {
        public Reto conOpciones(String claveSitio, boolean conCorreo) {
            return new Reto(reto, firma, bits, claveSitio, conCorreo);
        }
    }
}
