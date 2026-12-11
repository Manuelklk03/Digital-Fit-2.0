-- ===================================================================
-- V8__avisos_sitios_sin_verificar.sql
-- Bloque 8.M4: avisos de sitios ausentes en OSM («Sin verificar»),
-- reportes de abuso y soporte de avisos / referencia obsoleta en mis_sitios_osm
-- ===================================================================

CREATE TABLE IF NOT EXISTS avisos_sitios (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    nombre VARCHAR(120) NOT NULL,
    actividad VARCHAR(32) NOT NULL,
    latitud DOUBLE PRECISION NOT NULL,
    longitud DOUBLE PRECISION NOT NULL,
    direccion_aproximada VARCHAR(255),
    nota_autor VARCHAR(500),
    estado VARCHAR(24) NOT NULL CHECK (estado IN ('SIN_VERIFICAR', 'EN_REVISION', 'RESUELTO', 'RECHAZADO', 'DUPLICADO')),
    nota_osm_url VARCHAR(500),
    osm_resuelto_tipo VARCHAR(16) CHECK (osm_resuelto_tipo IN ('NODE', 'WAY', 'RELATION')),
    osm_resuelto_id BIGINT CHECK (osm_resuelto_id > 0),
    aviso_duplicado_de_id BIGINT REFERENCES avisos_sitios(id) ON DELETE SET NULL,
    moderado_por_id BIGINT REFERENCES usuarios(id) ON DELETE SET NULL,
    comentario_moderacion VARCHAR(500),
    fecha_moderacion TIMESTAMP,
    fecha_resolucion TIMESTAMP,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_avisos_resolucion_osm_completa CHECK (
        (osm_resuelto_tipo IS NULL AND osm_resuelto_id IS NULL)
        OR (osm_resuelto_tipo IS NOT NULL AND osm_resuelto_id IS NOT NULL)
    ),
    CONSTRAINT chk_avisos_sin_autoduplicado CHECK (
        aviso_duplicado_de_id IS NULL OR aviso_duplicado_de_id <> id
    )
);

CREATE INDEX IF NOT EXISTS idx_avisos_sitios_estado ON avisos_sitios (estado);
CREATE INDEX IF NOT EXISTS idx_avisos_sitios_usuario_estado ON avisos_sitios (usuario_id, estado);

CREATE TABLE IF NOT EXISTS reportes_abuso_aviso (
    id BIGSERIAL PRIMARY KEY,
    aviso_id BIGINT NOT NULL REFERENCES avisos_sitios(id) ON DELETE CASCADE,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    motivo VARCHAR(300) NOT NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_reporte_abuso_aviso_usuario UNIQUE (aviso_id, usuario_id)
);

ALTER TABLE mis_sitios_osm
    ALTER COLUMN osm_tipo DROP NOT NULL,
    ALTER COLUMN osm_id DROP NOT NULL,
    ADD COLUMN IF NOT EXISTS aviso_sitio_id BIGINT REFERENCES avisos_sitios(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS referencia_obsoleta BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS motivo_obsolescencia VARCHAR(255);

ALTER TABLE mis_sitios_osm
    ADD CONSTRAINT chk_mis_sitios_referencia_valida CHECK (
        (osm_tipo IS NOT NULL AND osm_id IS NOT NULL AND osm_id > 0)
        OR (aviso_sitio_id IS NOT NULL)
        OR (referencia_obsoleta = TRUE)
    );

ALTER TABLE mis_sitios_osm
    ADD CONSTRAINT uk_mis_sitios_usuario_aviso UNIQUE (usuario_id, aviso_sitio_id);
