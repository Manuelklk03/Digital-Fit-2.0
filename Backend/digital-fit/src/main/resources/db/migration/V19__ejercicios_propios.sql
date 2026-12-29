-- Ejercicios que crea cada persona, con las dos posturas de su maniquí. Son privados.
CREATE TABLE ejercicios_propios (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    nombre VARCHAR(100) NOT NULL,
    musculo VARCHAR(30) NOT NULL,
    material VARCHAR(30),
    pasos VARCHAR(1500),
    posturas TEXT NOT NULL,
    miniatura TEXT
);

CREATE INDEX idx_ejercicios_propios_usuario ON ejercicios_propios (usuario_id);
