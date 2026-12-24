package com.example.digital_fit.service.Explorar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.net.URLDecoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Flow;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.example.digital_fit.dto.Explorar.LugarExploracionDTO;
import com.example.digital_fit.exception.ErrorArgumentoException;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.exception.ServicioExternoNoDisponibleException;
import com.example.digital_fit.model.CentroPrivado.CentroPrivadoBase;
import com.example.digital_fit.model.Enums.TipoLugarPublico;
import com.example.digital_fit.model.Enums.TipoElementoOsm;
import com.example.digital_fit.model.Explorar.ReferenciaOsm;
import com.example.digital_fit.model.LugarPublico.LugarPublicoBase;
import com.example.digital_fit.repository.CentroPrivado.CentroPrivadoBaseRepository;
import com.example.digital_fit.repository.LugarPublico.LugarPublicoBaseRepository;

@ExtendWith(MockitoExtension.class)
class ExploracionOsmServiceTest {

    @Mock
    private CentroPrivadoBaseRepository centroPrivadoBaseRepository;

    @Mock
    private LugarPublicoBaseRepository lugarPublicoBaseRepository;

    private HttpClient mockHttpClient;
    private ExploracionOsmService exploracionOsmService;

    private CentroPrivadoBase gymTest;
    private LugarPublicoBase calisteniaTest;

    @BeforeEach
    void setUp() {
        mockHttpClient = mock(HttpClient.class);
        exploracionOsmService = new ExploracionOsmService(
                centroPrivadoBaseRepository,
                lugarPublicoBaseRepository,
                mockHttpClient);
        gymTest = CentroPrivadoBase.builder()
                .id(1L)
                .osmId(12345L)
                .nombre("Gym Valencia Centro")
                .direccion("Calle Colon, 10, Valencia")
                .latitud(39.4699)
                .longitud(-0.3763)
                .precioMensual(45.0)
                .build();

        calisteniaTest = LugarPublicoBase.builder()
                .id(2L)
                .osmId(67890L)
                .nombre("Parque Calistenia Turia")
                .direccion("Jardin del Turia Tramo IX, Valencia")
                .latitud(39.4722)
                .longitud(-0.3712)
                .tipo(TipoLugarPublico.PARQUE_CALISTENIA)
                .descripcion("Barras paralelas y dominadas")
                .build();
    }

    @Test
    void testCalcularDistanciaKm() {
        // Distancia aproximada entre Plaza del Ayuntamiento y La Petxina: ~1.2 km
        double dist = exploracionOsmService.calcularDistanciaKm(39.4699, -0.3763, 39.4729, -0.3895);
        assertTrue(dist >= 1.0 && dist <= 1.5, "La distancia debe estar entre 1.0 y 1.5 km");
    }

    @Test
    void testExplorarRetornaVacioSiCoordenadasNulas() {
        List<LugarExploracionDTO> res = exploracionOsmService.explorar(null, null, 5.0, "TODOS");
        assertTrue(res.isEmpty());
    }

    @Test
    void testExplorarIncorporaLugaresLocalesOrdenadosPorDistancia() {
        when(centroPrivadoBaseRepository.findAll()).thenReturn(List.of(gymTest));
        when(lugarPublicoBaseRepository.findAll()).thenReturn(List.of(calisteniaTest));

        // Punto de referencia: 39.4700, -0.3760 (cerca de gymTest)
        List<LugarExploracionDTO> res = exploracionOsmService.explorar(39.4700, -0.3760, 5.0, "TODOS");

        assertNotNull(res);
        assertFalse(res.isEmpty());

        // Debe contener los dos lugares locales
        boolean tieneGym = res.stream().anyMatch(l -> l.getNombre().equals("Gym Valencia Centro"));
        boolean tieneCalistenia = res.stream().anyMatch(l -> l.getNombre().equals("Parque Calistenia Turia"));

        assertTrue(tieneGym);
        assertTrue(tieneCalistenia);

        // El gym está más cerca que la calistenia del punto (39.4700, -0.3760)
        assertEquals("Gym Valencia Centro", res.get(0).getNombre());
    }

