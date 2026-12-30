# Despliegue — Digital-Fit

Estado: **despliegue en producción activo**. URL pública: `https://digital-fit.netlify.app`. La arquitectura distribuida Netlify (frontend estático + proxy inverso `/api/*`) + Render (Spring Boot en contenedor Docker) + Neon (Serverless PostgreSQL 17) está verificada en vivo con sesiones HttpOnly, protección CSRF y prerender estático ([roadmap.md](roadmap.md#fase-7--publicación-y-versión-estable-20)).

## 1. Ejecución local con Docker (recomendada)

Requisitos: Docker Desktop **en marcha** (si no, `docker` responde «failed to connect to the docker API»).

```bash
docker compose up --build      # desde la raíz del repositorio
docker compose down            # parar (los datos de PostgreSQL se conservan en el volumen)
docker compose down -v         # parar y BORRAR los datos de PostgreSQL
```

Credenciales: sin `.env`, Compose usa `digitalfit`/`digitalfit` (solo desarrollo). Para cambiarlas, copia `.env.example` como `.env` en la raíz y edítalo; `.env` no se versiona.

| Servicio | URL / puerto | Notas |
|---|---|---|
| Frontend (nginx) | http://localhost:4200 | nginx (puerto 8080 dentro del contenedor, sin root) reenvía `/api/` al backend |
| Backend | http://localhost:8080 | /actuator/health responde `{"status":"UP"}` sin sesión; el resto de Actuator está protegido |
| PostgreSQL 17 | `localhost:5433` | base `digital_fit`; usuario y contraseña de `.env` o `digitalfit` |

Al arrancar, Flyway aplica automáticamente las migraciones versionadas (`V1__esquema_inicial.sql`, `V2__catalogos_base.sql` y `V3__usuarios_demo.sql`). En desarrollo `ddl-auto=update` y en producción `ddl-auto=validate` (D3, P4). No hay cuentas de prueba: `V12` retira las que sembraba `V3`. El administrador se crea con las variables `ADMIN_INICIAL_*` (ver sección 4.1) y su contraseña no se documenta.

Consultar la base de datos: `docker exec -it digital-fit-postgres psql -U digitalfit -d digital_fit`.

### 1.1 Ejecución con imágenes publicadas de producción (`docker-compose.prod.yml`)

Para desplegar la aplicación utilizando las imágenes inmutables publicadas en Docker Hub en lugar de compilar el código fuente localmente:

```bash
# Validar la configuración
docker compose -f docker-compose.prod.yml config

# Arrancar los contenedores en segundo plano
docker compose -f docker-compose.prod.yml up -d

# Consultar el estado y las sondas de salud
docker compose -f docker-compose.prod.yml ps

# Parar la aplicación conservando el volumen de datos
docker compose -f docker-compose.prod.yml down
```

**Variables de entorno configurables (ficticias, sin secretos en el repositorio):**

| Variable | Valor por defecto | Descripción |
|---|---|---|
| `DB_USERNAME` | `digitalfit` | Usuario de PostgreSQL |
| `DB_PASSWORD` | `digitalfit` | Contraseña de PostgreSQL (definir valor seguro en despliegue) |
| `DB_PORT` | `5433` | Puerto expuesto para el contenedor de PostgreSQL |
| `BACKEND_PORT` | `8080` | Puerto expuesto para la API de Spring Boot |
| `FRONTEND_PORT` | `80` | Puerto expuesto para el contenedor de frontend (nginx) |
| `SPRING_PROFILES_ACTIVE` | `prod` | Perfil activo de Spring Boot (`ddl-auto=validate`, logs en INFO) |
| `SESSION_COOKIE_SECURE` | `true` | Exige flag `Secure` en cookies de sesión sobre HTTPS |
| `CORS_ALLOWED_ORIGINS` | `https://digitalfit.example.com` | Origen web autorizado para CORS en producción |

Las imágenes utilizadas son `manuelklk03/digital-fit-backend:latest` y `manuelklk03/digital-fit-frontend:latest`, publicadas automáticamente por la CI en cada push a `main`. El arranque respeta el orden estricto de disponibilidad mediante `service_healthy`.

## 2. Ejecución local sin Docker

Requisitos: JDK 25, Node.js `^22.22.3`, `^24.15.0` o `>=26` (lo exige Angular CLI 22) con npm y PostgreSQL en marcha. Lo más sencillo es levantar solo la base con Compose: `docker compose up -d postgres`.

**Base de datos.** La conexión se configura con variables de entorno; si no existen, se usan los valores por defecto de `application.properties`, que apuntan al PostgreSQL de Compose:

| Variable | Por defecto |
|---|---|
| `DB_URL` | `jdbc:postgresql://localhost:5433/digital_fit` |
| `DB_USERNAME` | `digitalfit` |
| `DB_PASSWORD` | `digitalfit` |

**Backend**

```bash
cd Backend/digital-fit
mvnw.cmd spring-boot:run        # Windows, CMD
.\mvnw.cmd spring-boot:run      # Windows, PowerShell
sh ./mvnw spring-boot:run       # Linux/macOS/Git Bash
```

En Linux/macOS también funciona `./mvnw` (es ejecutable desde la tarea 1.6).

**Frontend**

```bash
cd Frontend/digital-fit-frontend
npm ci
npm start                       # ng serve en http://localhost:4200
```

> `ng serve` reenvía `/api` al backend en `http://localhost:8080` con `proxy.conf.json` (P1, resuelto). Arranca antes el backend (o `docker compose up postgres backend`). Si el contenedor `frontend` de Compose ocupa el puerto 4200, usa `npx ng serve --port 4300`.

## 3. Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| El navegador recibe 502 al arrancar | Antes del healthcheck, nginx recibía peticiones antes de que Spring estuviera listo | Ya no ocurre: Compose arranca el frontend solo cuando `/actuator/health` del backend responde. Si falla, mira `docker compose ps` y `docker compose logs backend` |
| El backend no conecta con PostgreSQL | Base parada o credenciales distintas | `docker compose up -d postgres`; revisa `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`. Si cambiaste `.env` después de crear el volumen, PostgreSQL conserva el usuario antiguo: `docker compose down -v` (borra los datos) |
| Tablas o datos base no aparecen | Error en JPA o en `data.sql` (los errores de `data.sql` se ignoran por `continue-on-error=true`) | Revisa la consola del backend y `logs/digitalfit.log` |
| El frontend no arranca | Faltan dependencias | `npm ci` en `Frontend/digital-fit-frontend` |
| El frontend no recibe datos | Backend parado u otro puerto (el proxy apunta a 8080) | Arranca el backend en 8080 o usa Docker Compose |
| Puerto ocupado (5433, 4200, 8080) | Otra aplicación lo usa | Ciérrala o cambia el puerto en `docker-compose.yml` |
| `docker` no conecta con la API | Docker Desktop no está iniciado | Inicia Docker Desktop y espera a que el motor esté listo |

## 4. Despliegue público (fase 2)

Objetivo: frontend, backend y base de datos en planes **gratuitos** (no pruebas temporales ni de pago), con autenticación y persistencia reales.

Consulta de documentación oficial: **2026-11-03**. Los límites pueden cambiar. «Sin caducidad publicada» describe el plan consultado; no garantiza que el proveedor mantenga sus condiciones. Para el frontend estático, CPU, RAM y suspensión del servidor Java no aplican: Spring Boot necesita un servicio aparte.

### Frontend estático

| Proveedor | Plan y límites | Tarjeta, caducidad y encaje |
|---|---|---|
| [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/) | Free: 500 compilaciones/mes, una simultánea, 20 min por compilación, 20 000 archivos y 25 MiB por archivo. [Node.js del entorno de compilación](https://developers.cloudflare.com/pages/configuration/build-image/) configurable. | Sin caducidad publicada; tarjeta no confirmada en la documentación consultada. [Admite Angular y vistas previas de PR](https://developers.cloudflare.com/pages/framework-guides/deploy-an-angular-site/). Entrega global. [Su archivo `_redirects` no admite proxy a dominios externos](https://developers.cloudflare.com/pages/configuration/redirects/); haría falta una Function o un Worker. |
| [Netlify](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) | Free: 300 créditos/mes, límite estricto; [15 créditos por despliegue de producción y 20 por GB servido](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/). Un build simultáneo y CDN global. | Plan de $0 sin caducidad publicada y sin recarga automática. Con el límite, el sitio puede pausarse hasta el siguiente ciclo. Tarjeta no confirmada para la cuenta actual; los planes anteriores al 4-9-2025 usan condiciones distintas. |
| [Vercel](https://vercel.com/docs/plans/hobby) | Hobby: gratis; 100 GB de transferencia rápida y [100 despliegues/día](https://vercel.com/docs/limits). Entrega global. | Sin caducidad fija, pero el plan se [limita al uso personal no comercial](https://vercel.com/legal/terms). La aptitud de este portfolio para Hobby y el proxy `/api` se deben confirmar antes de elegirlo. Tarjeta no confirmada. |
| [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) | Disponible en repositorios públicos con GitHub Free; [sitio ≤1 GB, límite flexible de 100 GB/mes y 10 builds/h](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). | Sin caducidad publicada ni tarjeta documentada. Solo sirve archivos estáticos; no ofrece el proxy `/api` previsto en D9. Habría que cambiar la estrategia de sesión y CORS o usar otro proxy. |

### Backend Java en contenedor

| Proveedor | Plan y límites | Tarjeta, caducidad y encaje |
|---|---|---|
| [Render](https://render.com/docs/free) | Web Service Free: [512 MB RAM](https://render.com/pricing), 750 horas de instancia/mes por workspace. Se duerme tras 15 min sin tráfico y tarda alrededor de 1 min en despertar. Sistema de archivos efímero; admite imágenes Docker. | Sin caducidad fija publicada para el servicio web. Sin método de pago, el exceso de ancho de banda suspende servicios hasta el mes siguiente. Hay que medir si Spring Boot 4 con Java 25 cabe en 512 MB. Región concreta por elegir. |
| [Koyeb](https://www.koyeb.com/docs/reference/instances) | Una instancia Free por organización: 0,1 vCPU, 512 MB RAM y 2 GB SSD; Frankfurt o Washington. [Escala a cero tras 1 hora sin tráfico](https://www.koyeb.com/docs/run-and-scale/scale-to-zero). | [Exige tarjeta y hace una retención temporal de $29 para validarla](https://www.koyeb.com/docs/faqs/pricing). Sin caducidad fija publicada. La CPU y memoria son ajustadas para este backend; requiere prueba real. |
| [Fly.io](https://fly.io/docs/about/free-trial/) | Prueba de 7 días o 2 horas de VM, lo que se agote antes. | **Descartado como plan gratuito permanente**: al terminar la prueba, las aplicaciones se detienen hasta configurar facturación. |
| [Google Cloud Run](https://cloud.google.com/run/pricing) | Cuota gratuita mensual con facturación por petición: 180 000 vCPU-s, 360 000 GiB-s y 2 millones de peticiones (base de precios de `us-central1`). Escala a cero; las instancias no conservan archivos locales. Madrid figura entre las regiones, pero el coste depende de la región. | [Requiere cuenta de facturación](https://cloud.google.com/run/docs/quickstarts/deploy-container). La cuota gratuita no es un tope de gasto: puede haber cargos por exceso o red. Sin caducidad publicada para la cuota. No cumple la condición de coste garantizado cero sin controles adicionales. |

### PostgreSQL gestionado

| Proveedor | Plan y límites | Tarjeta, caducidad y encaje |
|---|---|---|
| [Neon](https://neon.com/pricing) | Free: 1 GB por proyecto, 100 CU-h/mes por proyecto y 5 GB de transferencia. El cómputo escala a cero tras 5 min de inactividad y vuelve con la siguiente consulta; los datos permanecen. | Sin tarjeta ni límite temporal. Si se agotan horas o transferencia, se suspende el cómputo hasta el siguiente ciclo. Región por elegir según el backend. Es el candidato más prometedor para la prueba 2.4. |
| [Supabase](https://supabase.com/pricing) | Free: 500 MB de base de datos por proyecto, 2 proyectos activos y 5 GB de salida. [Puede pausar el proyecto tras una semana de poca actividad](https://supabase.com/docs/guides/platform/free-project-pausing). | Sin caducidad fija publicada; tarjeta no confirmada. La pausa exige restauración y perjudica una demo pública poco visitada. Región por elegir. |
| [Render Postgres](https://render.com/docs/free) | Free: 1 GB, una base por workspace y sin copias de seguridad. | **Descartado para persistencia duradera**: expira a los 30 días y sus datos se eliminan tras otros 14 días si no se actualiza al plan de pago. |

**Propuesta documental (2.2):** [Netlify permite reenviar `/api/*` a una API externa](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/), por lo que se propone para Angular junto con Render para Spring Boot y Neon para PostgreSQL. El navegador usaría el origen de Netlify y mantendría la sesión mediante una cookie de primera parte. Esta combinación no está desplegada ni verificada: antes del despliegue final habrá que preparar staging y producción por separado y probar en URLs reales memoria, arranque, proxy, `Set-Cookie`, CSRF, permisos, persistencia y coste de ambos entornos. No se han creado cuentas ni servicios.

Puntos que condicionan la elección:

- **Memoria**: Spring Boot con Java 25 necesita normalmente varios cientos de MB; hay que medirlo con la configuración real.
- **Sesión por cookie**: el proxy `/api/*` propuesto permite que el navegador llame al origen del frontend. Hay que comprobar que transmite `Set-Cookie` y que la cookie de primera parte funciona; CSRF debe activarse antes de publicar (decisión D2). Si se prescinde del proxy y el navegador llama a otro dominio, habrá que rediseñar la configuración de cookies y CORS.
- **Suspensión y arranque en frío (*cold start*)**: En el plan gratuito de Render, el backend entra en suspensión tras 15 minutos sin peticiones. La primera llamada puede tardar ~35–45 segundos en levantar el contenedor, provocando en ocasiones un `504 Gateway Timeout` provisional en el proxy de Netlify; un reintento a los pocos segundos responde de inmediato (200 OK en ~5 s). Se optó conscientemente por documentar este límite técnico en lugar de configurar pings periódicos artificiales para preservar las 750 horas mensuales gratuitas de Render y evitar suspensiones de cuenta a final de mes.

### 4.1 Matriz de entornos dev, staging y prod (Tarea 2.3)

La configuración de la aplicación está parametrizada para operar en tres entornos segregados sin compartir datos ni secretos:

| Variable / Parámetro | Desarrollo local (`dev`) | Staging (`staging`) | Producción (`prod`) |
|---|---|---|---|
| **Frontend** | `http://localhost:4200` (Angular CLI / nginx) | `https://staging--digital-fit.netlify.app` (Netlify) | `https://digital-fit.netlify.app` (Netlify / dominio propio) |
| **Backend API** | `http://localhost:8080` (Spring Boot local / Compose) | `https://digital-fit-backend-staging.onrender.com` (Render Web Service) | `https://digital-fit-backend.onrender.com` (Render Web Service) |
| **Base de datos** | PostgreSQL 17 local (`localhost:5433/digital_fit`) | Neon Serverless PostgreSQL (rama `staging`) | Neon Serverless PostgreSQL (rama `main`) |
| `SPRING_PROFILES_ACTIVE` | `dev` | `staging` | `prod` |
| `spring.jpa.hibernate.ddl-auto` | `update` | `validate` | `validate` |
| `show-sql` / logs SQL | `true` (SQL formateado en consola) | `false` | `false` |
| Nivel de logs | `DEBUG` (en consola y `logs/digitalfit.log`) | `INFO` (`logs/digitalfit-staging.log`) | `INFO` (`logs/digitalfit.log`) |
| `server.error.include-stacktrace` | `always` | `never` | `never` |
| `SESSION_COOKIE_SECURE` | `false` (permite cookies HTTP sobre `localhost`) | `true` (requiere HTTPS estricto) | `true` (requiere HTTPS estricto) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:4200` | `https://staging--digital-fit.netlify.app` | `https://digital-fit.netlify.app` |
| **Proxy inverso `/api/*`** | `proxy.conf.json` / nginx Docker Compose | `netlify.toml` (`/api/*` → Render staging) | `netlify.toml` (`/api/*` → Render prod) |

**Códigos por correo (opcional):** con `BREVO_API_KEY` y `CORREO_REMITENTE` en el backend, el registro pide un código enviado al correo y el acceso ofrece recuperar la contraseña. El remitente debe estar verificado en Brevo. Sin las dos variables, ambas funciones están apagadas. Los códigos viven en memoria, caducan a los 10 minutos y un reinicio los borra.

**Compose de producción:** exige `DB_PASSWORD` y no publica la base de datos ni el backend. Un volumen de PostgreSQL ya creado conserva su contraseña anterior: cámbiala con `ALTER USER` antes de poner la nueva.

**Administrador inicial por entorno:** el backend puede crear un administrador al arrancar si defines `ADMIN_INICIAL_USERNAME`, `ADMIN_INICIAL_EMAIL` y `ADMIN_INICIAL_PASSWORD` (las tres o ninguna; contraseña de 12 caracteres como mínimo). Se pone como secreto del servicio (en Render, en sus variables de entorno), nunca en el repositorio. Si la cuenta ya existe no se modifica; si la configuración está incompleta, la contraseña es corta o el correo ya es de otra cuenta, el arranque falla en lugar de continuar sin administrador. Los nombres están en `.env.example` con valores ficticios.

**Arquitectura de sesión y cookies (D2, D9):**
El frontend en Netlify reenvía las llamadas `/api/*` mediante las reglas de redirección de `netlify.toml` hacia el servicio web de Render con código `200` (proxy inverso transparente). Esto permite que el navegador se comunique únicamente con el origen del frontend, recibiendo la cookie de sesión `JSESSIONID` (`HttpOnly`, `SameSite=Lax`, `Secure`) como cookie de primera parte (*first-party cookie*), evitando las restricciones modernas de navegadores contra cookies de terceros (*third-party cookies*).


**Límite conocido (revisión de Codex, 2026-11-11):** `netlify.toml` reenvía `/api/*` siempre al backend de **producción** en Render (`digital-fit-backend.onrender.com`). Mientras no exista un backend de staging, los *deploy previews* y *branch deploys* de Netlify usarían los datos de producción: no los actives para este sitio. Un staging real exigiría un sitio de Netlify propio con su `netlify.toml` y su destino de proxy. **Comprobado en la documentación de Netlify (2026-12-18):** las reglas `[[redirects]]` y `[[headers]]` de `netlify.toml` son globales y no se pueden limitar a un contexto de despliegue (a diferencia de `[build]`). Para que las vistas previas apunten a otro backend hay que generar un archivo `_redirects` por despliegue a partir de la variable `CONTEXT` durante la construcción, o usar un sitio de Netlify separado. Mientras no exista ese staging, lo más simple es desactivar las vistas previas y los *branch deploys* del sitio en su configuración de despliegue continuo (revisar el nombre exacto del menú en Netlify). Esto no está probado: no se ha ejecutado nada contra Netlify.

### Publicar el frontend a mano

Netlify no compila al hacer push ni al abrir una PR (`ignore = "exit 0"` en `netlify.toml`). Para publicar, desde la raíz del repositorio y con `main` actualizado:

```powershell
npx netlify-cli login
Set-Location Frontend/digital-fit-frontend; npm ci; npm run build; Set-Location ../..
npx netlify-cli deploy --prod --no-build --site 2dbd8e63-57b0-4e63-a392-a8a88a4bb009 --dir Frontend/digital-fit-frontend/dist/digital-fit-frontend/browser
```

El `login` solo hace falta la primera vez. Estos pasos aún no se han ejecutado. Cada publicación en producción sigue consumiendo créditos.

### 4.2 Volver a publicar el frontend

El backend se despliega solo en cada fusión a `main` (deploy hook de Render). El frontend, al tener las construcciones paradas en Netlify, no.

1. En Netlify: *Project configuration → Developer settings → Continuous deployment → Branches and deploy contexts → Configure*. Desactiva *Deploy Previews* y deja *Branch deploys* en *None*. Así las PR no construyen nada ([documentación](https://docs.netlify.com/deploy/deploy-types/deploy-previews/)).
2. Reactiva las construcciones ([Stop or activate builds](https://docs.netlify.com/build/configure-builds/stop-or-activate-builds/)) y lanza *Deploys → Trigger deploy*.
3. Si quieres publicar solo cuando tú lo decidas, bloquea la publicación automática después del primer despliegue ([Manage deploys](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/)).
4. En Render no cambia nada si la URL de Netlify es la misma. Para tener administrador, añade `ADMIN_INICIAL_*` (sección 4.1).

**Problema conocido (2026-12-23):** desde Render fallan las consultas a OpenStreetMap: Explorar solo devuelve los sitios de la base de datos y la búsqueda de direcciones vuelve vacía. En local funcionan. Para ver el motivo, busca en los logs de Render `Overpass respondió con HTTP` o `Fallo consultando Overpass`. Se puede probar otro servidor con la variable `APP_OSM_OVERPASS_URL`.

## 5. Verificación de un despliegue

1. Backend: un endpoint de salud responde (por ejemplo `/actuator/health`, si se expone) y los logs no muestran errores de conexión.
2. Recorrido mínimo: registro → login → crear un recurso propio → cerrar sesión → volver a entrar → el recurso sigue ahí.
3. Permisos: un usuario no ve recursos de otro; `/api/admin/**` responde 403 a un usuario normal.
4. HTTPS en frontend y API; la cookie tiene `Secure`.
5. Atribución de OpenStreetMap visible en el mapa.
