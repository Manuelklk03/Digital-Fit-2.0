-- «Ana» y «ana» no pueden ser dos cuentas distintas.
CREATE UNIQUE INDEX uk_usuarios_username_minusculas ON usuarios (LOWER(username));
