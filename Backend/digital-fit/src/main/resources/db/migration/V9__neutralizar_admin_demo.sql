-- ===================================================================
-- V9__neutralizar_admin_demo.sql - Retira el acceso de la cuenta demo admin1
-- Su contraseña (Admin123!) era pública: estaba en docs, en V3/V5 y en el login.
-- No se borra la cuenta: las claves foráneas de usuarios son ON DELETE CASCADE
-- y se perdería todo lo que posea. Se sustituye la contraseña por un valor aleatorio
-- que no es un hash bcrypt, así que ninguna contraseña lo satisface.
-- Antes de aplicarla en un entorno real debe existir otro administrador
-- (variables ADMIN_INICIAL_USERNAME, ADMIN_INICIAL_EMAIL y ADMIN_INICIAL_PASSWORD).
-- ===================================================================
UPDATE usuarios
SET password = gen_random_uuid()::text
WHERE username = 'admin1';
