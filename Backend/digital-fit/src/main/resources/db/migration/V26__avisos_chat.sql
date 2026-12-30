-- Avisos del chat general (apagados de serie) y chats privados silenciados.
ALTER TABLE usuarios ADD COLUMN avisos_general BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE usuarios ADD COLUMN general_visto BIGINT NOT NULL DEFAULT 0;
CREATE TABLE chats_silenciados (
    usuario_id BIGINT NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    amigo_id BIGINT NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    PRIMARY KEY (usuario_id, amigo_id)
);
