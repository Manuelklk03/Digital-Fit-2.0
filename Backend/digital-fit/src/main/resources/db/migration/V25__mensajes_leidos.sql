-- Aviso de mensajes privados sin leer. Los que ya existían se dan por leídos.
ALTER TABLE mensajes_chat ADD COLUMN leido BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE mensajes_chat SET leido = TRUE;
