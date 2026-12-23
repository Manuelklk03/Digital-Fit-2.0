-- Retira las cuentas de prueba sembradas en V3; su contraseña es pública.
-- Su contenido se borra en cascada. El administrador real se crea con ADMIN_INICIAL_*.
DELETE FROM usuarios WHERE username IN ('admin1', 'usuario1');
