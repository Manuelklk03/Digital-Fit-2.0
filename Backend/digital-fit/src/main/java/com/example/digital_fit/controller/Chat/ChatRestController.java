package com.example.digital_fit.controller.Chat;

import java.security.Principal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.digital_fit.dto.Chat.MensajeChatDTO;
import com.example.digital_fit.dto.Chat.NuevoMensajeDTO;
import com.example.digital_fit.service.Chat.ChatService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/chat/mensajes")
@RequiredArgsConstructor
public class ChatRestController {

    private final ChatService chat;

    @GetMapping
    public List<MensajeChatDTO> listar(Principal yo) {
        return chat.listar(yo.getName());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MensajeChatDTO enviar(@Valid @RequestBody NuevoMensajeDTO dto, Principal yo) {
        return chat.enviar(yo.getName(), dto.texto());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@PathVariable Long id, Principal yo) {
        chat.borrar(yo.getName(), id);
    }

    @PostMapping("/{id}/denuncia")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void denunciar(@PathVariable Long id, Principal yo) {
        chat.denunciar(yo.getName(), id);
    }
}
