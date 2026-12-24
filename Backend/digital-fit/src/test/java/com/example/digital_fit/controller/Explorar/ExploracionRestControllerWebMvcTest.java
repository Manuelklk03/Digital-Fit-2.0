package com.example.digital_fit.controller.Explorar;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.example.digital_fit.config.SecurityConfig;
import com.example.digital_fit.dto.Explorar.GeocodificacionResultadoDTO;
import com.example.digital_fit.dto.Explorar.LugarExploracionDTO;
import com.example.digital_fit.exception.ErrorArgumentoException;
import com.example.digital_fit.handler.GlobalExceptionHandler;
import com.example.digital_fit.model.Enums.TipoElementoOsm;
import com.example.digital_fit.service.Explorar.ExploracionOsmService;
import com.example.digital_fit.service.Explorar.GeocodificacionService;

@WebMvcTest(controllers = ExploracionRestController.class)
@Import({SecurityConfig.class, GlobalExceptionHandler.class,
        com.example.digital_fit.config.security.RateLimiterAccionUsuarioService.class})
class ExploracionRestControllerWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ExploracionOsmService exploracionOsmService;

    @MockitoBean
    private GeocodificacionService geocodificacionService;

    @Test
    void buscarLugaresPorActividadDevuelveContratoCompleto() throws Exception {
        LugarExploracionDTO lugar = LugarExploracionDTO.builder()
                .osmId(123L)
                .osmTipo(TipoElementoOsm.WAY)
                .nombre("Club Padel Turia")
                .categoria("PADEL")
                .actividades(List.of("PADEL", "POLIDEPORTIVO"))
                .tipoOrigen("OSM")
                .direccion("Calle Colon 1, Valencia")
                .latitud(39.47)
                .longitud(-0.37)
                .acceso("public")
                .distanciaKm(0.5)
                .build();

        when(exploracionOsmService.explorar(39.47, -0.37, 5.0, "PADEL"))
                .thenReturn(List.of(lugar));

        mockMvc.perform(get("/api/explorar/lugares").with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user("ana"))
                        .param("lat", "39.47")
                        .param("lon", "-0.37")
                        .param("actividad", "PADEL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].osmId").value(123))
                .andExpect(jsonPath("$[0].osmTipo").value("WAY"))
                .andExpect(jsonPath("$[0].categoria").value("PADEL"))
                .andExpect(jsonPath("$[0].actividades[0]").value("PADEL"))
                .andExpect(jsonPath("$[0].acceso").value("public"));
    }

    @Test
    void buscarLugaresAceptaAliasCategoriaPorCompatibilidad() throws Exception {
        when(exploracionOsmService.explorar(39.47, -0.37, 5.0, "GIMNASIO"))
                .thenReturn(List.of());

        mockMvc.perform(get("/api/explorar/lugares").with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user("ana"))
                        .param("lat", "39.47")
                        .param("lon", "-0.37")
                        .param("categoria", "GIMNASIO"))
                .andExpect(status().isOk());

        verify(exploracionOsmService).explorar(39.47, -0.37, 5.0, "GIMNASIO");
    }

    @Test
    void faltaParametroObligatorioDevuelve400ProblemDetail() throws Exception {
        mockMvc.perform(get("/api/explorar/lugares").with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user("ana"))
                        .param("lat", "39.47"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.type").value("urn:problem-type:parametro-requerido"));
    }

    @Test
    void parametroNoNumericoDevuelve400ProblemDetail() throws Exception {
        mockMvc.perform(get("/api/explorar/lugares").with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user("ana"))
                        .param("lat", "abc")
                        .param("lon", "-0.37"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.type").value("urn:problem-type:argumento-invalido"));
    }

    @Test
    void actividadNoAdmitidaDevuelve400ProblemDetail() throws Exception {
        when(exploracionOsmService.explorar(39.47, -0.37, 5.0, "JUEGOS_MESA"))
                .thenThrow(new ErrorArgumentoException("Actividad de exploración no admitida: JUEGOS_MESA"));

        mockMvc.perform(get("/api/explorar/lugares").with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user("ana"))
                        .param("lat", "39.47")
                        .param("lon", "-0.37")
                        .param("actividad", "JUEGOS_MESA"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.type").value("urn:problem-type:argumento-invalido"));
    }

    @Test
    void geocodificarRechazaConsultaMenorDe3CaracteresCon400ProblemDetail() throws Exception {
        mockMvc.perform(get("/api/explorar/geocodificar").with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user("ana"))
                        .param("q", "va"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.type").value("urn:problem-type:argumento-invalido"));
    }

    @Test
    void geocodificarAceptaConsultaValida() throws Exception {
        GeocodificacionResultadoDTO res = GeocodificacionResultadoDTO.builder()
                .nombre("Valencia")
                .direccionCompleta("Valencia, España")
                .latitud(39.4699)
                .longitud(-0.3763)
                .tipo("city")
                .build();
        when(geocodificacionService.buscar("Valencia")).thenReturn(List.of(res));

        mockMvc.perform(get("/api/explorar/geocodificar").with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user("ana"))
                        .param("q", "Valencia"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].nombre").value("Valencia"));
    }

    @Test
    void geocodificarInversaValidaRangoYResponde204SiVacio() throws Exception {
        mockMvc.perform(get("/api/explorar/geocodificar/inversa").with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user("ana"))
                        .param("lat", "95.0")
                        .param("lon", "-0.37"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.type").value("urn:problem-type:argumento-invalido"));

        when(geocodificacionService.reversa(39.47, -0.37)).thenReturn(null);
        mockMvc.perform(get("/api/explorar/geocodificar/inversa").with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user("ana"))
                        .param("lat", "39.47")
                        .param("lon", "-0.37"))
                .andExpect(status().isNoContent());
    }

    @Test
    void sinSesionNoSePuedeExplorar() throws Exception {
        mockMvc.perform(get("/api/explorar/lugares").param("lat", "39.47").param("lon", "-0.37"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void laVigesimoprimeraGeocodificacionEnUnMinutoDevuelve429() throws Exception {
        for (int i = 0; i < 20; i++) {
            mockMvc.perform(get("/api/explorar/geocodificar").param("q", "Valencia").with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user("insistente"))).andExpect(status().isOk());
        }
        mockMvc.perform(get("/api/explorar/geocodificar").param("q", "Valencia").with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user("insistente")))
                .andExpect(status().isTooManyRequests());
    }
}
