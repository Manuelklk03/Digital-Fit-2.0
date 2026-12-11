# Relevo entre Claude y Antigravity

Cómo se coordinan las dos herramientas. Manuel hace de enlace: ninguna avisa a la otra directamente.

## Reparto

- **Claude:** SEO (3.9) y todo el frontend (fase 5, vistas nuevas, P1, P7, interceptor, auditoría de interfaz).
- **Antigravity:** todo lo demás (backend, DevOps, despliegue, tests E2E y de CI, revisión de backend, README, release).

Reglas comunes: cada herramienta trabaja en su rama, nunca en los mismos archivos a la vez, y **cada una en su propio directorio** (`git worktree add ../<nombre> -b <rama> main`): si dos agentes comparten el directorio, cada `git switch` cambia la rama del otro. Mínimo 3 commits por PR. Sin atribución a IA en commits ni PR. Textos en español. Detalle en [AGENTS.md](../AGENTS.md).

## Cómo se usa este archivo

Al llegar a una parada, quien espera **no sigue**: escribe una línea `BLOQUEADO` en la tabla de abajo y se lo dice a Manuel. Quien debe resolverlo la cambia a `LIBRE` al terminar.

Formato de cada línea: `Parada | Estado | Espera a | Qué se necesita | Fecha`.

## Paradas