    @Test
    void testExplorarFiltraPorCategoriaGimnasio() {
        when(centroPrivadoBaseRepository.findAll()).thenReturn(List.of(gymTest));

        List<LugarExploracionDTO> res = exploracionOsmService.explorar(39.4700, -0.3760, 5.0, "GIMNASIO");

        assertNotNull(res);
        for (LugarExploracionDTO l : res) {
            assertEquals("GIMNASIO", l.getCategoria());
        }
    }

    @Test
    void testExplorarMapeaTiposLugaresPublicos() {
        LugarPublicoBase piscina = LugarPublicoBase.builder()
                .id(3L)
                .nombre("Piscina Municipal")
                .latitud(39.4650)
                .longitud(-0.3750)
                .tipo(TipoLugarPublico.PISCINA_PUBLICA)
                .build();

        LugarPublicoBase polideportivo = LugarPublicoBase.builder()
                .id(4L)
                .nombre("Pabellon Polideportivo")
                .latitud(39.4660)
                .longitud(-0.3740)
                .tipo(TipoLugarPublico.ZONA_MULTIDEPORTE)
                .build();

        LugarPublicoBase sendero = LugarPublicoBase.builder()
                .id(5L)
                .nombre("Ruta Senderismo")
                .latitud(39.4670)
                .longitud(-0.3730)
                .tipo(TipoLugarPublico.RUTA_SENDERISMO)
                .build();

        when(lugarPublicoBaseRepository.findAll()).thenReturn(List.of(piscina, polideportivo, sendero));

        List<LugarExploracionDTO> resPiscina = exploracionOsmService.explorar(39.4650, -0.3750, 5.0, "PISCINA");
        assertEquals(1, resPiscina.size());
        assertEquals("PISCINA", resPiscina.get(0).getCategoria());

        List<LugarExploracionDTO> resPoli = exploracionOsmService.explorar(39.4660, -0.3740, 5.0, "POLIDEPORTIVO");
        assertEquals(1, resPoli.size());
        assertEquals("POLIDEPORTIVO", resPoli.get(0).getCategoria());

        List<LugarExploracionDTO> resOtro = exploracionOsmService.explorar(39.4670, -0.3730, 5.0, "OTRO");
        assertEquals(1, resOtro.size());
        assertEquals("OTRO", resOtro.get(0).getCategoria());
    }

    @Test
    @SuppressWarnings("unchecked")
    void testExplorarConsultaOverpassYParseaElementosOsm() throws Exception {
        String jsonOverpass = """
                {
                  "elements": [
                    {
                      "type": "node",
                      "id": 99991,
                      "lat": 39.4680,
                      "lon": -0.3770,
                      "tags": {
                        "name": "Fitness Park Valencia",
                        "leisure": "fitness_centre",
                        "addr:street": "Calle Ruzafa",
                        "addr:housenumber": "5",
                        "addr:city": "Valencia",
                        "phone": "963000111",
                        "opening_hours": "Mo-Su 06:00-23:00"
                      }
                    },
                    {
                      "type": "way",
                      "id": 99992,
                      "center": {
                        "lat": 39.4710,
                        "lon": -0.3720
                      },
                      "tags": {
                        "leisure": "fitness_station",
                        "sport": "calisthenics"
                      }
                    }
                  ]
                }
                """;

        HttpResponse<String> mockResponse = mock(HttpResponse.class);
        when(mockResponse.statusCode()).thenReturn(200);
        when(mockResponse.body()).thenReturn(jsonOverpass);
        when(mockHttpClient.send(any(), any(HttpResponse.BodyHandler.class))).thenReturn(mockResponse);

        when(centroPrivadoBaseRepository.findAll()).thenReturn(List.of());
        when(lugarPublicoBaseRepository.findAll()).thenReturn(List.of());

        List<LugarExploracionDTO> res = exploracionOsmService.explorar(39.4690, -0.3750, 5.0, "TODOS");

        assertNotNull(res);
        assertEquals(2, res.size());

        LugarExploracionDTO osmGym = res.stream()
                .filter(l -> l.getOsmId() != null && l.getOsmId().equals(99991L))
                .findFirst()
                .orElse(null);
        assertNotNull(osmGym);
        assertEquals("Fitness Park Valencia", osmGym.getNombre());
        assertEquals(TipoElementoOsm.NODE, osmGym.getOsmTipo());
        assertEquals("GIMNASIO", osmGym.getCategoria());
        assertEquals("Calle Ruzafa 5, Valencia", osmGym.getDireccion());
        assertEquals("963000111", osmGym.getTelefono());

        LugarExploracionDTO osmCalistenia = res.stream()
                .filter(l -> l.getOsmId() != null && l.getOsmId().equals(99992L))
                .findFirst()
                .orElse(null);
        assertNotNull(osmCalistenia);
        assertTrue(osmCalistenia.getNombre().contains("calistenia"));
        assertEquals(TipoElementoOsm.WAY, osmCalistenia.getOsmTipo());
        assertEquals("CALISTENIA", osmCalistenia.getCategoria());
    }

