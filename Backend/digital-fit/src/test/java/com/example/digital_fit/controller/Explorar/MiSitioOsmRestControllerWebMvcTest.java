package com.example.digital_fit.controller.Explorar;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.List;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.example.digital_fit.config.SecurityConfig;
import com.example.digital_fit.dto.Explorar.ActualizarMiSitioOsmDTO;
import com.example.digital_fit.dto.Explorar.CrearMiSitioOsmDTO;
import com.example.digital_fit.dto.Explorar.MiSitioOsmDTO;
import com.example.digital_fit.dto.comun.PaginaResponse;
import com.example.digital_fit.exception.DemasiadasPeticionesException;
import com.example.digital_fit.exception.ErrorArgumentoException;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoDuplicadoException;
import com.example.digital_fit.exception.ServicioExternoNoDisponibleException;
import com.example.digital_fit.handler.GlobalExceptionHandler;
import com.example.digital_fit.model.Enums.EstadoMiSitio;
import com.example.digital_fit.model.Enums.TipoElementoOsm;
import com.example.digital_fit.service.Explorar.MiSitioOsmService;

@WebMvcTest(controllers = MiSitioOsmRestController.class)
@Import({SecurityConfig.class, GlobalExceptionHandler.class})
class MiSitioOsmRestControllerWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private MiSitioOsmService miSitioOsmService;

    private MiSitioOsmDTO crearDtoRespuesta(EstadoMiSitio estado, String nota) {
        return MiSitioOsmDTO.builder()
                .id(7L)
                .osmTipo(TipoElementoOsm.WAY)
                .osmId(123456L)
                .estado(estado)
                .notaPrivada(nota)
                .nombre("Club Padel Turia")
                .latitud(39.4699)
                .longitud(-0.3763)
                .direccion("Calle Mayor 12, Valencia")
                .actividades(List.of("PADEL", "POLIDEPORTIVO"))
                .acceso("public")
                .fechaActualizacionOsm(LocalDateTime.of(2026, 12, 7, 1, 55))
                .fechaCreacion(LocalDateTime.of(2026, 12, 7, 1, 55))
                .build();
    }

    @Test
    void todosLosEndpointsDevuelven401SinSesion() throws Exception {
        mockMvc.perform(get("/api/mis-sitios"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/mis-sitios/7"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/mis-sitios")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"osmTipo":"WAY","osmId":123456,"estado":"FAVORITO"}
                                """))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put("/api/mis-sitios/7")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"estado":"HABITUAL"}
                                """))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(delete("/api/mis-sitios/7")
                        .with(csrf()))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(miSitioOsmService);
    }

    @Test
    void guardarValidoDevuelve201YUsaUsuarioDeSesion() throws Exception {
        when(miSitioOsmService.guardar(any(CrearMiSitioOsmDTO.class), eq("usuario1")))
                .thenReturn(crearDtoRespuesta(EstadoMiSitio.FAVORITO, "Buen vestuario"));

        mockMvc.perform(post("/api/mis-sitios")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"osmTipo":"WAY","osmId":123456,"estado":"FAVORITO","notaPrivada":"Buen vestuario"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(7))
                .andExpect(jsonPath("$.osmTipo").value("WAY"))
                .andExpect(jsonPath("$.osmId").value(123456))
                .andExpect(jsonPath("$.estado").value("FAVORITO"))
                .andExpect(jsonPath("$.nombre").value("Club Padel Turia"));
    }

    @Test
    void guardarDuplicadoDevuelve409YOverpassCaidoDevuelve503() throws Exception {
        when(miSitioOsmService.guardar(any(CrearMiSitioOsmDTO.class), eq("usuario1")))
                .thenThrow(new RecursoDuplicadoException("Ya tienes guardado este sitio en «Mis sitios»"));

        mockMvc.perform(post("/api/mis-sitios")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"osmTipo":"WAY","osmId":123456,"estado":"FAVORITO"}
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.type").value("urn:problem-type:recurso-duplicado"));

        when(miSitioOsmService.guardar(any(CrearMiSitioOsmDTO.class), eq("usuario1")))
                .thenThrow(new ServicioExternoNoDisponibleException("OpenStreetMap no respondió"));

        mockMvc.perform(post("/api/mis-sitios")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"osmTipo":"NODE","osmId":999,"estado":"PENDIENTE"}
                                """))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value(503))
                .andExpect(jsonPath("$.type").value("urn:problem-type:servicio-externo-no-disponible"));
    }

    @Test
    void guardarConCamposInvalidosDevuelve400ProblemDetail() throws Exception {
        String notaLarga = "x".repeat(1001);
        mockMvc.perform(post("/api/mis-sitios")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"osmTipo":"WAY","osmId":123456,"estado":"FAVORITO","notaPrivada":"%s"}
                                """.formatted(notaLarga)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.type").value("urn:problem-type:validacion-datos"))
                .andExpect(jsonPath("$.errores.notaPrivada").exists());

        mockMvc.perform(post("/api/mis-sitios")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"osmTipo":"WAY","osmId":0,"estado":"FAVORITO"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.type").value("urn:problem-type:validacion-datos"))
                .andExpect(jsonPath("$.errores.osmId").exists());

        mockMvc.perform(post("/api/mis-sitios")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"osmTipo":"WAY","osmId":123,"estado":"INEXISTENTE"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.type").value("urn:problem-type:argumento-invalido"));

        verifyNoInteractions(miSitioOsmService);
    }

    @Test
    void listarValidoYSortNoPermitidoDevuelve400() throws Exception {
        PaginaResponse<MiSitioOsmDTO> pagina = new PaginaResponse<>(
                List.of(crearDtoRespuesta(EstadoMiSitio.FAVORITO, null)), 0, 20, 1L, 1);
        when(miSitioOsmService.listar(eq("usuario1"), eq(EstadoMiSitio.FAVORITO), any()))
                .thenReturn(pagina);

        mockMvc.perform(get("/api/mis-sitios")
                        .param("estado", "FAVORITO")
                        .with(user("usuario1").roles("USER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(7))
                .andExpect(jsonPath("$.totalElements").value(1));

        when(miSitioOsmService.listar(eq("usuario1"), isNull(), any()))
                .thenThrow(new ErrorArgumentoException("Campo de ordenación no permitido: password"));

        mockMvc.perform(get("/api/mis-sitios")
                        .param("sort", "password,asc")
                        .with(user("usuario1").roles("USER")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.type").value("urn:problem-type:argumento-invalido"));
    }

    @Test
    void recursoAjenoDevuelve403YActualizarSinNotaOBorrarFuncionan() throws Exception {
        when(miSitioOsmService.obtenerPorId(7L, "usuario2"))
                .thenThrow(new OperacionNoPermitida("No tienes permiso para acceder a este sitio guardado"));
        when(miSitioOsmService.actualizar(eq(7L), any(ActualizarMiSitioOsmDTO.class), eq("usuario2")))
                .thenThrow(new OperacionNoPermitida("No tienes permiso para acceder a este sitio guardado"));
        doThrow(new OperacionNoPermitida("No tienes permiso para acceder a este sitio guardado"))
                .when(miSitioOsmService).eliminar(7L, "usuario2");

        mockMvc.perform(get("/api/mis-sitios/7")
                        .with(user("usuario2").roles("USER")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.type").value("urn:problem-type:operacion-no-permitida"));

        mockMvc.perform(put("/api/mis-sitios/7")
                        .with(user("usuario2").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"estado":"HABITUAL"}
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.type").value("urn:problem-type:operacion-no-permitida"));

        mockMvc.perform(delete("/api/mis-sitios/7")
                        .with(user("usuario2").roles("USER"))
                        .with(csrf()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.type").value("urn:problem-type:operacion-no-permitida"));

        // PUT del propietario sin notaPrivada borra la nota y devuelve null
        when(miSitioOsmService.actualizar(eq(7L), any(ActualizarMiSitioOsmDTO.class), eq("usuario1")))
                .thenReturn(crearDtoRespuesta(EstadoMiSitio.HABITUAL, null));

        mockMvc.perform(put("/api/mis-sitios/7")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"estado":"HABITUAL"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("HABITUAL"))
                .andExpect(jsonPath("$.notaPrivada").value(Matchers.nullValue()));

        mockMvc.perform(delete("/api/mis-sitios/7")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf()))
                .andExpect(status().isNoContent());

        verify(miSitioOsmService).eliminar(7L, "usuario1");
    }

    @Test
    void rateLimitYReferenciaObsoletaYGuardarAvisoFuncionanEnWebMvc() throws Exception {
        mockMvc.perform(post("/api/mis-sitios/7/refrescar").with(csrf()))
                .andExpect(status().isUnauthorized());

        when(miSitioOsmService.guardar(any(CrearMiSitioOsmDTO.class), eq("usuario1")))
                .thenThrow(new DemasiadasPeticionesException("Demasiadas peticiones en Mis sitios", 45L));

        mockMvc.perform(post("/api/mis-sitios")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"osmTipo":"WAY","osmId":123456,"estado":"FAVORITO"}
                                """))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "45"))
                .andExpect(jsonPath("$.type").value("urn:problem-type:demasiadas-peticiones"));

        // No permite mezclar referencia OSM y avisoId en el mismo payload
        mockMvc.perform(post("/api/mis-sitios")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"osmTipo":"WAY","osmId":123,"avisoId":5,"estado":"FAVORITO"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.type").value("urn:problem-type:validacion-datos"));

        MiSitioOsmDTO obsoleto = crearDtoRespuesta(EstadoMiSitio.FAVORITO, null);
        obsoleto.setReferenciaObsoleta(true);
        obsoleto.setMotivoObsolescencia("El sitio ya no aparece en OpenStreetMap");
        when(miSitioOsmService.refrescar(7L, "usuario1")).thenReturn(obsoleto);

        mockMvc.perform(post("/api/mis-sitios/7/refrescar")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.referenciaObsoleta").value(true))
                .andExpect(jsonPath("$.motivoObsolescencia").value("El sitio ya no aparece en OpenStreetMap"));
    }
}
