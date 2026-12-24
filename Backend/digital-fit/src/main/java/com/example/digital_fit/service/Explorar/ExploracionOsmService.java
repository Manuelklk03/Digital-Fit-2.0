package com.example.digital_fit.service.Explorar;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.locks.ReentrantLock;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.example.digital_fit.dto.Explorar.LugarExploracionDTO;
import com.example.digital_fit.exception.ErrorArgumentoException;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.exception.ServicioExternoNoDisponibleException;
import com.example.digital_fit.model.CentroPrivado.CentroPrivadoBase;
import com.example.digital_fit.model.Enums.TipoElementoOsm;
import com.example.digital_fit.model.Enums.TipoLugarPublico;
import com.example.digital_fit.model.Explorar.ReferenciaOsm;
import com.example.digital_fit.model.LugarPublico.LugarPublicoBase;
import com.example.digital_fit.repository.CentroPrivado.CentroPrivadoBaseRepository;
import com.example.digital_fit.repository.LugarPublico.LugarPublicoBaseRepository;
import java.util.stream.Collectors;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class ExploracionOsmService {

    private static final Logger log = LoggerFactory.getLogger(ExploracionOsmService.class);
    private static final String DEFAULT_OVERPASS_URL = "https://overpass-api.de/api/interpreter,"
            + "https://maps.mail.ru/osm/tools/overpass/api/interpreter";
    private static final String USER_AGENT = "Digital-FIT/2.0 (+https://github.com/Manuelklk03/Digital-Fit-Proyecto)";
    private static final long RATE_LIMIT_MS = 1000L;
    private static final String SIN_DIRECCION = "";
    public static final double RADIO_DEFECTO_KM = 5.0;
    public static final double RADIO_MAX_KM = 20.0;
    public static final int MAX_RESULTADOS = 150;
    /** Sin filtro, tope por actividad: así las pistas, muy numerosas, no expulsan al resto. */
    public static final int MAX_POR_ACTIVIDAD = 40;

    public static final String CAT_GIMNASIO = "GIMNASIO";
    public static final String CAT_CALISTENIA = "CALISTENIA";
    public static final String CAT_POLIDEPORTIVO = "POLIDEPORTIVO";
    public static final String CAT_PISCINA = "PISCINA";
    public static final String CAT_PING_PONG = "PING_PONG";
    public static final String CAT_PADEL = "PADEL";
    public static final String CAT_TENIS = "TENIS";
    public static final String CAT_SKATE = "SKATE";
    public static final String CAT_ESCALADA = "ESCALADA";
    public static final String CAT_OTRO = "OTRO";

    public static final Set<String> ACTIVIDADES_VALIDAS = Set.of(
            CAT_GIMNASIO, CAT_CALISTENIA, CAT_POLIDEPORTIVO, CAT_PISCINA,
            CAT_PING_PONG, CAT_PADEL, CAT_TENIS, CAT_SKATE, CAT_ESCALADA, CAT_OTRO);

    private final CentroPrivadoBaseRepository centroPrivadoBaseRepository;
    private final LugarPublicoBaseRepository lugarPublicoBaseRepository;
    private final HttpClient httpClient;
    private final String overpassUrl;
    private final ObjectMapper objectMapper = new ObjectMapper();

    // Caché geográfica en memoria para evitar saturar Overpass
    private final Map<String, List<LugarExploracionDTO>> cacheOverpass = new ConcurrentHashMap<>();
    /** Calle o parque de cada sitio sin nombre ya consultado; "" si no tiene ninguno cerca. */
    private final Map<ReferenciaOsm, String> cacheCercanias = new ConcurrentHashMap<>();
    private final AtomicLong ultimaPeticionOverpassMs = new AtomicLong(0);
    private final ReentrantLock rateLimitLock = new ReentrantLock();

    @Autowired
    public ExploracionOsmService(CentroPrivadoBaseRepository centroPrivadoBaseRepository,
                                 LugarPublicoBaseRepository lugarPublicoBaseRepository,
                                 @Value("${app.osm.overpass-url:" + DEFAULT_OVERPASS_URL + "}") String overpassUrl) {
        this(centroPrivadoBaseRepository, lugarPublicoBaseRepository,
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(6)).build(),
                overpassUrl);
    }

    public ExploracionOsmService(CentroPrivadoBaseRepository centroPrivadoBaseRepository,
                                 LugarPublicoBaseRepository lugarPublicoBaseRepository,
                                 HttpClient httpClient) {
        this(centroPrivadoBaseRepository, lugarPublicoBaseRepository, httpClient, DEFAULT_OVERPASS_URL.split(",")[0]);
    }

    public ExploracionOsmService(CentroPrivadoBaseRepository centroPrivadoBaseRepository,
                                 LugarPublicoBaseRepository lugarPublicoBaseRepository,
                                 HttpClient httpClient,
                                 String overpassUrl) {
        this.centroPrivadoBaseRepository = centroPrivadoBaseRepository;
        this.lugarPublicoBaseRepository = lugarPublicoBaseRepository;
        this.httpClient = httpClient;
        this.overpassUrl = (overpassUrl == null || overpassUrl.isBlank()) ? DEFAULT_OVERPASS_URL : overpassUrl;
    }

    public List<LugarExploracionDTO> explorar(Double latitud, Double longitud, Double radioKm, String categoriaFiltro) {
        if (latitud == null || longitud == null) {
            return List.of();
        }
        validarCoordenadas(latitud, longitud);

        double radio = validarYResolverRadio(radioKm);
        String categoria = validarYNormalizarActividad(categoriaFiltro);

        List<LugarExploracionDTO> resultados = new ArrayList<>();
        Set<ReferenciaOsm> referenciasOsm = new HashSet<>();

        // 1. Incorporar lugares propios de la base de datos local
        agregarLugaresLocales(latitud, longitud, radio, categoria, resultados);

        // 2. Incorporar puntos de OpenStreetMap (Overpass) con caché
        agregarLugaresOsm(latitud, longitud, radio, categoria, resultados, referenciasOsm);

        // 3. Ordenar por distancia geodésica ascendente
        resultados.sort(Comparator.comparing(
                LugarExploracionDTO::getDistanciaKm,
                Comparator.nullsLast(Double::compareTo)));

        List<LugarExploracionDTO> visibles = limitar(resultados, categoria);
        // Solo se buscan las calles de lo que se va a mostrar: para toda la zona Overpass no llega a tiempo.
        completarNombres(visibles);
        return visibles;
    }

    private List<LugarExploracionDTO> limitar(List<LugarExploracionDTO> resultados, String categoria) {
        if (categoria == null) {
            Map<String, Integer> porActividad = new HashMap<>();
            return resultados.stream()
                    .filter(l -> porActividad.merge(l.getCategoria(), 1, Integer::sum) <= MAX_POR_ACTIVIDAD)
                    .toList();
        }
        return resultados.subList(0, Math.min(resultados.size(), MAX_RESULTADOS));
    }

    /** Añade a los sitios sin nombre el parque o la calle donde están. Si Overpass falla, quedan como están. */
    private void completarNombres(List<LugarExploracionDTO> lugares) {
        List<LugarExploracionDTO> anonimos = lugares.stream()
                .filter(l -> l.getOsmId() != null && (l.isSinNombre() || SIN_DIRECCION.equals(l.getDireccion())))
                .toList();
        List<LugarExploracionDTO> nuevos = anonimos.stream()
                .filter(l -> !cacheCercanias.containsKey(new ReferenciaOsm(l.getOsmTipo(), l.getOsmId())))
                .toList();

        if (!nuevos.isEmpty()) {
            StringBuilder ids = new StringBuilder();
            for (TipoElementoOsm tipo : TipoElementoOsm.values()) {
                String lista = nuevos.stream()
                        .filter(l -> l.getOsmTipo() == tipo)
                        .map(l -> String.valueOf(l.getOsmId()))
                        .collect(Collectors.joining(","));
                if (!lista.isEmpty()) {
                    ids.append(tipo.name().toLowerCase(Locale.ROOT)).append("(id:").append(lista).append(");");
                }
            }
            String query = """
                    [out:json][timeout:15];
                    (%s)->.sitios;
                    (
                      way(around.sitios:60)[highway][name];
                      way(around.sitios:150)[leisure~"^(park|garden)$"][name];
                    );
                    out tags geom;
                    """.formatted(ids);
            JsonNode elementos = pedirOverpass(query, "calles de " + nuevos.size() + " sitios");
            if (elementos != null) {
                List<JsonNode> referencias = new ArrayList<>();
                elementos.forEach(referencias::add);
                if (cacheCercanias.size() > 5000) {
                    cacheCercanias.clear();
                }
                for (LugarExploracionDTO l : nuevos) {
                    String cerca = NombresOsm.lugarCercano(l.getLatitud(), l.getLongitud(), referencias);
                    cacheCercanias.put(new ReferenciaOsm(l.getOsmTipo(), l.getOsmId()), cerca == null ? "" : cerca);
                }
            }
        }

        for (LugarExploracionDTO l : anonimos) {
            String cerca = cacheCercanias.getOrDefault(new ReferenciaOsm(l.getOsmTipo(), l.getOsmId()), "");
            if (cerca.isEmpty()) {
                continue;
            }
            if (l.isSinNombre()) {
                l.setNombre(l.getNombre() + " · " + cerca);
            }
            if (SIN_DIRECCION.equals(l.getDireccion())) {
                l.setDireccion(cerca);
            }
        }
    }

    private void validarCoordenadas(double latitud, double longitud) {
        if (!Double.isFinite(latitud) || latitud < -90.0 || latitud > 90.0) {
            throw new ErrorArgumentoException("La latitud debe estar entre -90 y 90 grados");
        }
        if (!Double.isFinite(longitud) || longitud < -180.0 || longitud > 180.0) {
            throw new ErrorArgumentoException("La longitud debe estar entre -180 y 180 grados");
        }
    }

    private double validarYResolverRadio(Double radioKm) {
        if (radioKm == null) {
            return RADIO_DEFECTO_KM;
        }
        if (!Double.isFinite(radioKm) || radioKm <= 0.0 || radioKm > RADIO_MAX_KM) {
            throw new ErrorArgumentoException("El radio de búsqueda debe ser mayor que 0 y como máximo " + RADIO_MAX_KM + " km");
        }
        return radioKm;
    }

    private String validarYNormalizarActividad(String actividadFiltro) {
        if (actividadFiltro == null || actividadFiltro.trim().isEmpty()) {
            return null;
        }
        String normalizada = actividadFiltro.trim().toUpperCase(Locale.ROOT);
        if ("TODOS".equals(normalizada)) {
            return null;
        }
        if (!ACTIVIDADES_VALIDAS.contains(normalizada)) {
            throw new ErrorArgumentoException("Actividad de exploración no admitida: " + actividadFiltro.trim());
        }
        return normalizada;
    }

    private void agregarLugaresLocales(Double centroLat, Double centroLon, double radioKm, String categoria,
            List<LugarExploracionDTO> resultados) {

        // Centros privados locales
        if (categoria == null || categoria.equals(CAT_GIMNASIO)) {
            List<CentroPrivadoBase> privados = centroPrivadoBaseRepository.findAll();
            for (CentroPrivadoBase cp : privados) {
                if (cp.getLatitud() != null && cp.getLongitud() != null) {
                    double dist = calcularDistanciaKm(centroLat, centroLon, cp.getLatitud(), cp.getLongitud());
                    if (dist <= radioKm) {
                        resultados.add(LugarExploracionDTO.builder()
                                .id(cp.getId())
                                .osmId(cp.getOsmId())
                                .nombre(cp.getNombre())
                                .categoria(CAT_GIMNASIO)
                                .actividades(List.of(CAT_GIMNASIO))
                                .tipoOrigen("LOCAL_PRIVADO")
                                .direccion(cp.getDireccion())
                                .latitud(cp.getLatitud())
                                .longitud(cp.getLongitud())
                                .telefono(cp.getTelefono())
                                .horario(cp.getHorario())
                                .precioMensual(cp.getPrecioMensual())
                                .distanciaKm(dist)
                                .build());
                    }
                }
            }
        }

        // Lugares públicos locales
        List<LugarPublicoBase> publicos = lugarPublicoBaseRepository.findAll();
        for (LugarPublicoBase lp : publicos) {
            if (lp.getLatitud() != null && lp.getLongitud() != null) {
                String catPublico = mapearTipoPublico(lp.getTipo());
                if (categoria == null || categoria.equals(catPublico)) {
                    double dist = calcularDistanciaKm(centroLat, centroLon, lp.getLatitud(), lp.getLongitud());
                    if (dist <= radioKm) {
                        resultados.add(LugarExploracionDTO.builder()
                                .id(lp.getId())
                                .osmId(lp.getOsmId())
                                .nombre(lp.getNombre())
                                .categoria(catPublico)
                                .actividades(List.of(catPublico))
                                .tipoOrigen("LOCAL_PUBLICO")
                                .direccion(lp.getDireccion())
                                .latitud(lp.getLatitud())
                                .longitud(lp.getLongitud())
                                .telefono(lp.getTelefono())
                                .horario(lp.getHorario())
                                .equipamiento(lp.getDescripcion())
                                .distanciaKm(dist)
                                .build());
                    }
                }
            }
        }
    }

    private void agregarLugaresOsm(Double latitud, Double longitud, double radioKm, String categoria,
            List<LugarExploracionDTO> resultados, Set<ReferenciaOsm> referenciasOsm) {

        String claveCache = String.format(Locale.US, "%.2f_%.2f_%.1f", latitud, longitud, radioKm);
        List<LugarExploracionDTO> lugaresOsm = cacheOverpass.get(claveCache);

        if (lugaresOsm == null) {
            ResultadoOverpass respuestaOverpass = consultarOverpass(latitud, longitud, radioKm);
            lugaresOsm = respuestaOverpass.lugares();
            if (respuestaOverpass.exito()) {
                if (cacheOverpass.size() > 50) {
                    cacheOverpass.clear();
                }
                cacheOverpass.put(claveCache, lugaresOsm);
            }
        }

        for (LugarExploracionDTO osm : lugaresOsm) {
            if (!coincideActividad(osm, categoria) || esInstalacionParticular(osm)) {
                continue;
            }

            if (osm.getOsmTipo() == null || osm.getOsmId() == null) {
                continue;
            }
            ReferenciaOsm referencia = new ReferenciaOsm(osm.getOsmTipo(), osm.getOsmId());
            double dist = calcularDistanciaKm(latitud, longitud, osm.getLatitud(), osm.getLongitud());
            if (dist <= radioKm && referenciasOsm.add(referencia)) {
                LugarExploracionDTO copia = LugarExploracionDTO.builder()
                        .osmTipo(osm.getOsmTipo())
                        .osmId(osm.getOsmId())
                        .nombre(osm.getNombre())
                        .categoria(osm.getCategoria())
                        .actividades(osm.getActividades())
                        .tipoOrigen(osm.getTipoOrigen())
                        .direccion(osm.getDireccion())
                        .latitud(osm.getLatitud())
                        .longitud(osm.getLongitud())
                        .telefono(osm.getTelefono())
                        .horario(osm.getHorario())
                        .equipamiento(osm.getEquipamiento())
                .deportes(osm.getDeportes())
                        .acceso(osm.getAcceso())
                        .sinNombre(osm.isSinNombre())
                        .distanciaKm(dist)
                        .build();
                resultados.add(copia);
            }
        }
    }

    /**
     * Piscinas y pistas de casas y urbanizaciones: sin nombre y cerradas al público. En las piscinas,
     * que casi nunca declaran el acceso, sin nombre solo valen las marcadas como abiertas.
     */
    private boolean esInstalacionParticular(LugarExploracionDTO lugar) {
        if (!lugar.isSinNombre()) {
            return false;
        }
        String acceso = lugar.getAcceso();
        if ("private".equals(acceso) || "no".equals(acceso)) {
            return true;
        }
        return CAT_PISCINA.equals(lugar.getCategoria()) && !"yes".equals(acceso) && !"public".equals(acceso);
    }

    private boolean coincideActividad(LugarExploracionDTO lugar, String actividad) {
        if (actividad == null) {
            return true;
        }
        if (actividad.equals(lugar.getCategoria())) {
            return true;
        }
        return lugar.getActividades() != null && lugar.getActividades().contains(actividad);
    }

    private record ResultadoOverpass(boolean exito, List<LugarExploracionDTO> lugares) {
    }

    /**
     * Obtiene la instantánea verificada de un sitio OpenStreetMap concreto por su referencia tipada.
     * Consulta siempre el elemento puntual en Overpass (sin usar la caché geográfica sin TTL)
     * para garantizar una instantánea y una fecha de actualización honestas al momento de guardar.
     */
    public LugarExploracionDTO obtenerSitioOsmPorReferencia(ReferenciaOsm referencia) {
        if (referencia == null) {
            throw new ErrorArgumentoException("La referencia OSM es obligatoria");
        }

        String tipoOverpass = referencia.tipo().name().toLowerCase(Locale.ROOT);
        String query = String.format(Locale.US, "[out:json][timeout:15];%s(%d);out center tags;", tipoOverpass, referencia.id());
        ResultadoOverpass respuesta = ejecutarConsultaOverpass(query, referencia.tipo() + "/" + referencia.id());

        if (!respuesta.exito()) {
            throw new ServicioExternoNoDisponibleException(
                    "OpenStreetMap no respondió al verificar el sitio solicitado. Inténtalo de nuevo más tarde.");
        }

        LugarExploracionDTO sitio = respuesta.lugares().stream()
                .filter(dto -> referencia.tipo() == dto.getOsmTipo()
                        && dto.getOsmId() != null
                        && dto.getOsmId().longValue() == referencia.id())
                .findFirst()
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No se encontró en OpenStreetMap un sitio deportivo válido para "
                                + referencia.tipo() + "/" + referencia.id()));
        completarNombres(List.of(sitio));
        return sitio;
    }

    private ResultadoOverpass consultarOverpass(Double latitud, Double longitud, double radioKm) {
        int radioMetros = (int) Math.round(radioKm * 1000);

        // Una cláusula por clave, con expresión regular: mucho más ligera que una por etiqueta.
        String zona = String.format(Locale.US, "(around:%d,%.6f,%.6f)", radioMetros, latitud, longitud);
        String query = """
                [out:json][timeout:20];
                (
                  nwr%1$s[leisure~"^(fitness_centre|fitness_station|sports_centre|swimming_pool|pitch|track)$"];
                  nwr%1$s[amenity=gym];
                  nwr%1$s[sport~"calisthenics|table_tennis|padel|paddle_tennis|tennis|skateboard|climbing"];
                );
                out center tags;
                """.formatted(zona);

        return ejecutarConsultaOverpass(query, "(" + latitud + ", " + longitud + ")");
    }

    private ResultadoOverpass ejecutarConsultaOverpass(String query, String contextoLog) {
        List<LugarExploracionDTO> encontrados = new ArrayList<>();
        JsonNode elements = pedirOverpass(query, contextoLog);
        if (elements == null) {
            return new ResultadoOverpass(false, encontrados);
        }
        for (JsonNode el : elements) {
            LugarExploracionDTO dto = mapearElementoOsm(el);
            if (dto != null) {
                encontrados.add(dto);
            }
        }
        return new ResultadoOverpass(true, encontrados);
    }

    /** Consultas externas a la vez: sin tope, peticiones anónimas agotan los hilos del servidor. */
    private final java.util.concurrent.Semaphore cupoExterno = new java.util.concurrent.Semaphore(5);

    /** Elementos de la respuesta, o {@code null} si Overpass no contesta o no queda cupo. */
    private JsonNode pedirOverpass(String query, String contextoLog) {
        if (!cupoExterno.tryAcquire()) {
            log.warn("Demasiadas consultas a Overpass a la vez; se omite {}", contextoLog);
            return null;
        }
        try {
            return consultarOverpass(query, contextoLog);
        } finally {
            cupoExterno.release();
        }
    }

    /** Prueba los servidores en orden: desde algunos alojamientos el principal no admite la conexión. */
    private JsonNode consultarOverpass(String query, String contextoLog) {
        aplicarRateLimit();

        for (String url : overpassUrl.split(",")) {
            try {
                HttpRequest request = HttpRequest.newBuilder()
                        .uri(URI.create(url.trim()))
                        .timeout(Duration.ofSeconds(15))
                        .header("Content-Type", "application/x-www-form-urlencoded")
                        .header("User-Agent", USER_AGENT)
                        .POST(HttpRequest.BodyPublishers.ofString("data=" + URLEncoder.encode(query, StandardCharsets.UTF_8)))
                        .build();

                HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                if (response != null && response.statusCode() >= 200 && response.statusCode() < 300 && response.body() != null) {
                    return objectMapper.readTree(response.body()).path("elements");
                }
                if (response != null) {
                    log.warn("Overpass {} respondió con HTTP {} para {}", url, response.statusCode(), contextoLog);
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                log.warn("Petición Overpass interrumpida para {}: {}", contextoLog, e.getMessage());
                return null;
            } catch (Exception e) {
                log.warn("Fallo consultando Overpass {} para {}: {}", url, contextoLog, e.toString());
            }
        }
        return null;
    }

    private LugarExploracionDTO mapearElementoOsm(JsonNode el) {
        JsonNode tags = el.path("tags");
        if (tags.isMissingNode() || tags.isEmpty()) {
            return null;
        }
        if (esTiendaSinInstalacionDeportiva(tags)) {
            return null;
        }

        ReferenciaOsm referencia;
        try {
            TipoElementoOsm tipo = TipoElementoOsm.valueOf(
                    el.path("type").asText("").toUpperCase(Locale.ROOT));
            referencia = new ReferenciaOsm(tipo, el.path("id").asLong(0L));
        } catch (IllegalArgumentException e) {
            return null;
        }
        double lat = el.has("lat") ? el.path("lat").asDouble() : el.path("center").path("lat").asDouble(0.0);
        double lon = el.has("lon") ? el.path("lon").asDouble() : el.path("center").path("lon").asDouble(0.0);

        if (lat == 0.0 && lon == 0.0) {
            return null;
        }

        List<String> actividades = determinarActividades(tags);
        String categoria = actividades.get(0);
        String nombre = tags.path("name").asText("").trim();
        String direccion = construirDireccionDesdeTags(tags);
        boolean sinNombre = nombre.isBlank();
        if (sinNombre) {
            nombre = NombresOsm.tipoDeSitio(categoria, tags.path("sport").asText(""));
        }

        String telefono = primerValorNoVacio(
                tags.path("phone").asText(""),
                tags.path("contact:phone").asText(""));
        String horario = tags.path("opening_hours").asText("");
        String equipamiento = tags.path("description").asText("").trim();
        List<String> deportes = java.util.Arrays.stream(tags.path("sport").asText("").split("[;,]"))
                .map(d -> d.trim().toLowerCase(Locale.ROOT))
                .filter(d -> !d.isEmpty())
                .toList();
        String acceso = tags.path("access").asText("").trim().toLowerCase(Locale.ROOT);

        return LugarExploracionDTO.builder()
                .osmId(referencia.id())
                .osmTipo(referencia.tipo())
                .nombre(nombre)
                .categoria(categoria)
                .actividades(actividades)
                .tipoOrigen("OSM")
                .direccion(direccion)
                .latitud(lat)
                .longitud(lon)
                .telefono(telefono)
                .horario(horario)
                .equipamiento(equipamiento)
                .deportes(deportes)
                .acceso(acceso.isBlank() ? null : acceso)
                .sinNombre(sinNombre)
                .build();
    }

    private boolean esTiendaSinInstalacionDeportiva(JsonNode tags) {
        String shop = tags.path("shop").asText("").trim();
        if (shop.isBlank()) {
            return false;
        }
        String leisure = tags.path("leisure").asText("").trim();
        String amenity = tags.path("amenity").asText("").trim();
        return leisure.isBlank() && !"gym".equalsIgnoreCase(amenity);
    }

    private List<String> determinarActividades(JsonNode tags) {
        String leisure = tags.path("leisure").asText("").trim().toLowerCase(Locale.ROOT);
        String amenity = tags.path("amenity").asText("").trim().toLowerCase(Locale.ROOT);
        String sportRaw = tags.path("sport").asText("").trim().toLowerCase(Locale.ROOT);

        Set<String> detectadas = new LinkedHashSet<>();

        if (!sportRaw.isBlank()) {
            for (String token : sportRaw.split("[;,]")) {
                String sport = token.trim();
                if ("calisthenics".equals(sport)) {
                    detectadas.add(CAT_CALISTENIA);
                } else if ("table_tennis".equals(sport)) {
                    detectadas.add(CAT_PING_PONG);
                } else if ("padel".equals(sport) || "paddle_tennis".equals(sport)) {
                    detectadas.add(CAT_PADEL);
                } else if ("tennis".equals(sport)) {
                    detectadas.add(CAT_TENIS);
                } else if ("climbing".equals(sport)) {
                    detectadas.add(CAT_ESCALADA);
                } else if ("skateboard".equals(sport)) {
                    detectadas.add(CAT_SKATE);
                } else if ("swimming".equals(sport)) {
                    detectadas.add(CAT_PISCINA);
                }
            }
        }

        if ("fitness_station".equals(leisure)) {
            detectadas.add(CAT_CALISTENIA);
        }
        if ("fitness_centre".equals(leisure) || "gym".equals(amenity)) {
            detectadas.add(CAT_GIMNASIO);
        }
        if ("swimming_pool".equals(leisure)) {
            detectadas.add(CAT_PISCINA);
        }
        if ("sports_centre".equals(leisure) || "stadium".equals(leisure)
                || "pitch".equals(leisure) || "track".equals(leisure)) {
            detectadas.add(CAT_POLIDEPORTIVO);
        }

        if (detectadas.isEmpty()) {
            detectadas.add(CAT_OTRO);
        }
        return List.copyOf(detectadas);
    }

    private String mapearTipoPublico(TipoLugarPublico tipo) {
        if (tipo == null) return CAT_OTRO;
        String s = tipo.name().toUpperCase(Locale.ROOT);
        if (s.contains(CAT_CALISTENIA) || s.contains("BARRAS") || s.contains("BIOSALUDABLE")) return CAT_CALISTENIA;
        if (s.contains(CAT_POLIDEPORTIVO) || s.contains("CAMPO") || s.contains("PISTA") || s.contains("MULTIDEPORTE")) return CAT_POLIDEPORTIVO;
        if (s.contains(CAT_PISCINA) || s.contains("REMAR")) return CAT_PISCINA;
        return CAT_OTRO;
    }

    private String construirDireccionDesdeTags(JsonNode tags) {
        String calle = tags.path("addr:street").asText("").trim();
        String numero = tags.path("addr:housenumber").asText("").trim();
        String ciudad = tags.path("addr:city").asText("").trim();

        if (!calle.isBlank()) {
            String base = numero.isBlank() ? calle : calle + " " + numero;
            return ciudad.isBlank() ? base : base + ", " + ciudad;
        }
        return SIN_DIRECCION;
    }

    private String primerValorNoVacio(String... valores) {
        for (String v : valores) {
            if (v != null && !v.trim().isBlank()) {
                return v.trim();
            }
        }
        return "";
    }

    // ReentrantLock en lugar de synchronized: dormir con el monitor tomado es un bug (Sonar java:S2276).
    private void aplicarRateLimit() {
        rateLimitLock.lock();
        try {
            long transcurrido = System.currentTimeMillis() - ultimaPeticionOverpassMs.get();
            if (transcurrido < RATE_LIMIT_MS) {
                try {
                    Thread.sleep(RATE_LIMIT_MS - transcurrido);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
            }
            ultimaPeticionOverpassMs.set(System.currentTimeMillis());
        } finally {
            rateLimitLock.unlock();
        }
    }

    public double calcularDistanciaKm(double lat1, double lon1, double lat2, double lon2) {
        final double R = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return Math.round(R * c * 10.0) / 10.0;
    }
}