    @Test
    @SuppressWarnings("unchecked")
    void conservaSitiosConElMismoNombreYNumeroDeDistintoTipoSinDuplicarLaMismaReferencia() throws Exception {
        String jsonOverpass = """
                {
                  "elements": [
                    {"type":"node","id":123,"lat":39.4699,"lon":-0.3763,
                     "tags":{"name":"Pista Central","leisure":"pitch"}},
                    {"type":"way","id":123,"center":{"lat":39.4700,"lon":-0.3764},
                     "tags":{"name":"Pista Central","leisure":"pitch"}},
                    {"type":"relation","id":124,"center":{"lat":39.4701,"lon":-0.3765},
                     "tags":{"name":"Pista Central","leisure":"pitch"}},
                    {"type":"node","id":123,"lat":39.4699,"lon":-0.3763,
                     "tags":{"name":"Pista Central","leisure":"pitch"}},
                    {"type":"unknown","id":125,"lat":39.4699,"lon":-0.3763,
                     "tags":{"name":"Pista Central","leisure":"pitch"}},
                    {"type":"node","id":0,"lat":39.4699,"lon":-0.3763,
                     "tags":{"name":"Pista Central","leisure":"pitch"}}
                  ]
                }
                """;
        HttpResponse<String> mockResponse = mock(HttpResponse.class);
        when(mockResponse.statusCode()).thenReturn(200);
        when(mockResponse.body()).thenReturn(jsonOverpass);
        when(mockHttpClient.send(any(), any(HttpResponse.BodyHandler.class))).thenReturn(mockResponse);
        when(lugarPublicoBaseRepository.findAll()).thenReturn(List.of());

        List<LugarExploracionDTO> resultado = exploracionOsmService.explorar(39.4699, -0.3763, 5.0, "TODOS");

        assertEquals(3, resultado.size());
        assertTrue(resultado.stream().anyMatch(l -> l.getOsmTipo() == TipoElementoOsm.NODE && l.getOsmId() == 123L));
        assertTrue(resultado.stream().anyMatch(l -> l.getOsmTipo() == TipoElementoOsm.WAY && l.getOsmId() == 123L));
        assertTrue(resultado.stream().anyMatch(l -> l.getOsmTipo() == TipoElementoOsm.RELATION && l.getOsmId() == 124L));
    }

    @Test
    @SuppressWarnings("unchecked")
    void mantieneUnSitioLocalYUnoOsmAunqueCompartanNombre() throws Exception {
        String jsonOverpass = """
                {"elements":[{"type":"node","id":888,"lat":39.4699,"lon":-0.3763,
                  "tags":{"name":"Gym Valencia Centro","leisure":"fitness_centre"}}]}
                """;
        HttpResponse<String> mockResponse = mock(HttpResponse.class);
        when(mockResponse.statusCode()).thenReturn(200);
        when(mockResponse.body()).thenReturn(jsonOverpass);
        when(mockHttpClient.send(any(), any(HttpResponse.BodyHandler.class))).thenReturn(mockResponse);
        when(centroPrivadoBaseRepository.findAll()).thenReturn(List.of(gymTest));
        when(lugarPublicoBaseRepository.findAll()).thenReturn(List.of());

        List<LugarExploracionDTO> resultado = exploracionOsmService.explorar(39.4699, -0.3763, 5.0, "TODOS");

        assertEquals(2, resultado.size());
        assertTrue(resultado.stream().anyMatch(l -> "LOCAL_PRIVADO".equals(l.getTipoOrigen()) && l.getOsmTipo() == null));
        assertTrue(resultado.stream().anyMatch(l -> "OSM".equals(l.getTipoOrigen()) && l.getOsmTipo() == TipoElementoOsm.NODE));
    }

