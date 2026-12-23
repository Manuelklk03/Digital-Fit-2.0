package com.example.digital_fit.config.security;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

import com.example.digital_fit.exception.OperacionNoPermitida;

class CaptchaServiceTest {

    private final CaptchaService captcha = new CaptchaService(8);

    private String resolver(CaptchaService.Reto reto, boolean bien) {
        for (long n = 0;; n++) {
            if ((CaptchaService.cerosIniciales(reto.reto() + ":" + n) >= reto.bits()) == bien) {
                return reto.reto() + ":" + reto.firma() + ":" + n;
            }
        }
    }

    @Test
    void aceptaLaSolucionUnaSolaVez() {
        String respuesta = resolver(captcha.nuevoReto(), true);

        assertDoesNotThrow(() -> captcha.verificar(respuesta));
        assertThrows(OperacionNoPermitida.class, () -> captcha.verificar(respuesta));
    }

    @Test
    void rechazaSinTrabajoSinFirmaOVacio() {
        String sinTrabajo = resolver(captcha.nuevoReto(), false);
        String deOtroServidor = resolver(new CaptchaService(8).nuevoReto(), true);

        assertThrows(OperacionNoPermitida.class, () -> captcha.verificar(sinTrabajo));
        assertThrows(OperacionNoPermitida.class, () -> captcha.verificar(deOtroServidor));
        assertThrows(OperacionNoPermitida.class, () -> captcha.verificar(null));
    }
}
