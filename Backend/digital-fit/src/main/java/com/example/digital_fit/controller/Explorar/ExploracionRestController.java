package com.example.digital_fit.controller.Explorar;

import org.springframework.security.core.context.SecurityContextHolder;

import com.example.digital_fit.config.security.RateLimiterAccionUsuarioService;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.digital_fit.dto.Explorar.GeocodificacionResultadoDTO;
import com.example.digital_fit.dto.Explorar.LugarExploracionDTO;
import com.example.digital_fit.exception.ErrorArgumentoException;
import com.example.digital_fit.service.Explorar.ExploracionOsmService;
import com.example.digital_fit.service.Explorar.GeocodificacionService;

@RestController
@RequestMapping("/api/explorar")
public class ExploracionRestController {

    private static final int MIN_LONGITUD_CONSULTA_GEO = 3;
    private static final int MAX_LONGITUD_CONSULTA_GEO = 200;

    private final ExploracionOsmService exploracionOsmService;
    private final GeocodificacionService geocodificacionService;

    private final RateLimiterAccionUsuarioService limitador;

    public ExploracionRestController(ExploracionOsmService exploracionOsmService,
                                     GeocodificacionService geocodificacionService,
                                     RateLimiterAccionUsuarioService limitador) {
        this.limitador = limitador;
        this.exploracionOsmService = exploracionOsmService;
        this.geocodificacionService = geocodificacionService;
    }

    @GetMapping("/lugares")
    public ResponseEntity<List<LugarExploracionDTO>> buscarLugaresPorZona(
            @RequestParam Double lat,
            @RequestParam Double lon,
            @RequestParam(required = false, defaultValue = "5.0") Double radioKm,
            @RequestParam(required = false) String actividad,
            @RequestParam(required = false) String categoria) {

        String filtroEfectivo = (actividad != null && !actividad.isBlank()) ? actividad : categoria;
        limitar("EXPLORAR", 30);
        List<LugarExploracionDTO> lugares = exploracionOsmService.explorar(lat, lon, radioKm, filtroEfectivo);
        return ResponseEntity.status(HttpStatus.OK).body(lugares);
    }

    public ResponseEntity<List<LugarExploracionDTO>> buscarLugaresPorZona(
            Double lat,
            Double lon,
            Double radioKm,
            String categoria) {
        return buscarLugaresPorZona(lat, lon, radioKm, null, categoria);
    }

    @GetMapping("/geocodificar")
    public ResponseEntity<List<GeocodificacionResultadoDTO>> geocodificarDireccion(
            @RequestParam String q) {

        String consulta = (q == null) ? "" : q.trim();
        if (consulta.length() < MIN_LONGITUD_CONSULTA_GEO || consulta.length() > MAX_LONGITUD_CONSULTA_GEO) {
            throw new ErrorArgumentoException(
                    "La consulta de dirección debe tener entre " + MIN_LONGITUD_CONSULTA_GEO
                            + " y " + MAX_LONGITUD_CONSULTA_GEO + " caracteres");
        }

        limitar("GEOCODIFICAR", 20);
        List<GeocodificacionResultadoDTO> resultados = geocodificacionService.buscar(consulta);
        return ResponseEntity.status(HttpStatus.OK).body(resultados);
    }

    @GetMapping("/geocodificar/inversa")
    public ResponseEntity<GeocodificacionResultadoDTO> geocodificarInversa(
            @RequestParam Double lat,
            @RequestParam Double lon) {

        if (lat == null || !Double.isFinite(lat) || lat < -90.0 || lat > 90.0) {
            throw new ErrorArgumentoException("La latitud debe estar entre -90 y 90 grados");
        }
        if (lon == null || !Double.isFinite(lon) || lon < -180.0 || lon > 180.0) {
            throw new ErrorArgumentoException("La longitud debe estar entre -180 y 180 grados");
        }

        limitar("GEOCODIFICAR", 20);
        GeocodificacionResultadoDTO res = geocodificacionService.reversa(lat, lon);
        if (res == null) {
            return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
        }
        return ResponseEntity.status(HttpStatus.OK).body(res);
    }

    /** Por cuenta y no por IP: detrás de los proxies la IP se puede falsificar. */
    private void limitar(String accion, int porMinuto) {
        var sesion = SecurityContextHolder.getContext().getAuthentication();
        limitador.verificarYRegistrar(accion, sesion == null ? "sin-sesion" : sesion.getName(), porMinuto, 60,
                "Demasiadas búsquedas seguidas. Espera un minuto.");
    }
}
