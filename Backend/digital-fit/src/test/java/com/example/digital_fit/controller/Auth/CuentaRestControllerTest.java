package com.example.digital_fit.controller.Auth;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.security.Principal;
import java.util.Date;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.core.session.SessionInformation;
import org.springframework.security.core.session.SessionRegistry;

import com.example.digital_fit.dto.Auth.ActualizarPerfilDTO;
import com.example.digital_fit.dto.Auth.BorrarCuentaDTO;
import com.example.digital_fit.dto.Auth.CambiarPasswordDTO;
import com.example.digital_fit.service.Auth.CuentaService;

class CuentaRestControllerTest {

    private final CuentaService servicio = mock(CuentaService.class);
    private final SessionRegistry sesiones = mock(SessionRegistry.class);
    private final CuentaRestController controlador = new CuentaRestController(servicio, sesiones);
    private final Principal yo = () -> "yo";
    private final MockHttpServletRequest peticion = new MockHttpServletRequest();
    private final SessionInformation actual = mock(SessionInformation.class);
    private final SessionInformation otra = mock(SessionInformation.class);

    @BeforeEach
    void preparar() {
        when(actual.getSessionId()).thenReturn(peticion.getSession().getId());
        when(otra.getSessionId()).thenReturn("otra");
        when(otra.getLastRequest()).thenReturn(new Date());
        when(sesiones.getAllSessions(any(), anyBoolean())).thenReturn(List.of(actual, otra));
    }

    @Test
    void guardaElPerfilDeQuienLlama() {
        ActualizarPerfilDTO dto = new ActualizarPerfilDTO();

        controlador.perfil(dto, yo);

        verify(servicio).actualizarPerfil("yo", dto);
    }

    @Test
    void alCambiarLaClaveCierraSoloLasOtrasSesiones() {
        CambiarPasswordDTO dto = new CambiarPasswordDTO();
        dto.setActual("a");
        dto.setNueva("b");

        controlador.password(dto, yo, peticion);

        verify(servicio).cambiarPassword("yo", "a", "b");
        verify(otra).expireNow();
        verify(actual, never()).expireNow();
    }

    @Test
    void alBorrarLaCuentaCierraTodasLasSesiones() throws Exception {
        BorrarCuentaDTO dto = new BorrarCuentaDTO();
        dto.setPassword("a");

        controlador.borrar(dto, yo, peticion);

        verify(servicio).borrar("yo", "a");
        verify(otra).expireNow();
        verify(actual).expireNow();
    }
}