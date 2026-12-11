package com.example.digital_fit.service.Explorar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import com.example.digital_fit.config.security.RateLimiterAccionUsuarioService;
import com.example.digital_fit.dto.Explorar.AvisoSitioPublicoDTO;
import com.example.digital_fit.dto.Explorar.LugarExploracionDTO;
import com.example.digital_fit.dto.comun.PaginaResponse;
import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.EstadoAvisoSitio;
import com.example.digital_fit.model.Explorar.AvisoSitio;
import com.example.digital_fit.repository.Auth.UsuarioRepository;
import com.example.digital_fit.repository.CentroPrivado.CentroPrivadoBaseRepository;
import com.example.digital_fit.repository.Explorar.AvisoSitioRepository;
import com.example.digital_fit.repository.Explorar.MiSitioOsmRepository;
import com.example.digital_fit.repository.Explorar.ReporteAbusoAvisoRepository;
import com.example.digital_fit.repository.LugarPublico.LugarPublicoBaseRepository;

class ExploracionSeparacionAvisosTest {

    @SuppressWarnings("unchecked")
    @Test
    void explorarOsmNuncaMezclaAvisosSinVerificarYLosAvisosNoInventanOsmId() throws Exception {
        CentroPrivadoBaseRepository centroRepo = mock(CentroPrivadoBaseRepository.class);
        LugarPublicoBaseRepository lugarRepo = mock(LugarPublicoBaseRepository.class);
        HttpClient httpClient = mock(HttpClient.class);
        HttpResponse<String> httpResponse = mock(HttpResponse.class);

        when(centroRepo.findAll()).thenReturn(List.of());
        when(lugarRepo.findAll()).thenReturn(List.of());
        when(httpResponse.statusCode()).thenReturn(200);
        when(httpResponse.body()).thenReturn("""
                {
                  "elements": [
                    {
                      "type": "node",
                      "id": 987654,
                      "lat": 39.4700,
                      "lon": -0.3760,
                      "tags": {
                        "name": "Gimnasio Verificado OSM",
                        "leisure": "fitness_centre"
                      }
                    }
                  ]
                }
                """);
        when(httpClient.send(
                org.mockito.ArgumentMatchers.any(HttpRequest.class),
                org.mockito.ArgumentMatchers.<HttpResponse.BodyHandler<String>>any()))
                .thenReturn(httpResponse);

        ExploracionOsmService exploracionService = new ExploracionOsmService(centroRepo, lugarRepo, httpClient);
        List<LugarExploracionDTO> resultadosOsm = exploracionService.explorar(39.47, -0.376, 5.0, "TODOS");

        assertEquals(1, resultadosOsm.size());
        assertEquals("OSM", resultadosOsm.get(0).getTipoOrigen());
        assertEquals(987654L, resultadosOsm.get(0).getOsmId());

        AvisoSitioRepository avisoRepo = mock(AvisoSitioRepository.class);
        AvisoSitio aviso = AvisoSitio.builder()
                .id(42L)
                .autor(Usuario.builder().id(1L).username("autorOculto").build())
                .nombre("Pista Barrio Sin Verificar")
                .actividad("CALISTENIA")
                .latitud(39.4701)
                .longitud(-0.3761)
                .estado(EstadoAvisoSitio.SIN_VERIFICAR)
                .fechaCreacion(LocalDateTime.now())
                .build();
        when(avisoRepo.findByEstadoIn(AvisoSitioService.ESTADOS_ABIERTOS, PageRequest.of(0, 20,
                org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "fechaCreacion"))))
                .thenReturn(new PageImpl<>(List.of(aviso)));

        AvisoSitioService avisoService = new AvisoSitioService(
                avisoRepo,
                mock(ReporteAbusoAvisoRepository.class),
                mock(MiSitioOsmRepository.class),
                mock(UsuarioRepository.class),
                exploracionService,
                new RateLimiterAccionUsuarioService(),
                null,
                5, 600, 5, 10, 600);

        PaginaResponse<AvisoSitioPublicoDTO> avisosPublicos = avisoService.listarPublicos(
                null, null, null, null, PageRequest.of(0, 20));

        assertEquals(1, avisosPublicos.content().size());
        AvisoSitioPublicoDTO avisoDto = avisosPublicos.content().get(0);
        assertEquals("AVISO_SIN_VERIFICAR", avisoDto.getTipoOrigen());
        assertEquals("Sin verificar", avisoDto.getMarca());
        assertFalse(avisoDto.isVerificado());
        assertNull(avisoDto.getOsmResueltoTipo());
        assertNull(avisoDto.getOsmResueltoId());
        assertNotEquals(resultadosOsm.get(0).getTipoOrigen(), avisoDto.getTipoOrigen());
    }
}
