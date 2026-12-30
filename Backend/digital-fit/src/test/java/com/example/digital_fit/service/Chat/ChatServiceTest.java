package com.example.digital_fit.service.Chat;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.example.digital_fit.config.security.RateLimiterAccionUsuarioService;
import com.example.digital_fit.dto.Chat.SinLeerDTO;
import com.example.digital_fit.exception.DemasiadasPeticionesException;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Chat.Amistad;
import com.example.digital_fit.model.Chat.MensajeChat;
import com.example.digital_fit.model.Enums.Rol;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Chat.AmistadRepository;
import com.example.digital_fit.repository.Chat.MensajeChatRepository;

class ChatServiceTest {

    private static final Instant AHORA = Instant.parse("2026-12-30T10:00:00Z");

    private final MensajeChatRepository mensajes = mock(MensajeChatRepository.class);
    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final AmistadRepository amistades = mock(AmistadRepository.class);
    private final ChatService chat = new ChatService(mensajes, usuarios, amistades,
            new RateLimiterAccionUsuarioService(),
            Clock.fixed(AHORA, ZoneOffset.UTC));
    private final Usuario ana = usuario(1L, "ana", Rol.USER);
    private final Usuario luis = usuario(2L, "luis", Rol.USER);
    private final Usuario jefa = usuario(3L, "jefa", Rol.ADMIN);
    private final MensajeChat deAna = new MensajeChat();

    @BeforeEach
    void preparar() {
        deAna.setId(10L);
        deAna.setAutor(ana);
        deAna.setTexto("hola");
        deAna.setFecha(AHORA);
        when(mensajes.findById(10L)).thenReturn(Optional.of(deAna));
        when(mensajes.save(any())).thenAnswer(i -> i.getArgument(0));
        when(mensajes.findTop100ByDestinatarioIsNullAndFechaAfterOrderByIdDesc(AHORA.minus(ChatService.CADUCIDAD)))
                .thenReturn(List.of(deAna));
    }

    private Usuario usuario(Long id, String nombre, Rol rol) {
        Usuario u = Usuario.builder().id(id).username(nombre).rol(rol).build();
        when(usuarios.findByUsername(nombre)).thenReturn(Optional.of(u));
        return u;
    }

    @Test
    void enviaSinEspaciosYBorraLosCaducados() {
        var enviado = chat.enviar("ana", "  buenas  ");

        assertEquals("buenas", enviado.texto());
        assertTrue(enviado.mio());
        verify(mensajes).deleteByFechaBefore(AHORA.minus(ChatService.CADUCIDAD));
    }

    @Test
    void abrirElPrivadoLoMarcaLeidoYSoloCuentanLosDeAmigos() {
        Amistad amistad = new Amistad();
        amistad.setSolicitante(ana);
        amistad.setDestinatario(luis);
        amistad.setAceptada(true);
        when(amistades.entre(1L, 2L)).thenReturn(Optional.of(amistad));
        when(amistades.de(1L)).thenReturn(List.of(amistad));
        when(mensajes.sinLeer(1L, AHORA.minus(ChatService.CADUCIDAD)))
                .thenReturn(List.of(new SinLeerDTO(2L, 3), new SinLeerDTO(3L, 1)));

        assertEquals(List.of(new SinLeerDTO(2L, 3)), chat.avisos("ana").privados());
        chat.silenciar("ana", 2L, true);
        verify(mensajes).silenciar(1L, 2L);
        when(mensajes.silenciados(1L)).thenReturn(java.util.Set.of(2L));
        assertTrue(chat.avisos("ana").privados().isEmpty());
        chat.silenciar("ana", 2L, false);
        verify(mensajes).quitarSilencio(1L, 2L);
        chat.listarPrivados("ana", 2L);
        verify(mensajes).marcarLeidos(2L, 1L);
    }

    @Test
    void frenaAQuienEnviaDemasiado() {
        for (int i = 0; i < 8; i++) {
            chat.enviar("ana", "x");
        }

        assertThrows(DemasiadasPeticionesException.class, () -> chat.enviar("ana", "x"));
    }

    @Test
    void soloElAdministradorVeCuantasDenunciasHay() {
        chat.denunciar("luis", 10L);
        chat.denunciar("luis", 10L);

        var paraLuis = chat.listar("luis").get(0);
        assertTrue(paraLuis.denunciado());
        assertNull(paraLuis.denuncias());
        assertEquals(1, chat.listar("jefa").get(0).denuncias());
        assertThrows(OperacionNoPermitida.class, () -> chat.denunciar("ana", 10L));
    }

    @Test
    void elPrivadoExigeAmistadAceptada() {
        Amistad pendiente = new Amistad();
        pendiente.setSolicitante(ana);
        pendiente.setDestinatario(luis);
        when(amistades.entre(1L, 2L)).thenReturn(Optional.of(pendiente));
        assertThrows(OperacionNoPermitida.class, () -> chat.enviarPrivado("ana", 2L, "hola"));
        assertThrows(OperacionNoPermitida.class, () -> chat.listarPrivados("ana", 2L));

        pendiente.setAceptada(true);
        chat.enviarPrivado("ana", 2L, "hola");
        ArgumentCaptor<MensajeChat> guardado = ArgumentCaptor.forClass(MensajeChat.class);
        verify(mensajes).save(guardado.capture());
        assertEquals(luis, guardado.getValue().getDestinatario());
    }

    @Test
    void unTerceroNoPuedeDenunciarNiSaberDeUnPrivadoAjeno() {
        deAna.setDestinatario(luis);

        assertThrows(RecursoNoEncontradoException.class, () -> chat.denunciar("jefa", 10L));
        chat.denunciar("luis", 10L);
        assertTrue(deAna.getDenunciantes().contains(2L));
    }

    @Test
    void borraElAutorOElAdministradorPeroNadieMas() {
        assertThrows(OperacionNoPermitida.class, () -> chat.borrar("luis", 10L));
        verify(mensajes, never()).delete(any());

        chat.borrar("jefa", 10L);
        verify(mensajes).delete(deAna);
    }

    @Test
    void elGeneralSoloAvisaAQuienLoActivaYVerloLoPoneACero() {
        var controlador = new com.example.digital_fit.controller.Chat.ChatPrivadoRestController(chat);
        when(mensajes.ultimoDelGeneral()).thenReturn(4L);
        when(mensajes.countByDestinatarioIsNullAndIdGreaterThanAndAutorIdNotAndFechaAfter(4L, 1L,
                AHORA.minus(ChatService.CADUCIDAD))).thenReturn(6L);

        assertEquals(0, controlador.avisos(() -> "ana").sinLeerGeneral());
        controlador.activarGeneral(() -> "ana");
        assertEquals(6, controlador.avisos(() -> "ana").sinLeerGeneral());
        chat.listar("ana");
        assertEquals(10L, ana.getGeneralVisto());
        controlador.desactivarGeneral(() -> "ana");
        assertTrue(!controlador.avisos(() -> "ana").general());
        controlador.quitarSilencio(2L, () -> "ana");
        verify(mensajes).quitarSilencio(1L, 2L);
        assertThrows(OperacionNoPermitida.class, () -> controlador.silenciar(2L, () -> "ana"));
    }

}
