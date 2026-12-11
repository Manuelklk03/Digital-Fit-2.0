package com.example.digital_fit.controller.Explorar.Admin;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
import com.example.digital_fit.dto.Explorar.AvisoSitioAdminDTO;
import com.example.digital_fit.dto.Explorar.ModerarAvisoSitioDTO;
import com.example.digital_fit.dto.comun.PaginaResponse;
import com.example.digital_fit.handler.GlobalExceptionHandler;
import com.example.digital_fit.model.Enums.EstadoAvisoSitio;
import com.example.digital_fit.model.Enums.TipoElementoOsm;
import com.example.digital_fit.service.Explorar.AvisoSitioService;

@WebMvcTest(controllers = AdminAvisoSitioRestController.class)
@Import({SecurityConfig.class, GlobalExceptionHandler.class})
class AdminAvisoSitioRestControllerWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AvisoSitioService avisoSitioService;

    private AvisoSitioAdminDTO crearAdminDto(EstadoAvisoSitio estado) {
        return AvisoSitioAdminDTO.builder()
                .id(15L)
                .tipoOrigen("AVISO_SIN_VERIFICAR")
                .marca(estado == EstadoAvisoSitio.RESUELTO ? "Resuelto en OSM" : "Sin verificar")
                .verificado(estado == EstadoAvisoSitio.RESUELTO)
                .estado(estado)
                .autorUsername("usuario1")
                .nombre("Pista Barrio")
                .actividad("PADEL")
                .latitud(39.46)
                .longitud(-0.37)
                .osmResueltoTipo(estado == EstadoAvisoSitio.RESUELTO ? TipoElementoOsm.WAY : null)
                .osmResueltoId(estado == EstadoAvisoSitio.RESUELTO ? 8888L : null)
                .moderadoPorUsername("admin1")
                .totalReportesAbuso(1L)
                .fechaCreacion(LocalDateTime.of(2026, 12, 11, 10, 0))
                .build();
    }

    @Test
    void endpointsModeracionExigenAdmin401AnonimoY403User() throws Exception {
        mockMvc.perform(get("/api/admin/avisos-sitios"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/admin/avisos-sitios/15"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put("/api/admin/avisos-sitios/15/moderar")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"accion":"RECHAZAR","comentarioModeracion":"Falso"}
                                """))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/admin/avisos-sitios")
                        .with(user("usuario1").roles("USER")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/avisos-sitios/15")
                        .with(user("usuario1").roles("USER")))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/admin/avisos-sitios/15/moderar")
                        .with(user("usuario1").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"accion":"APROBAR","osmTipo":"WAY","osmId":8888}
                                """))
                .andExpect(status().isForbidden());

        verifyNoInteractions(avisoSitioService);
    }

    @Test
    void adminPuedeListarConsultarYModerarAvisos() throws Exception {
        PaginaResponse<AvisoSitioAdminDTO> pagina = new PaginaResponse<>(
                List.of(crearAdminDto(EstadoAvisoSitio.SIN_VERIFICAR)), 0, 20, 1L, 1);
        when(avisoSitioService.listarAdmin(eq(EstadoAvisoSitio.SIN_VERIFICAR), eq(true), any()))
                .thenReturn(pagina);
        when(avisoSitioService.obtenerAdminPorId(15L)).thenReturn(crearAdminDto(EstadoAvisoSitio.SIN_VERIFICAR));
        when(avisoSitioService.moderar(eq(15L), any(ModerarAvisoSitioDTO.class), eq("admin1")))
                .thenReturn(crearAdminDto(EstadoAvisoSitio.RESUELTO));

        mockMvc.perform(get("/api/admin/avisos-sitios")
                        .param("estado", "SIN_VERIFICAR")
                        .param("soloReportados", "true")
                        .with(user("admin1").roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].autorUsername").value("usuario1"))
                .andExpect(jsonPath("$.content[0].totalReportesAbuso").value(1));

        mockMvc.perform(get("/api/admin/avisos-sitios/15")
                        .with(user("admin1").roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(15));

        mockMvc.perform(put("/api/admin/avisos-sitios/15/moderar")
                        .with(user("admin1").roles("ADMIN"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"accion":"APROBAR","osmTipo":"WAY","osmId":8888,"comentarioModeracion":"Verificado"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("RESUELTO"))
                .andExpect(jsonPath("$.verificado").value(true))
                .andExpect(jsonPath("$.osmResueltoTipo").value("WAY"))
                .andExpect(jsonPath("$.osmResueltoId").value(8888));

        verify(avisoSitioService).moderar(eq(15L), any(ModerarAvisoSitioDTO.class), eq("admin1"));
    }
}
