package com.example.digital_fit.controller.Auth;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.digital_fit.dto.Admin.BloqueoDTO;
import com.example.digital_fit.dto.Admin.UsuarioAdminDTO;
import com.example.digital_fit.service.Auth.ModeracionUsuariosService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/usuarios")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class ModeracionUsuariosRestController {

    private final ModeracionUsuariosService moderacion;

    @GetMapping
    public List<UsuarioAdminDTO> buscar(@RequestParam(required = false) String q) {
        return moderacion.buscar(q);
    }

    @PutMapping("/{id}/bloqueo")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void bloquear(@PathVariable Long id, @RequestBody BloqueoDTO dto) {
        moderacion.bloquear(id, dto.bloqueado());
    }

    @DeleteMapping("/{id}/foto")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void quitarFoto(@PathVariable Long id) {
        moderacion.quitarFoto(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id) {
        moderacion.eliminar(id);
    }
}
