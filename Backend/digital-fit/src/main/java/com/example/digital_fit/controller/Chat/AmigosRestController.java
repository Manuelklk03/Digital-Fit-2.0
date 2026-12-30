package com.example.digital_fit.controller.Chat;

import java.security.Principal;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.digital_fit.dto.Chat.AmigosDTO;
import com.example.digital_fit.dto.Chat.SolicitudAmistadDTO;
import com.example.digital_fit.service.Chat.AmistadService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/amigos")
@RequiredArgsConstructor
public class AmigosRestController {

    private final AmistadService amistades;

    @GetMapping
    public AmigosDTO listar(Principal yo) {
        return amistades.listar(yo.getName());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void pedir(@Valid @RequestBody SolicitudAmistadDTO dto, Principal yo) {
        amistades.pedir(yo.getName(), dto);
    }

    @PutMapping("/{usuarioId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void aceptar(@PathVariable Long usuarioId, Principal yo) {
        amistades.aceptar(yo.getName(), usuarioId);
    }

    @DeleteMapping("/{usuarioId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void quitar(@PathVariable Long usuarioId, Principal yo) {
        amistades.quitar(yo.getName(), usuarioId);
    }
}
