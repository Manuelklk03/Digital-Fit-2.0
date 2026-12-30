-- Amistades (una por pareja) y mensajes privados entre amigos.
CREATE TABLE amistades (
    id BIGSERIAL PRIMARY KEY,
    solicitante_id BIGINT NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    destinatario_id BIGINT NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    aceptada BOOLEAN NOT NULL DEFAULT FALSE,
    CHECK (solicitante_id <> destinatario_id)
);

CREATE UNIQUE INDEX uq_amistades_pareja
    ON amistades (LEAST(solicitante_id, destinatario_id), GREATEST(solicitante_id, destinatario_id));

-- Sin destinatario, el mensaje es del chat general.
ALTER TABLE mensajes_chat ADD COLUMN destinatario_id BIGINT REFERENCES usuarios (id) ON DELETE CASCADE;

CREATE INDEX idx_mensajes_chat_privados ON mensajes_chat (destinatario_id, autor_id);
