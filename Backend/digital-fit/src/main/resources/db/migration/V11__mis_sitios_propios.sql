-- Permite guardar en «Mis sitios» los centros y lugares del catálogo propio, además de los de OpenStreetMap y los avisos.
ALTER TABLE mis_sitios_osm
    ADD COLUMN IF NOT EXISTS centro_base_id BIGINT REFERENCES centros_privados_base(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS lugar_base_id BIGINT REFERENCES lugares_publicos_base(id) ON DELETE CASCADE;

ALTER TABLE mis_sitios_osm DROP CONSTRAINT IF EXISTS chk_mis_sitios_referencia_valida;

ALTER TABLE mis_sitios_osm
    ADD CONSTRAINT chk_mis_sitios_referencia_valida CHECK (
        (osm_tipo IS NOT NULL AND osm_id IS NOT NULL AND osm_id > 0)
        OR (aviso_sitio_id IS NOT NULL)
        OR (centro_base_id IS NOT NULL)
        OR (lugar_base_id IS NOT NULL)
        OR (referencia_obsoleta = TRUE)
    );

ALTER TABLE mis_sitios_osm
    ADD CONSTRAINT uk_mis_sitios_usuario_centro UNIQUE (usuario_id, centro_base_id);

ALTER TABLE mis_sitios_osm
    ADD CONSTRAINT uk_mis_sitios_usuario_lugar UNIQUE (usuario_id, lugar_base_id);
