package com.example.digital_fit.config.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import com.example.digital_fit.exception.OperacionNoPermitida;

import tools.jackson.databind.ObjectMapper;

class LoginCaptchaTest {

    private final TurnstileService turnstile = mock(TurnstileService.class);
    private final LoginRateLimitingFilter filtro =
            new LoginRateLimitingFilter(mock(LoginRateLimiterService.class), new ObjectMapper(), turnstile);

    private MockHttpServletRequest acceso(String token) {
        MockHttpServletRequest peticion = new MockHttpServletRequest("POST", "/api/auth/login");
        peticion.setServletPath("/api/auth/login");
        peticion.setParameter("turnstile", token);
        return peticion;
    }

    @Test
    void sinCaptchaValidoNoLlegaAComprobarLaContrasena() throws Exception {
        doThrow(new OperacionNoPermitida("captcha")).when(turnstile).verificar("malo");
        MockHttpServletResponse respuesta = new MockHttpServletResponse();
        MockFilterChain cadena = new MockFilterChain();

        filtro.doFilter(acceso("malo"), respuesta, cadena);

        assertEquals(400, respuesta.getStatus());
        assertNull(cadena.getRequest());
    }

    @Test
    void conCaptchaValidoSigueElAcceso() throws Exception {
        MockFilterChain cadena = new MockFilterChain();

        filtro.doFilter(acceso("bueno"), new MockHttpServletResponse(), cadena);

        assertNotNull(cadena.getRequest());
    }
}
