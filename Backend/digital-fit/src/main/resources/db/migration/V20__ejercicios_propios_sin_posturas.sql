-- Se retira el maniquí: las posturas dejan de ser obligatorias. No se borra ningún dato.
ALTER TABLE ejercicios_propios ALTER COLUMN posturas DROP NOT NULL;
