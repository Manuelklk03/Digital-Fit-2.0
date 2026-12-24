package com.example.digital_fit.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.dao.InvalidDataAccessApiUsageException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import com.example.digital_fit.exception.ErrorArgumentoException;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.handler.GlobalExceptionHandler;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Entrenamientos.EntrenamientoUsuario;
import com.example.digital_fit.model.Enums.TipoDeValoracion;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.Entrenamientos.EntrenamientoUsuarioRepository;
import com.example.digital_fit.service.Valoracion.ValoracionService;
import com.example.digital_fit.util.PaginacionUtil;

class LecturaYOrdenTest {

    @Test
    void elContenidoPrivadoSoloLoLeeSuDueno() {
        UsuarioRepository usuarios = mock(UsuarioRepository.class);
        EntrenamientoUsuarioRepository rutinas = mock(EntrenamientoUsuarioRepository.class);
        Usuario ana = Usuario.builder().id(1L).username("ana").build();
        Usuario eva = Usuario.builder().id(2L).username("eva").build();
        EntrenamientoUsuario rutina = new EntrenamientoUsuario();
        rutina.setUsuario(ana);
        when(usuarios.findByUsername("ana")).thenReturn(Optional.of(ana));
        when(usuarios.findByUsername("eva")).thenReturn(Optional.of(eva));
        when(rutinas.findById(7L)).thenReturn(Optional.of(rutina));
        ValoracionService servicio = new ValoracionService(null, usuarios, null, rutinas, null, null, null, null, null,
                null);

        assertDoesNotThrow(() -> servicio.comprobarLectura(TipoDeValoracion.ENTRENAMIENTO_USUARIO, 7L, "ana"));
        assertThrows(OperacionNoPermitida.class,
                () -> servicio.comprobarLectura(TipoDeValoracion.ENTRENAMIENTO_USUARIO, 7L, "eva"));
        assertDoesNotThrow(() -> servicio.comprobarLectura(TipoDeValoracion.ENTRENAMIENTO_BASE, 7L, "eva"));
    }

    @Test
    void elOrdenPorDefectoYElTopeDeTamanoSeAplican() {
        Sort porFecha = Sort.by("fecha");
        assertEquals(porFecha, PaginacionUtil.normalizar(null, porFecha, Set.of("fecha")).getSort());
        Pageable grande = PageRequest.of(0, 500);
        assertEquals(PaginacionUtil.TAMANO_MAXIMO,
                PaginacionUtil.normalizar(grande, porFecha, Set.of("fecha")).getPageSize());
        assertThrows(ErrorArgumentoException.class, () -> PaginacionUtil
                .normalizar(PageRequest.of(0, 5, Sort.by("usuario.email")), porFecha, Set.of("fecha")));
    }

    @Test
    void unaConsultaNoValidaResponde400SinRepetirLoEscrito() {
        var problema = new GlobalExceptionHandler()
                .handleConsultaNoValida(new InvalidDataAccessApiUsageException("zz\r\nFALSO"));
        assertEquals(400, problema.getStatus());
        assertEquals("Parámetros de consulta no válidos", problema.getDetail());
    }
}