    @Test
    @SuppressWarnings("unchecked")
    void clasificaActividadesAprobadasYExcluyeTiendasYJuegosDeMesa() throws Exception {
        String jsonOverpass = """
                {
                  "elements": [
                    {"type":"node","id":201,"lat":39.4699,"lon":-0.3763,
                     "tags":{"leisure":"pitch","sport":"table_tennis","access":"yes"}},
                    {"type":"way","id":202,"center":{"lat":39.4701,"lon":-0.3765},
                     "tags":{"name":"Club Padel","leisure":"pitch","sport":"padel","access":"private"}},
                    {"type":"node","id":203,"lat":39.4702,"lon":-0.3766,
                     "tags":{"name":"Pista Tenis","leisure":"pitch","sport":"tennis"}},
                    {"type":"way","id":204,"center":{"lat":39.4703,"lon":-0.3767},
                     "tags":{"name":"Skatepark Rio","leisure":"pitch","sport":"skateboard"}},
                    {"type":"node","id":205,"lat":39.4704,"lon":-0.3768,
                     "tags":{"name":"Rocodromo","leisure":"sports_centre","sport":"climbing"}},
                    {"type":"node","id":206,"lat":39.4705,"lon":-0.3769,
                     "tags":{"name":"Tienda Skate","shop":"sports","sport":"skateboard"}},
                    {"type":"node","id":207,"lat":39.4706,"lon":-0.3770,
                     "tags":{"name":"Tienda Juegos","shop":"games","board_game":"yes"}}
                  ]
                }
                """;
        HttpResponse<String> mockResponse = mock(HttpResponse.class);
        when(mockResponse.statusCode()).thenReturn(200);
        when(mockResponse.body()).thenReturn(jsonOverpass);
        when(mockHttpClient.send(any(), any(HttpResponse.BodyHandler.class))).thenReturn(mockResponse);
        when(lugarPublicoBaseRepository.findAll()).thenReturn(List.of());

        List<LugarExploracionDTO> todos = exploracionOsmService.explorar(39.4699, -0.3763, 5.0, "TODOS");

        assertEquals(5, todos.size());
        assertFalse(todos.stream().anyMatch(l -> l.getOsmId() == 206L || l.getOsmId() == 207L));

        LugarExploracionDTO pingPong = todos.stream().filter(l -> l.getOsmId() == 201L).findFirst().orElseThrow();
        assertEquals("PING_PONG", pingPong.getCategoria());
        assertTrue(pingPong.getActividades().contains("PING_PONG"));
        assertTrue(pingPong.getActividades().contains("POLIDEPORTIVO"));
        assertEquals("yes", pingPong.getAcceso());
        assertEquals("Mesa de ping-pong", pingPong.getNombre());
        assertEquals("", pingPong.getDireccion());

        LugarExploracionDTO padel = todos.stream().filter(l -> l.getOsmId() == 202L).findFirst().orElseThrow();
        assertEquals("PADEL", padel.getCategoria());
        assertEquals("private", padel.getAcceso());

        // Filtrado por actividad específica en la misma zona (usa caché)
        assertEquals(1, exploracionOsmService.explorar(39.4699, -0.3763, 5.0, "TENIS").size());
        assertEquals(1, exploracionOsmService.explorar(39.4699, -0.3763, 5.0, "SKATE").size());
        assertEquals(1, exploracionOsmService.explorar(39.4699, -0.3763, 5.0, "ESCALADA").size());
        // Ping-pong tiene también POLIDEPORTIVO como actividad secundaria
        assertEquals(5, exploracionOsmService.explorar(39.4699, -0.3763, 5.0, "POLIDEPORTIVO").size());
    }

