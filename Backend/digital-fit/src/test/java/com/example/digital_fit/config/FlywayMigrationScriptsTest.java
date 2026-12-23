package com.example.digital_fit.config;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class FlywayMigrationScriptsTest {

    private String readMigrationScript(String filename) throws Exception {
        try (InputStream in = getClass().getClassLoader().getResourceAsStream("db/migration/" + filename)) {
            assertNotNull(in, "El script de migracion " + filename + " debe existir en db/migration/");
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    @Test
    @DisplayName("V1__esquema_inicial.sql contiene definicion de tablas esenciales")
    void testV1EsquemaInicial() throws Exception {
        String sql = readMigrationScript("V1__esquema_inicial.sql");
        assertTrue(sql.contains("CREATE TABLE IF NOT EXISTS usuarios"), "Debe crear tabla usuarios");
        assertTrue(sql.contains("CREATE TABLE IF NOT EXISTS entrenamientos_base"), "Debe crear entrenamientos_base");
        assertTrue(sql.contains("CREATE TABLE IF NOT EXISTS centros_privados_base"), "Debe crear centros_privados_base");
        assertTrue(sql.contains("CREATE TABLE IF NOT EXISTS lugares_publicos_base"), "Debe crear lugares_publicos_base");
        assertTrue(sql.contains("CREATE TABLE IF NOT EXISTS entrenamientos_usuario"), "Debe crear entrenamientos_usuario");
        assertTrue(sql.contains("CREATE TABLE IF NOT EXISTS historial_entrenamientos"), "Debe crear historial_entrenamientos");
        assertTrue(sql.contains("CREATE TABLE IF NOT EXISTS soporte"), "Debe crear soporte");
        assertTrue(sql.contains("CREATE TABLE IF NOT EXISTS valoraciones"), "Debe crear valoraciones");
    }

    @Test
    @DisplayName("V2__catalogos_base.sql contiene inserciones de catalogos base inmutables")
    void testV2CatalogosBase() throws Exception {
        String sql = readMigrationScript("V2__catalogos_base.sql");
        assertTrue(sql.contains("INSERT INTO entrenamientos_base"), "Debe insertar entrenamientos base");
        assertTrue(sql.contains("INSERT INTO centros_privados_base"), "Debe insertar centros privados base");
        assertTrue(sql.contains("INSERT INTO lugares_publicos_base"), "Debe insertar lugares publicos base");
        assertTrue(sql.contains("ON CONFLICT (nombre) DO NOTHING"), "Debe ser idempotente");
    }

    @Test
    @DisplayName("V3__usuarios_demo.sql contiene credenciales documentadas de admin1 y usuario1")
    void testV3UsuariosDemo() throws Exception {
        String sql = readMigrationScript("V3__usuarios_demo.sql");
        assertTrue(sql.contains("admin1"), "Debe insertar admin1");
        assertTrue(sql.contains("usuario1"), "Debe insertar usuario1");
        assertTrue(sql.contains("ADMIN"), "Debe asignar rol ADMIN a admin");
        assertTrue(sql.contains("USER"), "Debe asignar rol USER a usuario regular");
        assertTrue(sql.contains("ON CONFLICT (username) DO NOTHING"), "Debe ser idempotente");
    }

    @Test
    @DisplayName("V4__eliminar_soporte.sql contiene eliminacion de tablas de soporte")
    void testV4EliminarSoporte() throws Exception {
        String sql = readMigrationScript("V4__eliminar_soporte.sql");
        assertTrue(sql.contains("DROP TABLE IF EXISTS mensajes_soporte"), "Debe eliminar mensajes_soporte");
        assertTrue(sql.contains("DROP TABLE IF EXISTS soporte"), "Debe eliminar soporte");
    }

    @Test
    @DisplayName("V5__actualizar_hashes_demo.sql actualiza contraseñas de admin1 y usuario1")
    void testV5ActualizarHashesDemo() throws Exception {
        String sql = readMigrationScript("V5__actualizar_hashes_demo.sql");
        assertTrue(sql.contains("UPDATE usuarios"), "Debe actualizar usuarios");
        assertTrue(sql.contains("admin1"), "Debe actualizar admin1");
        assertTrue(sql.contains("usuario1"), "Debe actualizar usuario1");
        assertTrue(sql.contains("$2a$10$"), "Debe contener hashes bcrypt validos");
    }

    @Test
    @DisplayName("V6__ampliar_descripciones_y_comentarios.sql amplía columnas a VARCHAR(1500)")
    void testV6AmpliarDescripcionesYComentarios() throws Exception {
        String sql = readMigrationScript("V6__ampliar_descripciones_y_comentarios.sql");
        assertTrue(sql.contains("ALTER TABLE entrenamientos_base ALTER COLUMN descripcion TYPE VARCHAR(1500)"), "Debe ampliar entrenamientos_base");
        assertTrue(sql.contains("ALTER TABLE entrenamientos_usuario ALTER COLUMN descripcion TYPE VARCHAR(1500)"), "Debe ampliar entrenamientos_usuario");
        assertTrue(sql.contains("ALTER TABLE centros_privados_base ALTER COLUMN descripcion TYPE VARCHAR(1500)"), "Debe ampliar centros_privados_base");
        assertTrue(sql.contains("ALTER TABLE centros_privados_usuario ALTER COLUMN descripcion TYPE VARCHAR(1500)"), "Debe ampliar centros_privados_usuario");
        assertTrue(sql.contains("ALTER TABLE lugares_publicos_base ALTER COLUMN descripcion TYPE VARCHAR(1500)"), "Debe ampliar lugares_publicos_base");
        assertTrue(sql.contains("ALTER TABLE lugares_publicos_usuario ALTER COLUMN descripcion TYPE VARCHAR(1500)"), "Debe ampliar lugares_publicos_usuario");
        assertTrue(sql.contains("ALTER TABLE valoraciones ALTER COLUMN comentario TYPE VARCHAR(1500)"), "Debe ampliar valoraciones");
    }

    @Test
    @DisplayName("V7__mis_sitios_osm.sql crea la tabla mis_sitios_osm con unicidad y checks")
    void testV7MisSitiosOsm() throws Exception {
        String sql = readMigrationScript("V7__mis_sitios_osm.sql");
        assertTrue(sql.contains("CREATE TABLE IF NOT EXISTS mis_sitios_osm"), "Debe crear tabla mis_sitios_osm");
        assertTrue(sql.contains("CHECK (osm_tipo IN ('NODE', 'WAY', 'RELATION'))"), "Debe validar tipos OSM");
        assertTrue(sql.contains("CHECK (osm_id > 0)"), "Debe exigir osm_id positivo");
        assertTrue(sql.contains("CHECK (estado IN ('FAVORITO', 'HABITUAL', 'PENDIENTE'))"), "Debe validar estado personal");
        assertTrue(sql.contains("CONSTRAINT uk_mis_sitios_usuario_osm UNIQUE (usuario_id, osm_tipo, osm_id)"), "Debe garantizar unicidad usuario-objeto OSM");
    }

    @Test
    @DisplayName("V8__avisos_sitios_sin_verificar.sql crea tablas de avisos y adapta mis_sitios_osm")
    void testV8AvisosSitiosSinVerificar() throws Exception {
        String sql = readMigrationScript("V8__avisos_sitios_sin_verificar.sql");
        assertTrue(sql.contains("CREATE TABLE IF NOT EXISTS avisos_sitios"), "Debe crear tabla avisos_sitios");
        assertTrue(sql.contains("CHECK (estado IN ('SIN_VERIFICAR', 'EN_REVISION', 'RESUELTO', 'RECHAZADO', 'DUPLICADO'))"),
                "Debe validar estados del aviso");
        assertTrue(sql.contains("CREATE TABLE IF NOT EXISTS reportes_abuso_aviso"), "Debe crear tabla reportes_abuso_aviso");
        assertTrue(sql.contains("ADD COLUMN IF NOT EXISTS aviso_sitio_id"), "Debe enlazar mis_sitios_osm con avisos");
        assertTrue(sql.contains("ADD COLUMN IF NOT EXISTS referencia_obsoleta BOOLEAN NOT NULL DEFAULT FALSE"),
                "Debe incluir indicador de referencia obsoleta");
        assertTrue(sql.contains("CONSTRAINT chk_mis_sitios_referencia_valida"), "Debe exigir referencia OSM, aviso o marca obsoleta");
    }

    @Test
    @DisplayName("V9__neutralizar_admin_demo.sql inutiliza la contraseña de admin1 sin borrar la cuenta")
    void testV9NeutralizarAdminDemo() throws Exception {
        String sql = readMigrationScript("V9__neutralizar_admin_demo.sql");
        assertTrue(sql.contains("UPDATE usuarios"), "Debe actualizar la tabla usuarios");
        assertTrue(sql.contains("WHERE username = 'admin1'"), "Debe afectar solo a admin1");
        assertFalse(sql.toUpperCase().matches("(?s).*DELETE\\s+FROM.*"), "No debe borrar filas: las claves foráneas son en cascada");
    }

    @Test
    @DisplayName("V10__instalaciones_deportivas_valencia.sql solo añade lugares y cita la fuente")
    void testV10InstalacionesDeportivas() throws Exception {
        String sql = readMigrationScript("V10__instalaciones_deportivas_valencia.sql");
        assertTrue(sql.contains("INSERT INTO lugares_publicos_base"), "Debe añadir lugares públicos base");
        assertTrue(sql.contains("ON CONFLICT (nombre) DO NOTHING"), "No debe fallar si el nombre ya existe");
        assertTrue(sql.contains("CC BY 4.0"), "Debe citar la licencia de los datos");
        assertFalse(sql.toUpperCase().matches("(?s).*(DELETE\\s+FROM|DROP\\s|UPDATE\\s).*"), "Solo debe insertar");
    }
}
