-- Aviso de mensajes privados sin leer. Los que ya existían se dan por leídos.
ALTER TABLE mensajes_chat ADD COLUMN leido BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE mensajes_chat ALTER COLUMN leido SET DEFAULT FALSE;