    @Test
    @SuppressWarnings("unchecked")
    void ocultaPiscinasParticularesYReparteLosResultadosPorActividad() throws Exception {
        StringBuilder elementos = new StringBuilder("""
                {"type":"node","id":1,"lat":39.4699,"lon":-0.3763,"tags":{"leisure":"swimming_pool"}},
                {"type":"node","id":2,"lat":39.4699,"lon":-0.3763,"tags":{"leisure":"pitch","sport":"padel","access":"private"}},
                {"type":"node","id":3,"lat":39.4699,"lon":-0.3763,"tags":{"leisure":"swimming_pool","name":"Piscina Municipal"}},
                {"type":"node","id":4,"lat":39.4750,"lon":-0.3763,"tags":{"sport":"climbing","name":"Roco"}}
                """);
        for (int i = 0; i < ExploracionOsmService.MAX_POR_ACTIVIDAD + 20; i++) {
            elementos.append(",{\"type\":\"node\",\"id\":").append(100 + i)
                    .append(",\"lat\":39.4699,\"lon\":-0.3763,\"tags\":{\"leisure\":\"pitch\",\"sport\":\"paddle_tennis\"}}");
        }
        HttpResponse<String> respuesta = mock(HttpResponse.class);
        when(respuesta.statusCode()).thenReturn(200);
        when(respuesta.body()).thenReturn("{\"elements\":[" + elementos + "]}");
        when(mockHttpClient.send(any(), any(HttpResponse.BodyHandler.class))).thenReturn(respuesta);
        when(centroPrivadoBaseRepository.findAll()).thenReturn(List.of());
        when(lugarPublicoBaseRepository.findAll()).thenReturn(List.of());

        List<LugarExploracionDTO> todos = exploracionOsmService.explorar(39.4699, -0.3763, 5.0, "TODOS");

        assertFalse(todos.stream().anyMatch(l -> l.getOsmId() <= 2L));
        assertTrue(todos.stream().anyMatch(l -> l.getOsmId() == 3L));
        // el rocódromo, más lejano, no lo expulsan las pistas de pádel
        assertTrue(todos.stream().anyMatch(l -> l.getOsmId() == 4L));
        assertEquals(ExploracionOsmService.MAX_POR_ACTIVIDAD,
                todos.stream().filter(l -> "PADEL".equals(l.getCategoria())).count());
    }

    @Test
    @SuppressWarnings("unchecked")
    void componeElNombreDeLosSitiosSinNombreConLaCalleCercana() throws Exception {
        HttpResponse<String> respuesta = mock(HttpResponse.class);
        when(respuesta.statusCode()).thenReturn(200);
        when(respuesta.body()).thenReturn("""
                {"elements":[
                  {"type":"node","id":1,"lat":39.4700,"lon":-0.3760,"tags":{"leisure":"pitch","sport":"tennis"}},
                  {"type":"node","id":2,"lat":39.4900,"lon":-0.3760,"tags":{"leisure":"fitness_station"}}
                ]}
                """);
        HttpResponse<String> calles = mock(HttpResponse.class);
        when(calles.statusCode()).thenReturn(200);
        when(calles.body()).thenReturn("""
                {"elements":[
                  {"type":"way","id":9,"tags":{"highway":"residential","name":"Calle Mayor"},
                   "geometry":[{"lat":39.4701,"lon":-0.3780},{"lat":39.4701,"lon":-0.3740}]}
                ]}
                """);
        when(mockHttpClient.send(any(), any(HttpResponse.BodyHandler.class))).thenReturn(respuesta, calles);
        when(centroPrivadoBaseRepository.findAll()).thenReturn(List.of());
        when(lugarPublicoBaseRepository.findAll()).thenReturn(List.of());

        List<LugarExploracionDTO> res = exploracionOsmService.explorar(39.4699, -0.3763, 5.0, "TODOS");

        assertEquals(2, res.size());
        assertEquals("Pista de tenis · Calle Mayor", res.get(0).getNombre());
        assertEquals("Calle Mayor", res.get(0).getDireccion());
        assertEquals("Zona de calistenia", res.get(1).getNombre());
    }

