package com.example.digital_fit.config.security;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.servlet.HandlerInterceptor;

import com.example.digital_fit.exception.DemasiadasPeticionesException;

class LimiteEscrituraConfigTest {

    private final HandlerInterceptor interceptor = new LimiteEscrituraConfig().interceptor();

    private boolean pedir(String metodo, String usuario) throws Exception {
        MockHttpServletRequest peticion = new MockHttpServletRequest(metodo, "/api/mis-sitios");
        if (usuario != null) {
            peticion.setUserPrincipal(() -> usuario);
        }
        return interceptor.preHandle(peticion, new MockHttpServletResponse(), new Object());
    }

    @Test
    void cortaLasEscriturasDeUnUsuarioSinAfectarALecturasNiAOtros() throws Exception {
        for (int i = 0; i < LimiteEscrituraConfig.ESCRITURAS_POR_MINUTO; i++) {
            assertTrue(pedir("POST", "ana"));
        }
        assertThrows(DemasiadasPeticionesException.class, () -> pedir("DELETE", "ana"));
        assertTrue(pedir("GET", "ana"));
        assertTrue(pedir("POST", "luis"));
        assertTrue(pedir("POST", null));
    }
}
