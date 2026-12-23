package com.example.digital_fit.service.Explorar;

import tools.jackson.databind.JsonNode;

import java.util.List;

/** Nombre legible para los sitios que OpenStreetMap tiene sin nombre: qué son y en qué parque o calle están. */
final class NombresOsm {

    private static final double MAX_CALLE_M = 60;
    private static final double MAX_PARQUE_M = 150;

    private NombresOsm() {
    }

    /** Parque o calle más cercanos, o {@code null}. El parque que contiene el punto gana a cualquier calle. */
    static String lugarCercano(double lat, double lon, List<JsonNode> referencias) {
        double escalaX = 111_320 * Math.cos(Math.toRadians(lat));
        String calle = null;
        String parque = null;
        double mejorCalle = MAX_CALLE_M;
        double mejorParque = MAX_PARQUE_M;

        for (JsonNode referencia : referencias) {
            boolean esCalle = referencia.path("tags").has("highway");
            JsonNode puntos = referencia.path("geometry");
            double distancia = Double.MAX_VALUE;
            boolean dentro = false;
            double ax = 0;
            double ay = 0;
            for (int i = 0; i < puntos.size(); i++) {
                double bx = (puntos.get(i).path("lon").asDouble() - lon) * escalaX;
                double by = (puntos.get(i).path("lat").asDouble() - lat) * 110_540;
                if (i > 0) {
                    distancia = Math.min(distancia, distanciaAlSegmento(ax, ay, bx, by));
                    // cruces de una semirrecta desde el punto: número impar = está dentro del parque
                    if ((ay > 0) != (by > 0) && ax - ay * (bx - ax) / (by - ay) > 0) {
                        dentro = !dentro;
                    }
                }
                ax = bx;
                ay = by;
            }
            String nombre = referencia.path("tags").path("name").asText("").trim();
            if (nombre.isBlank()) {
                continue;
            }
            if (!esCalle && dentro) {
                return nombre;
            }
            if (esCalle && distancia <= mejorCalle) {
                mejorCalle = distancia;
                calle = nombre;
            } else if (!esCalle && distancia <= mejorParque) {
                mejorParque = distancia;
                parque = nombre;
            }
        }
        return calle != null ? calle : parque;
    }

    /** Qué es el sitio: el deporte concreto de la pista si se sabe, y si no la categoría. */
    static String tipoDeSitio(String categoria, String deporte) {
        String primero = deporte.split("[;,]")[0].trim();
        if ("soccer".equals(primero)) {
            return "Campo de fútbol";
        }
        if ("basketball".equals(primero)) {
            return "Pista de baloncesto";
        }
        return switch (categoria) {
            case "CALISTENIA" -> "Zona de calistenia";
            case "PING_PONG" -> "Mesa de ping-pong";
            case "PADEL" -> "Pista de pádel";
            case "TENIS" -> "Pista de tenis";
            case "SKATE" -> "Zona de skate";
            case "ESCALADA" -> "Zona de escalada";
            case "PISCINA" -> "Piscina";
            case "GIMNASIO" -> "Gimnasio";
            case "POLIDEPORTIVO" -> "Pista deportiva";
            default -> "Zona deportiva";
        };
    }

    private static double distanciaAlSegmento(double ax, double ay, double bx, double by) {
        double dx = bx - ax;
        double dy = by - ay;
        double largo = dx * dx + dy * dy;
        double t = largo == 0 ? 0 : Math.clamp(-(ax * dx + ay * dy) / largo, 0.0, 1.0);
        return Math.hypot(ax + t * dx, ay + t * dy);
    }
}
