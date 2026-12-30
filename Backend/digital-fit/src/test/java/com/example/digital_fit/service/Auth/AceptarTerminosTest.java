package com.example.digital_fit.service.Auth;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.Rol;
import com.example.digital_fit.repository.Auth.UsuarioRepository;

class AceptarTerminosTest {

    @Test
    void unaCuentaAntiguaLosAceptaUnaSolaVez() {
        UsuarioRepository usuarios = mock(UsuarioRepository.class);
        Usuario ana = Usuario.builder().username("ana").rol(Rol.USER).build();
        when(usuarios.findByUsername("ana")).thenReturn(Optional.of(ana));
        AuthService servicio = new AuthService(usuarios, mock(PasswordEncoder.class));

        servicio.aceptarTerminos("ana");
        var primera = ana.getTerminosAceptados();
        servicio.aceptarTerminos("ana");

        assertNotNull(primera);
        assertTrue(servicio.obtenerSesion("ana").isTerminosAceptados());
        assertTrue(primera.equals(ana.getTerminosAceptados()));
        verify(usuarios, times(1)).save(ana);
    }
}
