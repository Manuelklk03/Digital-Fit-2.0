# Digital-Fit 2.0

[![CI](https://github.com/Manuelklk03/Digital-Fit-2.0/actions/workflows/ci.yml/badge.svg)](https://github.com/Manuelklk03/Digital-Fit-2.0/actions/workflows/ci.yml)
[![Quality Gate](https://sonarcloud.io/api/project_badges/measure?project=Manuelklk03_Digital-Fit-2.0&metric=alert_status)](https://sonarcloud.io/dashboard?id=Manuelklk03_Digital-Fit-2.0)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=Manuelklk03_Digital-Fit-2.0&metric=coverage)](https://sonarcloud.io/dashboard?id=Manuelklk03_Digital-Fit-2.0)

![Digital Fit 2.0: Explorar, Mis sitios, entrenar y registrar](docs/assets/readme/hero.svg)

![Beta 2.0-estoica](https://img.shields.io/badge/Beta_2.0-estoica-20241D?style=for-the-badge) ![Angular](https://img.shields.io/badge/Angular-DD0031?style=for-the-badge&logo=angular&logoColor=white) ![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?style=for-the-badge&logo=springboot&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white) ![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white) ![Desplegado](https://img.shields.io/badge/Desplegado-2E7D32?style=for-the-badge)

Aplicación web para encontrar dónde entrenar, guardar tus sitios y registrar la constancia. La **beta 2.0** sigue una dirección de diseño **estoica** —sobria, clara y sin ruido— y ordena la experiencia en un recorrido principal: **Explorar → Mis sitios → Entrenar → Registrar**.

Permite localizar centros privados y espacios públicos en un mapa interactivo, gestionar rutinas, consultar aportaciones de la comunidad, analizar el progreso y valorar sitios y entrenamientos. La beta 2.0 todavía no está desplegada: de momento se prueba en local; la arquitectura de despliegue prevista se describe más abajo.

🌐 **Despliegue público:** pendiente. La beta 2.0 aún no está desplegada y `digital-fit.netlify.app` todavía no sirve la aplicación.

---

## Capturas de la Aplicación

### Portada Principal (`/inicio`)
*Entrada sobria de la beta estoica: qué es Digital Fit, acceso a Explorar y camino directo a Mis sitios.*
![Portada Digital-Fit 2.0](docs/img/01-portada-inicio.png)

### Exploración y Mapa Deportivo (`/explorar`)
*Primer paso del recorrido: gimnasios, polideportivos, pistas y parques de calistenia con filtros, distancias y guardado en Mis sitios.*
![Explorar Mapa](docs/img/02-explorar-mapa.png)

### Catálogo y Gestión de Entrenamientos (`/entrenamientos`)
*Biblioteca por objetivo, nivel y duración, junto a rutinas propias y de la comunidad para pasar de encontrar sitio a entrenar.*
![Catálogo de Entrenamientos](docs/img/03-catalogo-entrenamientos.png)

### Acceso y Cuentas de Demostración (`/login`)
*Autenticación con protección CSRF y rate limiting. El acceso de evaluación debe ser contenido y de solo lectura; ver la nota de seguridad siguiente.*
![Login y Acceso Demo](docs/img/04-login-demo.png)

---

## Cuentas de Demostración para Evaluación

Para evaluar la beta sin exponer la aplicación, el acceso demo debe ser **contenido y de solo lectura**: permitir recorrer Explorar, Mis sitios, entrenamientos y progreso sin publicar credenciales reutilizables ni conceder permisos de administración reales.

| Acceso | Estado seguro buscado | Alcance |
|---|---|---|
| Evaluación pública | Contenido / solo lectura, pendiente de asegurar | Recorrer la beta y consultar datos de ejemplo sin mutaciones sensibles |
| Administración | Solo cuentas internas autorizadas | Catálogo y gestión interna fuera del acceso demo |

> No se publican contraseñas demo en este README. Antes de promocionar un acceso directo en [Inicio de Sesión](https://digital-fit.netlify.app/login), debe comprobarse que la cuenta de evaluación no puede crear administradores ni modificar datos reales.

---

## Funcionalidades Principales

- **Explorar → Mis sitios:** Mapa interactivo (Leaflet + OpenStreetMap) con geolocalización, búsqueda y filtros entre centros privados y espacios públicos; los sitios guardados forman el punto de partida personal de la beta.
- **Diseño estoico de beta:** interfaz sobria y legible, centrada en encontrar sitio, entrenar y registrar sin distracciones.
- **Entrenamientos Estructurados:** Catálogo base estructurado por categorías de fuerza, cardio, calistenia y movilidad; gestión de rutinas propias (`Mis entrenamientos`), espacio de comunidad deportiva e historial cronológico de sesiones realizadas.
- **Progreso y Estadísticas:** Resumen de volumen de actividad (días activos, minutos acumulados, entrenamientos completados) y valoraciones de 1 a 5 estrellas con comentarios de la comunidad.
- **Panel de Administración:** Control interno del catálogo maestro de entrenamientos y centros deportivos. No forma parte del acceso demo público, que debe permanecer contenido y de solo lectura.
- **Seguridad en Profundidad:**
  - Sesión persistente mediante cookie `HttpOnly` (`JSESSIONID`) aislada de scripts de cliente.
  - Protección activa contra ataques CSRF (`XSRF-TOKEN` / `X-XSRF-TOKEN`) con integración en Angular HttpClient.
  - Limitador de tasa (*Rate Limiting*) en intentos de inicio de sesión: tras 5 fallos consecutivos se bloquea temporalmente el intento con `429 Too Many Requests` (RFC 7807) y cabecera `Retry-After`.
  - Cabeceras perimetrales HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` y aislamiento estricto de diagnósticos (`/actuator`).
- **SEO y Rendimiento:**
  - Prerenderizado estático con `@angular/ssr` (`outputMode: "static"`) de las páginas públicas (`/inicio`, `/login`, `/register`).
  - Metadatos semánticos, `robots.txt`, `sitemap.xml`, URL canónica estricta y datos estructurados JSON-LD (`WebApplication` y `BreadcrumbList`).
  - Resultados Lighthouse móvil en producción: **Rendimiento 87–89**, **Accesibilidad 95–96**, **Buenas prácticas 96**, **SEO 100**, con TBT de 20–40 ms.

---

## Stack Tecnológico

| Capa | Tecnologías |
|---|---|
| **Frontend** | Angular 22, TypeScript 6.0, Tailwind CSS v4, PostCSS, Leaflet, Vitest |
| **Backend** | Java 25, Spring Boot 4, Spring Security, Spring Data JPA, Hibernate, Flyway |
| **Base de Datos** | PostgreSQL 17 (Neon Serverless en producción) |
| **DevOps y Cloud** | Docker, Docker Compose, GitHub Actions (CI/CD), Netlify (CDN y proxy inverso), Render (Web Service) |
| **Calidad y Tests** | SonarQube Cloud (Quality Gate *Sonar way*), Playwright (E2E), Prettier, ESLint |

Detalle de decisiones y patrones en [docs/architecture.md](docs/architecture.md).

---

## Ejecución en Local con Docker

Requisitos: **Docker Desktop** iniciado y **Git**.

1. Clonar el repositorio:
   ```bash
   git clone https://github.com/Manuelklk03/Digital-Fit-2.0.git
   cd Digital-Fit-2.0
   ```

2. Arrancar todos los servicios (PostgreSQL 17, Backend Spring Boot y Frontend Angular con nginx):
   ```bash
   docker compose up --build
   ```

3. Acceder a los servicios:
   - **Frontend (SPA):** [http://localhost:4200](http://localhost:4200)
   - **Backend API:** [http://localhost:8080](http://localhost:8080)
   - **Salud del Backend:** [http://localhost:8080/actuator/health](http://localhost:8080/actuator/health)
   - **PostgreSQL:** `localhost:5433` (Base: `digital_fit`, Usuario: `digitalfit`, Clave: `digitalfit`)

Para detener los contenedores conservando los datos:
```bash
docker compose down
```

Para detener y reiniciar la base de datos limpia:
```bash
docker compose down -v
```

---

## Arquitectura de Despliegue en la Nube (prevista)

Cuando se despliegue la beta 2.0, está previsto organizarlo en tres proveedores bajo planes gratuitos permanentes:

```text
Navegador (Usuario)
       │
       ▼ (HTTPS)
Netlify CDN (https://digital-fit.netlify.app)
  ├── Páginas públicas prerenderizadas (/inicio, /login, /register)
  ├── Fallback SPA para rutas privadas (index.csr.html con noindex)
  └── Proxy inverso perimetral: /api/*  ──►  Render Web Service
                                                    │
                                                    ▼ (JDBC SSL)
                                           Neon Serverless PostgreSQL 17
```

- **Netlify:** Alojamiento estático global y proxy inverso que evita peticiones entre dominios cruzados, permitiendo cookies de primera parte con atributos `Secure` y `SameSite=Lax`.
- **Render:** Ejecución del contenedor backend compilado y firmado en Docker Hub (`manuelklk03/digital-fit-backend`).
- **Neon:** Base de datos PostgreSQL 17 gestionada con migraciones versionadas mediante Flyway.

> [!NOTE]
> **Arranque en frío (*Cold Start*) en el nivel gratuito de Render:**  
> En el plan gratuito de Render, el contenedor entra en suspensión automática tras 15 minutos sin tráfico para no agotar las 750 horas mensuales de la cuenta. Si el servicio lleva un tiempo inactivo, la primera petición puede tardar entre 30 y 45 segundos en arrancar el backend de Spring Boot (en ocasiones el proxy perimetral de Netlify devuelve un `504` provisional en ese primer contacto); una vez despierto, un reintento a los pocos segundos responde con normalidad y las peticiones subsiguientes operan con fluidez.

Guía completa de configuración de entornos en [docs/deployment.md](docs/deployment.md).

---

## Origen y Evolución del Proyecto

Digital-Fit se originó como proyecto final del ciclo formativo de grado superior en Desarrollo de Aplicaciones Web (DAW). Dicha versión académica inicial se encuentra preservada en el tag inmutable [`v1.0.0`](https://github.com/Manuelklk03/Digital-Fit-2.0/tree/v1.0.0).

La versión **2.0** representa una refactorización integral hacia estándares profesionales de la industria y, en su beta actual, una simplificación estoica del recorrido **Explorar → Mis sitios**: migración a PostgreSQL y Flyway, pipeline completo de integración continua con SonarQube Cloud y pruebas E2E en Playwright, sistema de diseño desacoplado con Tailwind CSS y tokens semánticos, estandarización de errores HTTP en RFC 7807 (`ProblemDetail`), seguridad CSRF / rate limiting y prerenderizado estático con `@angular/ssr`. Historial completo de cambios en [CHANGELOG.md](CHANGELOG.md).

---

## Autor

**Manuel Casinos Pérez** · [Portfolio](https://manuelcasinos.es/) · [GitHub](https://github.com/Manuelklk03) · [LinkedIn](https://www.linkedin.com/in/manuel-casinos-perez/)
