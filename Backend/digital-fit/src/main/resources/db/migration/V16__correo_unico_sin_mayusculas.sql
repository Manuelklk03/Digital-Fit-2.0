-- La recuperación busca el correo sin distinguir mayúsculas: el alta tampoco puede distinguirlas.
CREATE UNIQUE INDEX IF NOT EXISTS ux_usuarios_email_minusculas ON usuarios (LOWER(email));
