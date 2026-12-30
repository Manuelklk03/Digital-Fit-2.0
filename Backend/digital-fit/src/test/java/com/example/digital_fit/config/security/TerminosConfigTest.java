package com.example.digital_fit.config.security;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.security.Principal;
import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.repository.Auth.UsuarioRepository;

class TerminosConfigTest {

    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);

    @SuppressWarnings("unchecked")
    private boolean pasa(String metodo, String ruta, Instant aceptados) {
        ObjectProvider<UsuarioRepository> proveedor = mock(ObjectProvider.class);
        when(proveedor.getIfAvailable()).thenReturn(usuarios);
        Usuario ana = Usuario.builder().username("ana").terminosAceptados(aceptados).build();
        when(usuarios.findByUsername("ana")).thenReturn(Optional.of(ana));
        MockHttpServletRequest peticion = new MockHttpServletRequest(metodo, ruta);
        Principal principal = () -> "ana";
        peticion.setUserPrincipal(principal);
        try {
            return new TerminosConfig(proveedor).interceptor()
                    .preHandle(peticion, new MockHttpServletResponse(), new Object());
        } catch (OperacionNoPermitida e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    @Test
    void sinAceptarlosSoloSePuedeBorrarLaCuenta() {
        assertThrows(OperacionNoPermitida.class, () -> pasa("GET", "/api/chat/mensajes", null));
        assertThrows(OperacionNoPermitida.class, () -> pasa("PUT", "/api/cuenta/perfil", null));
        assertTrue(pasa("DELETE", "/api/cuenta", null));
        assertTrue(pasa("GET", "/api/chat/mensajes", Instant.now()));
    }
}
