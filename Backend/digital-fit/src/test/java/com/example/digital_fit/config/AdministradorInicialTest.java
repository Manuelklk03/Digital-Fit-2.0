package com.example.digital_fit.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.Rol;
import com.example.digital_fit.repository.Auth.UsuarioRepository;

class AdministradorInicialTest {

    private static final String PASSWORD_VALIDA = "contrasena-de-prueba-123";

    private UsuarioRepository repositorio;
    private PasswordEncoder codificador;

    @BeforeEach
    void preparar() {
        repositorio = mock(UsuarioRepository.class);
        codificador = new BCryptPasswordEncoder();
    }

    private AdministradorInicial con(String usuario, String correo, String password) {
        return new AdministradorInicial(repositorio, codificador, usuario, correo, password);
    }

    @Test
    void sinVariablesNoHaceNadaNiConsultaLaBaseDeDatos() {
        con("", "", "").run(null);

        verifyNoInteractions(repositorio);
    }

    @Test
    void configuracionIncompletaFallaAlArrancar() {
        assertThrows(IllegalStateException.class, () -> con("jefe", "", PASSWORD_VALIDA).run(null));
        assertThrows(IllegalStateException.class, () -> con("", "jefe@example.test", PASSWORD_VALIDA).run(null));
        assertThrows(IllegalStateException.class, () -> con("jefe", "jefe@example.test", "").run(null));

        verifyNoInteractions(repositorio);
    }

    @Test
    void passwordCortaFallaAlArrancarSinGuardarNada() {
        var corta = "a".repeat(AdministradorInicial.LONGITUD_MINIMA_PASSWORD - 1);

        assertThrows(IllegalStateException.class, () -> con("jefe", "jefe@example.test", corta).run(null));

        verify(repositorio, never()).save(any());
    }

    @Test
    void siElUsuarioYaExisteNoSeModificaNada() {
        when(repositorio.findByUsername("jefe")).thenReturn(Optional.of(new Usuario()));

        con("jefe", "jefe@example.test", PASSWORD_VALIDA).run(null);

        verify(repositorio, never()).save(any());
    }

    @Test
    void siElCorreoYaEsDeOtraCuentaFallaAlArrancar() {
        when(repositorio.findByUsername("jefe")).thenReturn(Optional.empty());
        when(repositorio.findByEmail("jefe@example.test")).thenReturn(Optional.of(new Usuario()));

        assertThrows(IllegalStateException.class, () -> con("jefe", "jefe@example.test", PASSWORD_VALIDA).run(null));

        verify(repositorio, never()).save(any());
    }

    @Test
    void creaElAdministradorConRolAdminYContrasenaCodificada() {
        when(repositorio.findByUsername("jefe")).thenReturn(Optional.empty());
        when(repositorio.findByEmail("jefe@example.test")).thenReturn(Optional.empty());

        con(" jefe ", " jefe@example.test ", PASSWORD_VALIDA).run(null);

        var captor = ArgumentCaptor.forClass(Usuario.class);
        verify(repositorio).save(captor.capture());
        var guardado = captor.getValue();
        assertEquals("jefe", guardado.getUsername());
        assertEquals("jefe@example.test", guardado.getEmail());
        assertEquals(Rol.ADMIN, guardado.getRol());
        assertNotEquals(PASSWORD_VALIDA, guardado.getPassword());
        assertEquals(true, codificador.matches(PASSWORD_VALIDA, guardado.getPassword()));
    }
}
