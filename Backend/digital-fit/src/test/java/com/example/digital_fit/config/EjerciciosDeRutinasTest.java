package com.example.digital_fit.config;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;

class EjerciciosDeRutinasTest {

    @Test
    void todosLosEjerciciosDeLasRutinasExistenEnLaBiblioteca() throws IOException {
        String sql = Files.readString(
                Path.of("src/main/resources/db/migration/V18__ejercicios_de_las_rutinas.sql"),
                StandardCharsets.UTF_8);
        String indice = Files.readString(
                Path.of("../../Frontend/digital-fit-frontend/public/assets/ejercicios/indice.json"),
                StandardCharsets.UTF_8);

        var ids = Pattern.compile("', \\d+, '([A-Za-z0-9_-]+)', ").matcher(sql);
        int total = 0;
        while (ids.find()) {
            total++;
            assertTrue(indice.contains("\"" + ids.group(1) + "\""), "No existe " + ids.group(1));
        }
        assertTrue(total >= 40, "Faltan filas: " + total);
    }
}
