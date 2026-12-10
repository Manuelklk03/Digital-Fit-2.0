-- ===================================================================
-- V7__mis_sitios_osm.sql - Tabla de sitios OSM guardados por usuario
-- Bloque 8.M2: asociación usuario <-> (osm_tipo, osm_id) con instantánea
-- ===================================================================

CREATE TABLE IF NOT EXISTS mis_sitios_osm (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    osm_tipo VARCHAR(16) NOT NULL CHECK (osm_tipo IN ('NODE', 'WAY', 'RELATION')),
    osm_id BIGINT NOT NULL CHECK (osm_id > 0),
    estado VARCHAR(24) NOT NULL CHECK (estado IN ('FAVORITO', 'HABITUAL', 'PENDIENTE')),
    nota_privada VARCHAR(1000),
    -- Instantánea mínima para renderizar sin saturar Overpass si el servicio externo falla
    nombre_snapshot VARCHAR(255) NOT NULL,
    latitud_snapshot DOUBLE PRECISION NOT NULL,
    longitud_snapshot DOUBLE PRECISION NOT NULL,
    direccion_snapshot VARCHAR(255),
    actividades_snapshot VARCHAR(500),
    acceso_snapshot VARCHAR(64),
    fecha_actualizacion_osm TIMESTAMP NOT NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_mis_sitios_usuario_osm UNIQUE (usuario_id, osm_tipo, osm_id)
);
