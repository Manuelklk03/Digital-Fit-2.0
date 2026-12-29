-- Ejercicios de cada rutina. El identificador es el de open-exercises-3d; nombres e imágenes los pone la web.
-- Series y repeticiones son orientativas.
CREATE TABLE entrenamiento_base_ejercicios (
    entrenamiento_base_id BIGINT NOT NULL REFERENCES entrenamientos_base (id) ON DELETE CASCADE,
    orden INTEGER NOT NULL,
    ejercicio_id VARCHAR(80) NOT NULL,
    series INTEGER NOT NULL CHECK (series BETWEEN 1 AND 20),
    repeticiones VARCHAR(20) NOT NULL,
    PRIMARY KEY (entrenamiento_base_id, orden)
);

CREATE TABLE entrenamiento_usuario_ejercicios (
    entrenamiento_usuario_id BIGINT NOT NULL REFERENCES entrenamientos_usuario (id) ON DELETE CASCADE,
    orden INTEGER NOT NULL,
    ejercicio_id VARCHAR(80) NOT NULL,
    series INTEGER NOT NULL CHECK (series BETWEEN 1 AND 20),
    repeticiones VARCHAR(20) NOT NULL,
    PRIMARY KEY (entrenamiento_usuario_id, orden)
);

INSERT INTO entrenamiento_base_ejercicios (entrenamiento_base_id, orden, ejercicio_id, series, repeticiones)
SELECT b.id, v.orden, v.ejercicio_id, v.series, v.repeticiones
FROM (VALUES
    ('Full Body Principiante', 0, 'wger-977', 3, '12'),
    ('Full Body Principiante', 1, 'everkinetic-340', 3, '10'),
    ('Full Body Principiante', 2, 'wger-265', 3, '15'),
    ('Full Body Principiante', 3, 'wger-167', 3, '15'),
    ('Full Body Principiante', 4, 'wger-458', 3, '30 s'),
    ('HIIT 20 minutos', 0, 'wger-320', 4, '30 s'),
    ('HIIT 20 minutos', 1, 'wger-983', 4, '30 s'),
    ('HIIT 20 minutos', 2, 'wger-285', 4, '20 s'),
    ('HIIT 20 minutos', 3, 'everkinetic-340', 4, '30 s'),
    ('HIIT 20 minutos', 4, 'wger-1091', 4, '30 s'),
    ('Piernas y Glúteos', 0, 'everkinetic-485', 4, '10'),
    ('Piernas y Glúteos', 1, 'everkinetic-462', 3, '10+10'),
    ('Piernas y Glúteos', 2, 'wger-507', 3, '10'),
    ('Piernas y Glúteos', 3, 'gw-machine-hip-thrust', 3, '12'),
    ('Piernas y Glúteos', 4, 'everkinetic-1033', 3, '15'),
    ('Espalda y Bíceps', 0, 'wger-475', 4, '6-8'),
    ('Espalda y Bíceps', 1, 'wger-83', 4, '10'),
    ('Espalda y Bíceps', 2, 'wger-1117', 3, '12'),
    ('Espalda y Bíceps', 3, 'wger-158', 3, '12'),
    ('Espalda y Bíceps', 4, 'wger-272', 3, '12'),
    ('Calistenia en Parque', 0, 'wger-475', 4, '6-8'),
    ('Calistenia en Parque', 1, 'everkinetic-263', 4, '8'),
    ('Calistenia en Parque', 2, 'everkinetic-340', 3, '15'),
    ('Calistenia en Parque', 3, 'wger-979', 3, '10'),
    ('Calistenia en Parque', 4, 'wger-458', 3, '40 s'),
    ('Movilidad y Estiramientos', 0, 'wger-1862', 2, '30 s'),
    ('Movilidad y Estiramientos', 1, 'wger-1868', 2, '30 s'),
    ('Movilidad y Estiramientos', 2, 'wger-1874', 2, '30 s'),
    ('Movilidad y Estiramientos', 3, 'wger-1002', 2, '45 s'),
    ('Movilidad y Estiramientos', 4, 'wger-1239', 2, '30 s'),
    ('Crossfit Circuito', 0, 'wger-960', 4, '15'),
    ('Crossfit Circuito', 1, 'wger-1901', 4, '8'),
    ('Crossfit Circuito', 2, 'everkinetic-910', 4, '12'),
    ('Crossfit Circuito', 3, 'everkinetic-480', 4, '10+10'),
    ('Crossfit Circuito', 4, 'wger-320', 4, '40 s'),
    ('Recuperación Activa', 0, 'wger-1572', 2, '8+8'),
    ('Recuperación Activa', 1, 'gw-dead-bug-heel-slide', 2, '10'),
    ('Recuperación Activa', 2, 'wger-1002', 2, '45 s'),
    ('Recuperación Activa', 3, 'wger-1862', 2, '30 s'),
    ('Recuperación Activa', 4, 'wger-1239', 2, '30 s')
) AS v (nombre, orden, ejercicio_id, series, repeticiones)
JOIN entrenamientos_base b ON b.nombre = v.nombre;

-- Las rutinas que la gente ya había copiado reciben los ejercicios de su original.
INSERT INTO entrenamiento_usuario_ejercicios (entrenamiento_usuario_id, orden, ejercicio_id, series, repeticiones)
SELECT u.id, b.orden, b.ejercicio_id, b.series, b.repeticiones
FROM entrenamientos_usuario u
JOIN entrenamiento_base_ejercicios b ON b.entrenamiento_base_id = u.entrenamiento_base_origen_id;

-- La biblioteca no tiene burpees ni mountain climbers.
UPDATE entrenamientos_base
SET descripcion = 'Entrenamiento HIIT con intervalos de alta intensidad: jumping jacks, rodillas arriba, flexiones y plancha.'
WHERE nombre = 'HIIT 20 minutos' AND descripcion LIKE '%burpees%';
UPDATE entrenamientos_usuario
SET descripcion = 'Entrenamiento HIIT con intervalos de alta intensidad: jumping jacks, rodillas arriba, flexiones y plancha.'
WHERE descripcion = 'Entrenamiento HIIT con intervalos de alta intensidad: burpees, jumping jacks y mountain climbers.';