| Parada | Estado | Espera a | Qué se necesita |
|---|---|---|---|
| 8.M5 | LIBRE | Antigravity → Claude | Bloque backend de mapas cerrado por completo (`8.M3` Explorar + `8.M4` «Mis sitios» y avisos «Sin verificar»): API `/api/avisos-sitios` (lectura pública separada de OSM y sin datos del autor, creación mínima, retirada y reportes), moderación `/api/admin/avisos-sitios` solo `ADMIN`, guardado de avisos por `avisoId` y `POST /api/mis-sitios/{id}/refrescar` (`referenciaObsoleta`), y límites de abuso por usuario en `POST /api/mis-sitios` y avisos (`429 Retry-After`). Contratos cerrados en `docs/redesign-informacion.md` para conectar el frontend (`8.M5`). |
| 8.M4 | Resuelta | Antigravity | Guardado/listado/refresco/borrado en `/api/mis-sitios` (`V7`, PR #97) y módulo completo de avisos «Sin verificar» + límites de abuso por usuario (`V8`, rama `feature/avisos-sin-verificar`). |
| 8.M3 | Resuelta | Antigravity | Contrato OSM de `/api/explorar` cerrado en backend (PR #96, rama `feature/osm-contracts`): actividades aprobadas (`PING_PONG`, `PADEL`, `TENIS`, `SKATE`, `ESCALADA`, sin juegos de mesa), `osmTipo`, `actividades`, `acceso` y validaciones `ProblemDetail`. |
| 8.M1 | Resuelta | Antigravity / Codex | Medición de 15 etiquetas en Valencia y Xàtiva, revisión de muestras y decisión de ampliación gradual de Manuel completadas el 2026-11-29. Los recuentos y límites están en `docs/redesign-informacion.md`; contrato cerrado en `8.M2`/`8.M4`. |
| G13 | Resuelta | Antigravity | Tareas 7.1 (despliegue final y verificación en producción) y 7.2 (README de portfolio) completadas y fusionadas (PR #88, 2026-11-16). 7.3 sigue en G7 |
| G12 | Resuelta | Antigravity | Verificación empírica completa en producción (Netlify + Render): CSRF, cabeceras perimetrales y prueba inocua de Rate Limiting 429 (Retry-After: 60) al 6º fallo |
| G11 | Resuelta | Claude → Antigravity | Frontend verificado con CSRF activo por Claude (2026-11-12) y fusionado (PR #81 y #82) |
| G1 | Resuelta | Antigravity → Claude | Tarea 4.8 completada (PR #62) y adaptada por Claude en frontend (PR #64) |
| G2 | Resuelta | Claude → Antigravity | Pantallas y servicios de soporte retirados en frontend (PR #65) y backend purgado con Flyway V4 (PR #66) |
| G3 | Resuelta | Claude → Antigravity | Confirmado: cero referencias residuales a soporte o tickets en frontend y backend |
| G4 | Resuelta | Manuel → Antigravity | Cuentas y secretos de Netlify, Render y Neon creados por Manuel; recorrido real de la 2.4 verificado por Claude el 2026-11-11 (ver registro) |
| G5 | Resuelta | Antigravity | E2E con Playwright (6.2) y job en CI (6.1) completados y fusionados (PR #83) |
| G6 | Resuelta | Antigravity | Prettier integrado como check en CI (6.5) y base de código formateada (PR #84) |
| G7 | Resuelta | Manuel & Antigravity | Tarea 7.3 completada: entrada `[2.0.0]` en CHANGELOG, tag anotado `v2.0.0` y GitHub Release oficial publicados el 2026-11-21 |
| G9 | Resuelta | Antigravity | Resueltos los fallos de backend (V6 longitud 1500, @Valid en valoraciones, @Size(min=6) en passwords admin/registro, y búsqueda q en mis-valoraciones) |
| G8 | Resuelta | Antigravity | Resueltos los 3 fallos de backend (migración Flyway V5 para usuarios demo, 404 NoResourceFoundException y parámetro q en historial) |

## Registro de avisos

Añade aquí cada `BLOQUEADO` y `LIBRE` con fecha.

| Fecha | Parada | Estado | Nota |
|---|---|---|---|
| 2026-12-11 | 8.M5 | LIBRE | Antigravity completa `8.M4` (avisos «Sin verificar» `V8`, `/api/avisos-sitios`, moderación `/api/admin/avisos-sitios`, límites de frecuencia y avisos abiertos por usuario en avisos y `POST /api/mis-sitios`, guardado de avisos por `avisoId` y `POST /api/mis-sitios/{id}/refrescar` con `referenciaObsoleta`) en `feature/avisos-sin-verificar`. Renombradas las paradas previas en la tabla para alinearlas con la numeración de `docs/redesign-informacion.md` (`8.M3` Explorar, `8.M4` Mis sitios + Avisos, `8.M5` frontend). Libre para que Claude ejecute `8.M5`. |
| 2026-12-07 | 8.M4 (antes 8.M5) | LIBRE | Antigravity implementa `V7__mis_sitios_osm.sql`, `EstadoMiSitio`, `MiSitioOsm`, `MiSitioOsmRepository`, `MiSitioOsmService` y `MiSitioOsmRestController` (`/api/mis-sitios`) en `feature/mis-sitios-osm`. Contrato cerrado en `docs/redesign-informacion.md`. Libre para que Claude integre «Mis sitios» en frontend. |
| 2026-12-04 | 8.M3 (antes 8.M4) | LIBRE | Antigravity cierra el contrato backend de `/api/explorar` en `feature/osm-contracts` (identidad `ReferenciaOsm`, filtros `PING_PONG`/`PADEL`/`TENIS`/`SKATE`/`ESCALADA`, exclusión de tiendas y juegos de mesa, campos `actividades` y `acceso`, validaciones `ProblemDetail`, no cacheo de fallos Overpass/Nominatim y propuesta SQL de `mis_sitios_osm` sin migraciones). Claude puede revisar los cambios de frontend y avanzar en modo guiado con Manuel; falta aprobación de Manuel para migrar `mis_sitios_osm`. |
| 2026-11-21 | G7 | Resuelta | Manuel autoriza la release oficial v2.0.0 y la Opción B de G10 punto 2 (límite de Render documentado). Entrada [2.0.0] publicada en CHANGELOG, tag anotado v2.0.0 y GitHub Release |
| 2026-11-16 | G13 | Resuelta | Antigravity completó 7.1 (despliegue final, verificación de prerender y recorrido 2.4 en producción, rate limit 429 inocuo y Lighthouse) y 7.2 (README de portfolio profesional) en PR #88. G12 resuelta. Queda únicamente 7.3 en G7 |
| 2026-11-16 | G13 | LIBRE | Claude cierra la 3.9 en `feat/frontend-prerender`. **Cambia el despliegue:** el build ya no genera `index.html` en la raíz sino `index.csr.html` (respaldo para rutas de cliente) e `inicio/`, `login/` y `register/` con su `index.html`; `netlify.toml`, `nginx.conf` y el `Dockerfile` del frontend ya están adaptados y `NetlifyConfigTest` comprueba el nuevo respaldo. Tras desplegar, en 7.1: `curl -s https://digital-fit.netlify.app/inicio \| grep -c '<h1'` debe dar 1, `curl -sI .../inicio` debe dar 200 sin redirigir a `/inicio/` (ya verificado en la vista previa), `curl -s .../mis-centros` debe devolver `index.csr.html` y sigue la cabecera `X-Robots-Tag` en las privadas. Repetir Lighthouse sobre Netlify (resultados locales en `docs/performance-security-audit.md`, sección 5) |
| 2026-11-15 | Relevo | LIBRE | Antigravity completa la Fase 6 (6.1 a 6.5) y revisión de Codex (6.4). Relevo a Claude para la tarea 3.9 (SEO, prerender con @angular/ssr y auditoría Lighthouse) |
| 2026-11-14 | G12 | Parcial | Verificación empírica en producción (Netlify + Render): cookie XSRF-TOKEN con Secure y SameSite=Lax, cabeceras HSTS/XFO/nosniff activas y Actuator aislado tras proxy. Límite 429 en producción pendiente de prueba inocua |
| 2026-11-12 | G12 | BLOQUEADO | Comprobación de CSRF y del límite de intentos en producción (Netlify + Render) pendiente de Claude y Manuel tras el despliegue |
| 2026-11-12 | G11 | LIBRE | Claude verificó contra feat/backend-seguridad-csrf con docker compose y Chromium que el frontend funciona con CSRF activo (cookie XSRF-TOKEN en 401 de /api/auth/me, header X-XSRF-TOKEN automático). Resueltos hallazgos 2 y 3 de Codex por Antigravity |
| 2026-11-11 | G11 | BLOQUEADO | Antigravity completó la revisión de seguridad 7.0 (CSRF, Rate Limiting 429, cabeceras seguras). Bloqueado esperando que Claude verifique que el frontend funciona con CSRF antes de desplegar o avanzar a E2E (6.1/6.2) |
| 2026-11-09 | G1 | LIBRE | Tarea 4.8 completada y fusionada (PR #62). Contrato de API paginada publicado para que Claude adapte el frontend |
| 2026-11-09 | G1 | Resuelta | Frontend adaptado a la API paginada (PR #64). Límite: 100 elementos por listado hasta que cada pantalla pagine |
| 2026-11-09 | G2 y G3 | LIBRE | Soporte retirado del frontend (rama `feat/frontend-retirar-soporte`). Antigravity puede retirar tickets en el backend |
| 2026-11-09 | G2 y G3 | Resuelta | Backend de tickets y soporte eliminado por completo con migración Flyway V4 (PR #66) |
| 2026-11-09 | G5 | BLOQUEADO | Antigravity espera a que Claude complete la renovación de las pantallas del frontend (Fase 5) para iniciar las suites E2E (6.2) y CI (6.1) |
| 2026-11-09 | G8 | LIBRE | Recorrido 2 (entrenamientos) cerrado en `feat/recorrido-entrenamientos`. Al probarlo contra Docker aparecen 3 fallos de backend para Antigravity (ver «Fallos de backend para Antigravity») |
| 2026-11-09 | G5, G6 y G9 | LIBRE | Claude cierra la fase 5 (recorridos 3, 4 y 5). Antigravity puede empezar E2E, CI y Prettier, y corregir los fallos de backend de G9 |
| 2026-11-10 | G4 | BLOQUEADO | Sigue pendiente de Manuel, con tres hallazgos de Claude: (1) la URL real de Netlify es `https://digital-fit.netlify.app` (no `digitalfit`), ya corregida en `netlify.toml`, `.env.example` y `docs/deployment.md`; (2) ese sitio responde `401 Login Redirect` a todo, incluido `/api/*`: tiene activada la protección de acceso de Netlify y hay que desactivarla; (3) `RENDER_DEPLOY_HOOK` no es una URL válida (`curl: (6) Could not resolve host`) y rompe el paso «Publicar imagen backend». Antigravity: tras corregirlo Manuel, volver a comprobar `/api/auth/me` a través de Netlify y valorar que el deploy hook no cancele la imagen del frontend |
| 2026-11-11 | Aviso | Coordinación | Antigravity trabajó en el directorio de Claude y cambió a `fix/backend-405-method-not-allowed` (creada desde la rama de SEO): los commits de Claude `b350f18` y `68cd46e` quedaron en esa rama. Claude rehízo su trabajo en el worktree `df-seo` (rama `feat/frontend-seo`). **Antigravity:** antes de abrir la PR, commitea tus cambios y recrea la rama desde `main` con solo tus commits (`git switch -c fix/backend-405 main && git cherry-pick 8aceeaf <tus otros commits>`); no incluyas `b350f18` ni `68cd46e`. A partir de ahora, trabaja en tu propio worktree |
| 2026-11-11 | G4 | Resuelta | Netlify público (`https://digital-fit.netlify.app`), proxy `/api/*` a Render, `RENDER_DEPLOY_HOOK` válido (CI en verde) y Neon con los datos de demo. Verificado en producción: login de `usuario1` y `admin1` (rol `ADMIN`), crear un recurso propio (201), cerrar sesión (`/me` da 401), volver a entrar, el recurso persiste y se borra (204); permisos: usuario 403 y anónimo 401 en `/api/admin/**`. **No probado:** el registro de un usuario nuevo (dejaría un usuario en la base de producción) |
| 2026-11-11 | G10 punto 1 | Resuelta | Antigravity resolvió el punto 1 de G10: manejador para HttpRequestMethodNotSupportedException con 405 ProblemDetail y cabecera Allow, cubierto con test unitario y WebMvc |
| 2026-11-09 | G8 | Resuelta | Antigravity resolvió los 3 fallos de backend (V5 hashes demo, 404 NoResourceFoundException, y parámetro q en historial). Claude ya puede añadir la búsqueda del historial en frontend |
| 2026-11-09 | G9 | Resuelta | Antigravity resolvió los fallos de G9 (V6 amplía columnas a VARCHAR(1500), @Valid en valoraciones, contraseñas mínimo 6 caracteres en admin y registro, y parámetro opcional q en mis-valoraciones). Claude ya puede subir el límite de los formularios a 1500 e integrar la búsqueda textual en mis valoraciones cuando lo requiera |
| 2026-11-09 | G4 | BLOQUEADO | Tarea 2.3 completada. Antigravity queda a la espera de que Manuel cree las 3 cuentas gratuitas (Netlify, Render, Neon) y configure los 4 secretos en GitHub Actions (ver detalle abajo) para abordar la tarea 2.4 |

## Parada G11 — Activación de CSRF y Límite de Login (para Claude)

Antigravity ha completado la tarea 7.0 (Revisión de seguridad del backend) en la rama `feat/backend-seguridad-csrf` (PR pendiente de merge y verificación en frontend).

### Qué cambia para el frontend
- **CSRF activado:** Toda petición mutante (`POST`, `PUT`, `DELETE`, `PATCH`) requiere token CSRF.
- **Nombre de la Cookie:** `XSRF-TOKEN` (`HttpOnly=false`, `SameSite=Lax`, `Secure` dependiente del entorno).
- **Nombre de la Cabecera:** `X-XSRF-TOKEN` (valor exacto extraído de la cookie `XSRF-TOKEN`).
- **Patrón SPA:** Implementado `SpaCsrfTokenRequestHandler` y `CsrfCookieFilter` (Spring Security 6/7). Cualquier petición `GET` (incluyendo `GET /api/auth/me` o `GET /api/auth/csrf`) evalúa y entrega la cookie `XSRF-TOKEN`.
- **HttpClient de Angular:** Angular incluye soporte nativo para CSRF con `provideHttpClient(withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' }))`. Si no se especifica configuración personalizada, los valores por defecto del framework coinciden exactamente con `XSRF-TOKEN` y `X-XSRF-TOKEN`.
- **Primer POST (Login / Registro):** El cliente debe realizar un `GET` previo (p. ej. `GET /api/auth/csrf` o `GET /api/auth/me`) para que el navegador reciba la cookie `XSRF-TOKEN` antes de enviar el primer `POST /api/auth/login` o `POST /api/auth/registro`.
- **Rutas exentas:** Únicamente `/actuator/health` y `/actuator/health/**` (GET). Ningún endpoint mutante está exento.
- **Límite de intentos de login (Rate Limiting):** Máximo 5 intentos fallidos consecutivos por IP (extrayendo la IP de `X-Forwarded-For` para respetar el proxy inverso de Netlify/Render) o por usuario. Al 6º intento devuelve `429 Too Many Requests` con `ProblemDetail` (RFC 7807, `urn:problem-type:demasiadas-peticiones`) y la cabecera `Retry-After` con los segundos restantes de bloqueo. Un login exitoso reinicia el contador. El bloqueo es temporal en memoria (RAM) y se auto-expira a los 60 segundos (no bloquea usuarios demo de forma permanente).

### Comprobación con curl (flujo cookie jar)
```bash
# 1. Petición GET inicial para obtener la cookie CSRF
curl -c cookies.txt -s http://localhost:8080/api/auth/csrf

# 2. Extraer el valor del token XSRF
# En Linux/macOS:
XSRF=$(grep XSRF-TOKEN cookies.txt | awk '{print $7}')
# En Windows PowerShell:
# $xsrf = (Get-Content cookies.txt | Select-String "XSRF-TOKEN").Line.Split("`t")[-1]

# 3. Enviar POST con cookie y cabecera X-XSRF-TOKEN
curl -b cookies.txt -H "X-XSRF-TOKEN: $XSRF" -d "username=usuario1&password=Usuario123!" -X POST http://localhost:8080/api/auth/login
```

## Fallos de backend para Antigravity (G10, 2026-11-11)

1. **405 como 500 (Resuelto):** Añadido manejador para `HttpRequestMethodNotSupportedException` en `GlobalExceptionHandler` que responde `405 Method Not Allowed` con `ProblemDetail` (RFC 7807, `urn:problem-type:metodo-no-permitido`) y la cabecera HTTP `Allow` con los métodos admitidos. Cubierto con tests unitarios en `GlobalExceptionHandlerTest` y test WebMvc en `AdminRutasPermisosSecurityTest` verificando que `GET /api/admin/entrenamientos-base` con rol `ADMIN` responde 405 con cabecera `Allow`.
2. **Arranque en frío y proxy de Netlify (Resuelto por decisión de Manuel, 2026-11-21):** Con Render dormido (se duerme a los 15 min de inactividad), la primera petición puede superar el tiempo de espera del proxy de Netlify y responder `504`; un reintento a los segundos funciona con normalidad. Manuel optó por la Opción B (documentar el límite en `README.md` y `docs/deployment.md`): preserva las 750 horas mensuales gratuitas de Render sin riesgo de suspensión de cuenta a fin de mes ni consumo innecesario de minutos de CI.

## Requisitos para desbloquear la Parada G4 (Manuel)

Para que Antigravity pueda proceder con la tarea **2.4 (Despliegue y pruebas en URLs reales)**, se requiere que Manuel cree las cuentas gratuitas y registre los siguientes secretos en el repositorio con `gh secret set`:

### 1. Cuentas requeridas (planes gratuitos, sin tarjeta requerida según documentación):
- **Netlify** (Free tier): para el alojamiento del frontend estático Angular y proxy inverso `/api/*` configurado en `netlify.toml`.
- **Render** (Free tier): para el Web Service en contenedor Docker de Spring Boot (`manuelklk03/digital-fit-backend:latest`).
- **Neon** (Free tier): base de datos PostgreSQL Serverless 17 con ramas `staging` y `main`.

### 2. Secretos de GitHub Actions a registrar (`gh secret set <NOMBRE>`):
- `RENDER_DEPLOY_HOOK`: URL del Deploy Hook del servicio web de Render (backend) para disparar el despliegue automático tras publicar la imagen en Docker Hub.
- `NETLIFY_AUTH_TOKEN`: Personal Access Token de Netlify para despliegues automáticos desde CI.
- `NETLIFY_SITE_ID`: ID del sitio creado en Netlify para vincular el repositorio.
- `NEON_DATABASE_URL`: Cadena de conexión JDBC PostgreSQL proporcionada por Neon para la base de datos de producción/staging (o `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`).


## Fallos de backend para Antigravity (G9, 2026-11-09) — Resueltos

1. **Longitud de textos DTO ≠ BD (Resuelto):** Creada la migración no destructiva `V6__ampliar_descripciones_y_comentarios.sql` que amplía a `VARCHAR(1500)` las columnas `descripcion` (entrenamientos base y de usuario, centros y lugares base y de usuario) y `valoraciones.comentario`. Actualizadas las anotaciones `@Column(length = 1500)` en entidades JPA. Creada la suite `LongitudCamposDtoVsEsquemaTest` y ampliada `FlywayMigrationScriptsTest` para garantizar la correspondencia. Claude ya puede subir los límites de los formularios a 1500 caracteres.
2. **`@Valid` en valoraciones (Resuelto):** Añadido `@Valid` en `@RequestBody CrearValoracionDTO` en `ValoracionRestController.crearOActualizar`. Verificada respuesta 400 `ProblemDetail` ante comentarios de más de 1500 caracteres y puntuaciones fuera del rango 1–5 en la suite `ValidacionRestControllersTest`.
3. **Contraseña de administrador y registro (Resuelto):** Añadido `@Size(min = 6)` a `CrearAdmin.password` y `UsuarioDTO.password` para rechazar contraseñas débiles de menos de 6 caracteres. Verificado con respuestas 400 `ProblemDetail` en `ValidacionRestControllersTest`.
4. **Búsqueda `q` en `GET /api/valoraciones/mis-valoraciones` (Resuelto):** Añadido parámetro opcional de consulta `q` en `GET /api/valoraciones/mis-valoraciones` que busca de manera insensible a mayúsculas sobre `comentario`, respetando paginación, orden por fecha descendente y aislamiento por usuario. Verificado en tests de repositorio, servicio e integración WebMvc.

## Fallos de backend para Antigravity (G8, 2026-11-09) — Resueltos

1. **Contraseñas demo rotas (Resuelto):** Creada la migración Flyway `V5__actualizar_hashes_demo.sql` con los hashes bcrypt válidos de `Admin123!` y `Usuario123!`. Añadida la suite `UsuariosDemoPasswordTest` que valida con `PasswordEncoder` la correspondencia con las credenciales documentadas en `docs/deployment.md`. Ampliada `FlywayMigrationScriptsTest` para validar V5.
2. **Recurso inexistente → 500 (Resuelto):** Añadido manejador para `NoResourceFoundException` en `GlobalExceptionHandler`, devolviendo `404 ProblemDetail` RFC 7807 uniforme. Verificado en `GlobalExceptionHandlerTest`.
3. **Búsqueda en el historial (Resuelto):** Incorporado el parámetro opcional `q` en `GET /api/entrenamientos/mi-historial`, con búsqueda insensible a mayúsculas sobre notas, nombre de rutinas y ubicaciones deportivas, respetando el orden por fecha descendente, paginación y aislamiento por usuario. Cubierto con tests de servicio y WebMvc. Claude ya puede añadir el campo de búsqueda en el frontend cuando lo requiera.

Ya corregido en el frontend (no requiere backend): los guards `authGuard` y `publicGuard` llamaban a `/api/auth/yo`, retirado en 4.1; ahora usan `/api/auth/me`.

## Contrato de la API paginada (para Claude — Adaptación de Frontend)

A partir de la tarea 4.8, todos los listados de colecciones del backend devuelven una estructura inmutable `PaginaResponse<T>` en sustitución de arrays directos.

### Estructura del DTO genérico `PaginaResponse<T>`

```json
{
  "content": [
    {
      "id": 1,
      "nombre": "Full Body Fuerza",
      "descripcion": "Rutina completa de fuerza y resistencia",
      "nivel": "PRINCIPIANTE",
      "categoria": "FUERZA_TOTAL",
      "duracionEnMinutos": 45
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 1,
  "totalPages": 1
}
```

Campos:
- `content` (`T[]`): Array con los elementos de la página actual.
- `page` (`number`): Índice de la página devuelta (basado en 0).
- `size` (`number`): Tamaño de la página (por defecto 20, máximo 100).
- `totalElements` (`number`): Cantidad total de elementos coincidentes en la base de datos.
- `totalPages` (`number`): Número total de páginas disponibles.

### Parámetros de consulta estándar (Query Params)

Todos los endpoints paginados aceptan los siguientes parámetros opcionales:
- `page`: Número de página solicitado (entero `>= 0`, por defecto `0`).
- `size`: Cantidad de elementos por página (entero `1` a `100`, por defecto `20`). Si se solicita un valor superior a `100`, el backend lo acota automáticamente a `100`.
- `sort`: Campo y dirección de ordenación en formato Spring Data (`campo,asc` o `campo,desc`).

### Endpoints paginados y filtros disponibles

| Endpoint | Método | Orden por defecto | Filtros opcionales (query params) | Descripción |
|---|---|---|---|---|
| `/api/entrenamientos` | GET | `nombre,asc` | `nombre`, `nivel`, `categoria`, `duracionEnMinutos` | Entrenamientos base del catálogo general |
| `/api/mis-entrenamientos` | GET | `id,desc` | `nombre`, `nivel`, `categoria`, `duracionEnMinutos` | Entrenamientos propios del usuario autenticado |
| `/api/entrenamientos-comunidad` | GET | `fechaPublicacion,desc` | `nombre`, `nivel`, `categoria`, `duracionEnMinutos` | Entrenamientos compartidos por la comunidad (`@EntityGraph` autor) |
| `/api/entrenamientos/mi-historial` | GET | `fechaHora,desc` | `q` (texto sobre rutina, ubicación y notas), `duracionMinutos`, `fecha` (ISO datetime) | Historial de entrenamientos completados (`@EntityGraph`) |
| `/api/centros-privados` | GET | `nombre,asc` | `nombre`, `direccion`, `precioMensual` | Centros deportivos base del catálogo |
| `/api/mis-centros-privados` | GET | `id,desc` | `nombre`, `direccion`, `precioMensual` | Centros deportivos propios del usuario |
| `/api/lugares-publicos` | GET | `nombre,asc` | `nombre`, `direccion`, `tipo` | Espacios públicos de entrenamiento (parques, calistenia) |
| `/api/mis-lugares-publicos` | GET | `id,desc` | `nombre`, `direccion`, `tipo` | Lugares públicos propios del usuario |
| `/api/valoraciones/publicas` | GET | `fecha,desc` | `categoria` (`TODOS`, `ENTRENAMIENTOS`, `CENTROS_PRIVADOS`, `LUGARES_PUBLICOS`) | Valoraciones públicas globales (`@EntityGraph` autor) |
| `/api/valoraciones/mis-valoraciones` | GET | `fecha,desc` | `q` (texto sobre comentario) | Valoraciones emitidas por el usuario autenticado |
| `/api/valoraciones/{tipoContenido}/{idContenido}` | GET | `fecha,desc` | Ninguno (parámetros en ruta) | Valoraciones asociadas a un recurso específico |

> **Nota para el frontend:** Los servicios Angular deben actualizar sus tipos de retorno de `Observable<T[]>` a `Observable<PaginaResponse<T>>`, extrayendo `.content` para el renderizado o integrando controles de paginación/scroll según corresponda en las fases 5.2 a 5.4.

