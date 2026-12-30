package com.example.digital_fit.controller.Chat;

import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import com.example.digital_fit.dto.Chat.AvisosChatDTO;
import java.security.Principal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.digital_fit.dto.Chat.MensajeChatDTO;
import com.example.digital_fit.dto.Chat.NuevoMensajeDTO;
import com.example.digital_fit.service.Chat.ChatService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
public class ChatPrivadoRestController {

    private final ChatService chat;

    @GetMapping("/api/chat/avisos")
    public AvisosChatDTO avisos(Principal yo) {
        return chat.avisos(yo.getName());
    }

    @PutMapping("/api/chat/avisos/general")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void activarGeneral(Principal yo) {
        chat.avisarDelGeneral(yo.getName(), true);
    }

    @DeleteMapping("/api/chat/avisos/general")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void desactivarGeneral(Principal yo) {
        chat.avisarDelGeneral(yo.getName(), false);
    }

    @PutMapping("/api/chat/avisos/silenciados/{amigoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void silenciar(@PathVariable Long amigoId, Principal yo) {
        chat.silenciar(yo.getName(), amigoId, true);
    }

    @DeleteMapping("/api/chat/avisos/silenciados/{amigoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void quitarSilencio(@PathVariable Long amigoId, Principal yo) {
        chat.silenciar(yo.getName(), amigoId, false);
    }

    @GetMapping("/api/chat/privados/{amigoId}")
    public List<MensajeChatDTO> listar(@PathVariable Long amigoId, Principal yo) {
        return chat.listarPrivados(yo.getName(), amigoId);
    }

    @PostMapping("/api/chat/privados/{amigoId}")
    @ResponseStatus(HttpStatus.CREATED)
    public MensajeChatDTO enviar(@PathVariable Long amigoId, @Valid @RequestBody NuevoMensajeDTO dto, Principal yo) {
        return chat.enviarPrivado(yo.getName(), amigoId, dto.texto());
    }

    @GetMapping("/api/admin/chat/denunciados")
    @PreAuthorize("hasRole('ADMIN')")
    public List<MensajeChatDTO> denunciados(Principal yo) {
        return chat.denunciados(yo.getName());
    }
}
