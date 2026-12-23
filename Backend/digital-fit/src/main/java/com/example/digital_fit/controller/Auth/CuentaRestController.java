package com.example.digital_fit.controller.Auth;

import java.security.Principal;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.userdetails.User;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.digital_fit.dto.Auth.ActualizarPerfilDTO;
import com.example.digital_fit.dto.Auth.BorrarCuentaDTO;
import com.example.digital_fit.dto.Auth.CambiarPasswordDTO;
import com.example.digital_fit.service.Auth.CuentaService;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/cuenta")
@RequiredArgsConstructor
public class CuentaRestController {

    private final CuentaService cuentaService;
    private final SessionRegistry sesiones;

    @PutMapping("/perfil")
    public ResponseEntity<Void> perfil(@Valid @RequestBody ActualizarPerfilDTO dto, Principal yo) {
        cuentaService.actualizarPerfil(yo.getName(), dto);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/password")
    public ResponseEntity<Void> password(@Valid @RequestBody CambiarPasswordDTO dto, Principal yo,
            HttpServletRequest request) {
        cuentaService.cambiarPassword(yo.getName(), dto.getActual(), dto.getNueva());
        cerrarOtrasSesiones(yo.getName(), request.getSession().getId());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping
    public ResponseEntity<Void> borrar(@Valid @RequestBody BorrarCuentaDTO dto, Principal yo,
            HttpServletRequest request) throws ServletException {
        cuentaService.borrar(yo.getName(), dto.getPassword());
        cerrarOtrasSesiones(yo.getName(), null);
        request.logout();
        return ResponseEntity.noContent().build();
    }

    /** Sin esto, una sesión abierta en otro dispositivo seguiría dentro tras cambiar la clave o borrar la cuenta. */
    private void cerrarOtrasSesiones(String username, String actual) {
        sesiones.getAllSessions(new User(username, "", java.util.List.of()), false).stream()
                .filter(s -> !s.getSessionId().equals(actual))
                .forEach(s -> s.expireNow());
    }
}
