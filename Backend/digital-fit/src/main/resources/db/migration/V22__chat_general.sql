-- Chat general: los mensajes caducan a los 30 días y se borran con la cuenta.
CREATE TABLE mensajes_chat (
    id BIGSERIAL PRIMARY KEY,
    autor_id BIGINT NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    texto VARCHAR(500) NOT NULL,
    fecha TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_mensajes_chat_fecha ON mensajes_chat (fecha);

CREATE TABLE mensajes_chat_denuncias (
    mensaje_id BIGINT NOT NULL REFERENCES mensajes_chat (id) ON DELETE CASCADE,
    usuario_id BIGINT NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    PRIMARY KEY (mensaje_id, usuario_id)
);
