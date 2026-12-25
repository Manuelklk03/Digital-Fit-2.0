-- Aparte de usuarios para no cargar la imagen en cada petición autenticada. Se borra con la cuenta.
CREATE TABLE fotos_perfil (
    usuario_id BIGINT PRIMARY KEY REFERENCES usuarios (id) ON DELETE CASCADE,
    datos      TEXT NOT NULL
);