    @Test
    @SuppressWarnings("unchecked")
    void consultaOverpassIncluyeEtiquetasAprobadasUserAgentYNoJuegosDeMesa() throws Exception {
        HttpResponse<String> mockResponse = mock(HttpResponse.class);
        when(mockResponse.statusCode()).thenReturn(200);
        when(mockResponse.body()).thenReturn("{\"elements\":[]}");
        ArgumentCaptor<HttpRequest> requestCaptor = ArgumentCaptor.forClass(HttpRequest.class);
        when(mockHttpClient.send(requestCaptor.capture(), any(HttpResponse.BodyHandler.class))).thenReturn(mockResponse);
        when(centroPrivadoBaseRepository.findAll()).thenReturn(List.of());
        when(lugarPublicoBaseRepository.findAll()).thenReturn(List.of());

        exploracionOsmService.explorar(38.9904, -0.5207, 3.0, "TODOS");

        HttpRequest enviada = requestCaptor.getValue();
        String userAgent = enviada.headers().firstValue("User-Agent").orElse("");
        assertTrue(userAgent.contains("Digital-FIT/2.0"));
        assertEquals("https://overpass-api.de/api/interpreter", enviada.uri().toString());

        String body = leerCuerpo(enviada);
        String queryDecodificada = URLDecoder.decode(body.replaceFirst("^data=", ""), StandardCharsets.UTF_8);
        assertTrue(queryDecodificada.contains("calisthenics|table_tennis|padel|paddle_tennis|tennis|skateboard|climbing"));
        assertFalse(queryDecodificada.contains("shop=games"));
        assertFalse(queryDecodificada.contains("club=games"));
        assertFalse(queryDecodificada.contains("amusement_arcade"));
        assertFalse(queryDecodificada.contains("board_game"));
        verify(mockHttpClient, times(1)).send(any(), any());
    }

    private String leerCuerpo(HttpRequest request) throws Exception {
        CompletableFuture<String> futuro = new CompletableFuture<>();
        request.bodyPublisher().orElseThrow().subscribe(new Flow.Subscriber<>() {
            private final StringBuilder sb = new StringBuilder();

            @Override
            public void onSubscribe(Flow.Subscription subscription) {
                subscription.request(Long.MAX_VALUE);
            }

            @Override
            public void onNext(ByteBuffer item) {
                sb.append(StandardCharsets.UTF_8.decode(item));
            }

            @Override
            public void onError(Throwable throwable) {
                futuro.completeExceptionally(throwable);
            }

            @Override
            public void onComplete() {
                futuro.complete(sb.toString());
            }
        });
        return futuro.get();
    }

    @Test
    @SuppressWarnings("unchecked")
    void noCacheaFalloDeOverpassYDegradaConLugaresLocales() throws Exception {
        HttpResponse<String> fallo503 = mock(HttpResponse.class);
        when(fallo503.statusCode()).thenReturn(503);
        HttpResponse<String> ok200 = mock(HttpResponse.class);
        when(ok200.statusCode()).thenReturn(200);
        when(ok200.body()).thenReturn("""
                {"elements":[{"type":"node","id":500,"lat":39.4700,"lon":-0.3760,
                  "tags":{"name":"Padel Turia","sport":"padel","addr:street":"Calle Ruz"}}]}
                """);

        when(mockHttpClient.send(any(), any(HttpResponse.BodyHandler.class))).thenReturn(fallo503, ok200);
        when(centroPrivadoBaseRepository.findAll()).thenReturn(List.of(gymTest));
        when(lugarPublicoBaseRepository.findAll()).thenReturn(List.of());

        List<LugarExploracionDTO> primerIntento = exploracionOsmService.explorar(39.4700, -0.3760, 5.0, "TODOS");
        assertEquals(1, primerIntento.size());
        assertEquals("LOCAL_PRIVADO", primerIntento.get(0).getTipoOrigen());

        List<LugarExploracionDTO> segundoIntento = exploracionOsmService.explorar(39.4700, -0.3760, 5.0, "TODOS");
        assertEquals(2, segundoIntento.size());
        assertTrue(segundoIntento.stream().anyMatch(l -> l.getOsmId() != null && l.getOsmId() == 500L));
        verify(mockHttpClient, times(2)).send(any(), any());
    }

    @Test
    void rechazaParametrosFueraDeRangoOActividadNoAdmitida() {
        assertThrows(ErrorArgumentoException.class, () -> exploracionOsmService.explorar(91.0, 0.0, 5.0, null));
        assertThrows(ErrorArgumentoException.class, () -> exploracionOsmService.explorar(39.4, -181.0, 5.0, null));
        assertThrows(ErrorArgumentoException.class, () -> exploracionOsmService.explorar(39.4, -0.3, 0.0, null));
        assertThrows(ErrorArgumentoException.class, () -> exploracionOsmService.explorar(39.4, -0.3, 25.0, null));
        assertThrows(ErrorArgumentoException.class, () -> exploracionOsmService.explorar(39.4, -0.3, 5.0, "JUEGOS_MESA"));
    }

