package com.example.digital_fit.controller.Auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.session.SessionInformation;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.example.digital_fit.config.security.CaptchaService;
import com.example.digital_fit.config.security.CodigoCorreoService;
import com.example.digital_fit.config.security.CodigoCorreoService.Motivo;
import com.example.digital_fit.config.security.RateLimiterAccionUsuarioService;
import com.example.digital_fit.config.security.TurnstileService;
import com.example.digital_fit.dto.Auth.PedirCodigoDTO;
import com.example.digital_fit.dto.Auth.RestablecerDTO;
import com.example.digital_fit.dto.Auth.UsuarioDTO;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.service.Auth.AuthService;
import com.example.digital_fit.service.Auth.CuentaService;
import com.example.digital_fit.repository.Explorar.MiSitioOsmRepository;

class AuthControllerCodigoTest {

    private final AuthService auth = mock(AuthService.class);
    private final CodigoCorreoService correo = mock(CodigoCorreoService.class);
    private final CuentaService cuentas = mock(CuentaService.class);
    private final SessionRegistry sesiones = mock(SessionRegistry.class);
    private final AuthController controlador = new AuthController(auth, new RateLimiterAccionUsuarioService(),
            mock(CaptchaService.class), mock(TurnstileService.class), correo, cuentas, sesiones);

    private static PedirCodigoDTO pedir(String email, Motivo motivo) {
        PedirCodigoDTO dto = new PedirCodigoDTO();
        dto.setEmail(email);
        dto.setMotivo(motivo);
        return dto;
    }

    @Test
    void sinCorreoConfiguradoNoHayCodigos() {
        assertEquals(404, controlador.codigo(pedir("a@b.invalid", Motivo.REGISTRO)).getStatusCode().value());
    }

    @Test
    void recuperarSoloEnviaSiExisteLaCuentaPeroRespondeIgual() {
        when(correo.activo()).thenReturn(true);
        when(correo.enviar(any(), anyString(), any(), any())).thenReturn("id");
        when(cuentas.buscarPorEmail("ana@b.invalid"))
                .thenReturn(Optional.of(Usuario.builder().username("ana").email("ana@b.invalid").build()));
        when(cuentas.buscarPorEmail("nadie@b.invalid")).thenReturn(Optional.empty());

        assertEquals(200, controlador.codigo(pedir("ana@b.invalid", Motivo.RECUPERAR)).getStatusCode().value());
        assertEquals(200, controlador.codigo(pedir("nadie@b.invalid", Motivo.RECUPERAR)).getStatusCode().value());
        assertEquals(200, controlador.codigo(pedir("nuevo@b.invalid", Motivo.REGISTRO)).getStatusCode().value());

        verify(correo).enviar(Motivo.RECUPERAR, "ana@b.invalid", "ana", null);
        verify(correo, never()).enviar(Motivo.RECUPERAR, "nadie@b.invalid", null, null);
        verify(correo).enviar(Motivo.REGISTRO, "nuevo@b.invalid", null, null);
    }

    @Test
    void elRegistroComprueba_yGastaElCodigo() {
        when(correo.activo()).thenReturn(true);
        UsuarioDTO dto = new UsuarioDTO();
        dto.setEmail("ana@b.invalid");
        dto.setCodigo("123456");
        dto.setSolicitud("id");

        controlador.registrar(dto, org.mockito.Mockito.mock(jakarta.servlet.http.HttpServletRequest.class, org.mockito.Mockito.RETURNS_DEEP_STUBS));

        verify(correo).comprobar(Motivo.REGISTRO, "ana@b.invalid", "id", "123456");
        verify(correo).consumir("id");
    }

    @Test
    void restablecerCambiaLaClaveYCierraLasSesiones() {
        SessionInformation sesion = mock(SessionInformation.class);
        when(cuentas.restablecerPassword("ana@b.invalid", "nueva-clave")).thenReturn("ana");
        when(sesiones.getAllSessions(any(), org.mockito.ArgumentMatchers.eq(false))).thenReturn(List.of(sesion));
        RestablecerDTO dto = new RestablecerDTO();
        dto.setEmail("ana@b.invalid");
        dto.setCodigo("123456");
        dto.setPassword("nueva-clave");
        dto.setSolicitud("id");

        controlador.restablecer(dto);

        verify(sesion).expireNow();
        verify(correo).consumir("id");
    }

    @Test
    void cuentaServiceSoloCambiaLaClaveDeUnaCuentaExistente() {
        UsuarioRepository repositorio = mock(UsuarioRepository.class);
        PasswordEncoder codificador = mock(PasswordEncoder.class);
        Usuario ana = Usuario.builder().username("ana").email("ana@b.invalid").build();
        when(repositorio.findFirstByEmailIgnoreCase("ana@b.invalid")).thenReturn(Optional.of(ana));
        when(codificador.encode(anyString())).thenReturn("cifrada");
        CuentaService servicio = new CuentaService(repositorio, codificador,
                new RateLimiterAccionUsuarioService(), mock(MiSitioOsmRepository.class));

        assertEquals("ana", servicio.restablecerPassword(" ana@b.invalid ", "nueva-clave"));
        assertEquals("cifrada", ana.getPassword());
        org.junit.jupiter.api.Assertions.assertThrows(OperacionNoPermitida.class,
                () -> servicio.restablecerPassword("otra@b.invalid", "nueva-clave"));
    }

    @Test
    void aceptarLosTerminosExigeSesion() {
        assertEquals(401, controlador.aceptarTerminos(null).getStatusCode().value());
        var sesion = org.springframework.security.authentication.UsernamePasswordAuthenticationToken
                .authenticated("ana", "", java.util.List.of());

        assertEquals(204, controlador.aceptarTerminos(sesion).getStatusCode().value());
        org.mockito.Mockito.verify(auth).aceptarTerminos("ana");
    }
}
