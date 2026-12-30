-- Descanso entre series, en segundos. Opcional: las rutinas que ya existen se quedan sin él.
ALTER TABLE entrenamiento_base_ejercicios ADD COLUMN descanso INTEGER;
ALTER TABLE entrenamiento_usuario_ejercicios ADD COLUMN descanso INTEGER;
