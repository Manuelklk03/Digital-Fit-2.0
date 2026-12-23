-- Nombre que ven los demás y estatua elegida como avatar; el usuario de acceso no cambia.
ALTER TABLE usuarios ADD COLUMN nombre_visible VARCHAR(40);
ALTER TABLE usuarios ADD COLUMN avatar VARCHAR(30);
CREATE UNIQUE INDEX uk_usuarios_nombre_visible ON usuarios (LOWER(nombre_visible));
