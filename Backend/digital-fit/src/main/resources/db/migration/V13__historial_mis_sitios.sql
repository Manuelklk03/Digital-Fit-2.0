-- Una sesión del historial puede apuntar a un sitio guardado en «Mis sitios».
ALTER TABLE historial_entrenamientos
    ADD COLUMN mi_sitio_id BIGINT REFERENCES mis_sitios_osm (id) ON DELETE SET NULL;
