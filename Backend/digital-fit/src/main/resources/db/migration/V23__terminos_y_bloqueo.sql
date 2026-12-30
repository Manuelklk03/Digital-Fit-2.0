-- Aceptación de los términos en el alta y bloqueo de cuentas por un administrador.
ALTER TABLE usuarios ADD COLUMN bloqueado BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE usuarios ADD COLUMN terminos_aceptados TIMESTAMP WITH TIME ZONE;
