-- ===================================================================
-- V9__neutralizar_admin_demo.sql - Retira el acceso de la cuenta demo admin1
-- Su contraseña (Admin123!) era pública: estaba en docs, en V3/V5 y en el login.
-- No se borra la cuenta: las claves foráneas de usuarios son ON DELETE CASCADE
-- y se perdería todo lo que posea. Solo se deja la contraseña inutilizable
-- (no es un hash bcrypt, así que ninguna contraseña la satisface).
-- Antes de aplicarla en un entorno real debe existir otro administrador
-- (variables ADMIN_INICIAL_USERNAME, ADMIN_INICIAL_EMAIL y ADMIN_INICIAL_PASSWORD).
-- ===================================================================
UPDATE usuarios
SET password = '!cuenta-desactivada'
WHERE username = 'admin1';