    @Test
    @SuppressWarnings("unchecked")
    void direccionOsmSinCiudadNoInventaValencia() throws Exception {
        String jsonOverpass = """
                {"elements":[{"type":"node","id":701,"lat":38.9904,"lon":-0.5207,
                  "tags":{"name":"Pista Xativa","leisure":"pitch","sport":"padel","addr:street":"Calle Mayor","addr:housenumber":"12"}}]}
                """;
        HttpResponse<String> mockResponse = mock(HttpResponse.class);
        when(mockResponse.statusCode()).thenReturn(200);
        when(mockResponse.body()).thenReturn(jsonOverpass);
        when(mockHttpClient.send(any(), any(HttpResponse.BodyHandler.class))).thenReturn(mockResponse);
        when(lugarPublicoBaseRepository.findAll()).thenReturn(List.of());

        List<LugarExploracionDTO> res = exploracionOsmService.explorar(38.9904, -0.5207, 3.0, "PADEL");
        assertEquals(1, res.size());
        assertEquals("Calle Mayor 12", res.get(0).getDireccion());
        assertNull(res.get(0).getAcceso());
    }

    @Test
    @SuppressWarnings("unchecked")
    void obtenerSitioOsmPorReferenciaConsultaSiempreOverpassIgnorandoCache() throws Exception {
        String jsonZona = """
                {"elements":[{"type":"way","id":901,"center":{"lat":39.4700,"lon":-0.3760},
                  "tags":{"name":"Nombre En Cache","addr:street":"Calle Ruz","leisure":"pitch","sport":"padel"}}]}
                """;
        String jsonPuntualActualizado = """
                {"elements":[{"type":"way","id":901,"center":{"lat":39.4700,"lon":-0.3760},
                  "tags":{"name":"Nombre Actualizado En Overpass","addr:street":"Calle Ruz","leisure":"pitch","sport":"padel","access":"public"}}]}
                """;
        HttpResponse<String> respZona = mock(HttpResponse.class);
        when(respZona.statusCode()).thenReturn(200);
        when(respZona.body()).thenReturn(jsonZona);

        HttpResponse<String> respPuntual = mock(HttpResponse.class);
        when(respPuntual.statusCode()).thenReturn(200);
        when(respPuntual.body()).thenReturn(jsonPuntualActualizado);

        ArgumentCaptor<HttpRequest> captor = ArgumentCaptor.forClass(HttpRequest.class);
        when(mockHttpClient.send(captor.capture(), any(HttpResponse.BodyHandler.class))).thenReturn(respZona, respPuntual);
        when(centroPrivadoBaseRepository.findAll()).thenReturn(List.of());
        when(lugarPublicoBaseRepository.findAll()).thenReturn(List.of());

        // 1) Poblar cacheOverpass mediante explorar
        List<LugarExploracionDTO> zona = exploracionOsmService.explorar(39.4700, -0.3760, 5.0, "TODOS");
        assertEquals(1, zona.size());
        assertEquals("Nombre En Cache", zona.get(0).getNombre());

        // 2) obtenerSitioOsmPorReferencia debe ignorar caché y consultar way(901) en Overpass
        LugarExploracionDTO fresco = exploracionOsmService.obtenerSitioOsmPorReferencia(new ReferenciaOsm(TipoElementoOsm.WAY, 901L));
        assertEquals("Nombre Actualizado En Overpass", fresco.getNombre());
        assertEquals("public", fresco.getAcceso());

        verify(mockHttpClient, times(2)).send(any(), any());
        String bodyPuntual = URLDecoder.decode(leerCuerpo(captor.getAllValues().get(1)).replaceFirst("^data=", ""), StandardCharsets.UTF_8);
        assertTrue(bodyPuntual.contains("way(901);out center tags;"));
    }

    @Test
    @SuppressWarnings("unchecked")
    void obtenerSitioOsmPorReferenciaLanza503SiOverpassFallaY404SiNoExiste() throws Exception {
        HttpResponse<String> resp503 = mock(HttpResponse.class);
        when(resp503.statusCode()).thenReturn(503);

        HttpResponse<String> respVacia = mock(HttpResponse.class);
        when(respVacia.statusCode()).thenReturn(200);
        when(respVacia.body()).thenReturn("{\"elements\":[]}");

        when(mockHttpClient.send(any(), any(HttpResponse.BodyHandler.class))).thenReturn(resp503, respVacia);

        ReferenciaOsm ref = new ReferenciaOsm(TipoElementoOsm.NODE, 777L);
        assertThrows(ServicioExternoNoDisponibleException.class, () -> exploracionOsmService.obtenerSitioOsmPorReferencia(ref));
        assertThrows(RecursoNoEncontradoException.class, () -> exploracionOsmService.obtenerSitioOsmPorReferencia(ref));
    }

