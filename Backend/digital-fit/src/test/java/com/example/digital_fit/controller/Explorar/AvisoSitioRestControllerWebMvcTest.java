package com.example.digital_fit.controller.Explorar;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.example.digital_fit.config.SecurityConfig;
import com.example.digital_fit.dto.Explorar.AvisoSitioPublicoDTO;
import com.example.digital_fit.dto.Explorar.CrearAvisoSitioDTO;
import com.example.digital_fit.dto.Explorar.MiAvisoSitioDTO;
import com.example.digital_fit.dto.Explorar.ReportarAbusoAvisoDTO;
import com.example.digital_fit.dto.comun.PaginaResponse;
import com.example.digital_fit.exception.DemasiadasPeticionesException;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoDuplicadoException;
import com.example.digital_fit.handler.GlobalExceptionHandler;
import com.example.digital_fit.model.Enums.EstadoAvisoSitio;
import com.example.digital_fit.service.Explorar.AvisoSitioService;

@WebMvcTest(controllers = AvisoSitioRestController.class)
@Import({SecurityConfig.class, GlobalExceptionHandler.class})
class AvisoSitioRestControllerWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AvisoSitioService avisoSitioService;

    private AvisoSitioPublicoDTO crearPublicoDto() {
        return AvisoSitioPublicoDTO.builder()
                .id(15L)
                .tipoOrigen("AVISO_SIN_VERIFICAR")
                .marca("Sin verificar")
                .verificado(false)
                .estado(EstadoAvisoSitio.SIN_VERIFICAR)
                .nombre("Pista Parque Central")
                .actividad("PADEL")
                .latitud(39.46)
                .longitud(-0.37)
                .direccionAproximada("Av. Parque Central")
                .fechaCreacion(LocalDateTime.of(2026, 12, 11, 10, 0))
                .build();
    }

    @Test
    void lecturaPublicaVisibleParaTodosSinExponerAutorYPrivadosExigen401() throws Exception {
        PaginaResponse<AvisoSitioPublicoDTO> pagina = new PaginaResponse<>(
                List.of(crearPublicoDto()), 0, 20, 1L, 1);
        when(avisoSitioService.listarPublicos(any(), any(), any(), any(), any())).thenReturn(pagina);
        when(avisoSitioService.obtenerPublicoPorId(15L)).thenReturn(crearPublicoDto());

        mockMvc.perform(get("/api/avisos-sitios"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(15))
                .andExpect(jsonPath("$.content[0].tipoOrigen").value("AVISO_SIN_VERIFICAR"))
                .andExpect(jsonPath("$.content[0].marca").value("Sin verificar"))
                .andExpect(jsonPath("$.content[0].verificado").value(false))
                .andExpect(jsonPath("$.content[0].autorUsername").doesNotExist())
                .andExpect(jsonPath("$.content[0].notaAutor").doesNotExist());

        mockMvc.perform(get("/api/avisos-sitios/15"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(15))
                .andExpect(jsonPath("$.notaAutor").doesNotExist());

        mockMvc.perform(get("/api/avisos-sitios/mios"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/avisos-sitios")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre":"Sitio","actividad":"PADEL","latitud":39.4,"longitud":-0.3}
                                """))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(delete("/api/avisos-sitios/15").with(csrf()))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/avisos-sitios/15/reportar")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"motivo":"Contenido falso"}
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void crearAvisoValidoYErroresDeValidacionAbusoYDuplicado() throws Exception {
        MiAvisoSitioDTO creado = MiAvisoSitioDTO.builder()
                .id(15L)
                .tipoOrigen("AVISO_SIN_VERIFICAR")
                .marca("Sin verificar")
                .verificado(false)
                .estado(EstadoAvisoSitio.SIN_VERIFICAR)
                .nombre("Pista Parque Central")
                .actividad("PADEL")
                .latitud(39.46)
                .longitud(-0.37)
                .build();
        when(avisoSitioService.crear(any(CrearAvisoSitioDTO.class), eq("usuario1"))).thenReturn(creado);

        mockMvc.perform(post("/api/avisos-sitios")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre":"Pista Parque Central","actividad":"PADEL","latitud":39.46,"longitud":-0.37}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(15))
                .andExpect(jsonPath("$.marca").value("Sin verificar"))
                .andExpect(jsonPath("$.verificado").value(false));

        // Rate limit -> 429 + Retry-After
        when(avisoSitioService.crear(any(CrearAvisoSitioDTO.class), eq("usuario1")))
                .thenThrow(new DemasiadasPeticionesException("Has enviado demasiados avisos", 120L));

        mockMvc.perform(post("/api/avisos-sitios")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre":"Otro Sitio","actividad":"PADEL","latitud":39.46,"longitud":-0.37}
                                """))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "120"))
                .andExpect(jsonPath("$.status").value(429))
                .andExpect(jsonPath("$.type").value("urn:problem-type:demasiadas-peticiones"));

        // Duplicado -> 409
        when(avisoSitioService.crear(any(CrearAvisoSitioDTO.class), eq("usuario1")))
                .thenThrow(new RecursoDuplicadoException("Ya existe un aviso abierto cercano"));

        mockMvc.perform(post("/api/avisos-sitios")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre":"Pista Duplicada","actividad":"PADEL","latitud":39.46,"longitud":-0.37}
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.type").value("urn:problem-type:recurso-duplicado"));

        // Campos inválidos -> 400
        mockMvc.perform(post("/api/avisos-sitios")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre":"AB","actividad":"","latitud":100.0,"longitud":-0.37}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.type").value("urn:problem-type:validacion-datos"))
                .andExpect(jsonPath("$.errores.nombre").exists())
                .andExpect(jsonPath("$.errores.latitud").exists());
    }

    @Test
    void retirarAvisoAjenoRetorna403YReportarAbusoRetorna201() throws Exception {
        doThrow(new OperacionNoPermitida("No tienes permiso para retirar este aviso"))
                .when(avisoSitioService).retirarMio(15L, "usuario2");

        mockMvc.perform(delete("/api/avisos-sitios/15")
                        .with(user("usuario2").roles("USER"))
                        .with(csrf()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.type").value("urn:problem-type:operacion-no-permitida"));

        mockMvc.perform(post("/api/avisos-sitios/15/reportar")
                        .with(user("usuario2").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"motivo":"Ubicación inventada"}
                                """))
                .andExpect(status().isCreated());

        verify(avisoSitioService).reportarAbuso(eq(15L), any(ReportarAbusoAvisoDTO.class), eq("usuario2"));
    }
}