    @Test
    @SuppressWarnings("unchecked")
    void unFalloDeConexionConOverpassSeTrataComoServicioNoDisponible() throws Exception {
        when(mockHttpClient.send(any(), any(HttpResponse.BodyHandler.class)))
                .thenThrow(new java.net.ConnectException());

        ReferenciaOsm ref = new ReferenciaOsm(TipoElementoOsm.NODE, 778L);
        assertThrows(ServicioExternoNoDisponibleException.class, () -> exploracionOsmService.obtenerSitioOsmPorReferencia(ref));
    }

    @Test
    void sinCupoNoSeLlamaAOverpass() {
        org.springframework.test.util.ReflectionTestUtils.setField(
                exploracionOsmService, "cupoExterno", new java.util.concurrent.Semaphore(0));

        ReferenciaOsm ref = new ReferenciaOsm(TipoElementoOsm.NODE, 779L);
        assertThrows(ServicioExternoNoDisponibleException.class, () -> exploracionOsmService.obtenerSitioOsmPorReferencia(ref));
        org.mockito.Mockito.verifyNoInteractions(mockHttpClient);
    }

    @Test
    @SuppressWarnings("unchecked")
    void unSitioConNombreSinDireccionRecibeLaCalleCercanaYSusDeportes() throws Exception {
        HttpResponse<String> zona = mock(HttpResponse.class);
        when(zona.statusCode()).thenReturn(200);
        when(zona.body()).thenReturn("""
                {"elements":[{"type":"node","id":600,"lat":39.4700,"lon":-0.3760,
                  "tags":{"name":"Piscina Norte","leisure":"swimming_pool","sport":"swimming;multi"}}]}
                """);
        HttpResponse<String> calles = mock(HttpResponse.class);
        when(calles.statusCode()).thenReturn(200);
        when(calles.body()).thenReturn("""
                {"elements":[{"type":"way","id":1,"tags":{"highway":"residential","name":"Calle Ruz"},
                  "geometry":[{"lat":39.4700,"lon":-0.3762},{"lat":39.4700,"lon":-0.3758}]}]}
                """);
        when(mockHttpClient.send(any(), any(HttpResponse.BodyHandler.class))).thenReturn(zona, calles);
        when(centroPrivadoBaseRepository.findAll()).thenReturn(List.of());
        when(lugarPublicoBaseRepository.findAll()).thenReturn(List.of());

        LugarExploracionDTO piscina = exploracionOsmService.explorar(39.4700, -0.3760, 1.0, "TODOS").get(0);

        assertEquals("Piscina Norte", piscina.getNombre());
        assertEquals("Calle Ruz", piscina.getDireccion());
        assertEquals(List.of("swimming", "multi"), piscina.getDeportes());
    }

    @Test
    @SuppressWarnings("unchecked")
    void siElServidorPrincipalNoConectaSePruebaElDeReserva() throws Exception {
        java.net.http.HttpResponse<String> vacia = org.mockito.Mockito.mock(java.net.http.HttpResponse.class);
        org.mockito.Mockito.when(vacia.statusCode()).thenReturn(200);
        org.mockito.Mockito.when(vacia.body()).thenReturn("{\"elements\":[]}");
        org.mockito.Mockito.doThrow(new java.net.ConnectException()).doReturn(vacia)
                .when(mockHttpClient).send(any(), any());

        new ExploracionOsmService(org.mockito.Mockito.mock(com.example.digital_fit.repository.CentroPrivado.CentroPrivadoBaseRepository.class),
                org.mockito.Mockito.mock(com.example.digital_fit.repository.LugarPublico.LugarPublicoBaseRepository.class),
                mockHttpClient, "https://uno.invalid/api,https://dos.invalid/api")
                .explorar(39.47, -0.37, 3.0, null);

        verify(mockHttpClient, times(2)).send(any(), any());
    }
}
