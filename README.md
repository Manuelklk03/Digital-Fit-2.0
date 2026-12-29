# Digital-Fit 2.0

[![CI](https://github.com/Manuelklk03/Digital-Fit-2.0/actions/workflows/ci.yml/badge.svg)](https://github.com/Manuelklk03/Digital-Fit-2.0/actions/workflows/ci.yml)
[![Quality Gate](https://sonarcloud.io/api/project_badges/measure?project=Manuelklk03_Digital-Fit-Proyecto&metric=alert_status)](https://sonarcloud.io/dashboard?id=Manuelklk03_Digital-Fit-Proyecto)
[![Cobertura](https://sonarcloud.io/api/project_badges/measure?project=Manuelklk03_Digital-Fit-Proyecto&metric=coverage)](https://sonarcloud.io/dashboard?id=Manuelklk03_Digital-Fit-Proyecto)

![Angular](https://img.shields.io/badge/Angular_22-DD0031?style=flat-square&logo=angular&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript_6-3178C6?style=flat-square&logo=typescript&logoColor=white) ![Spring Boot](https://img.shields.io/badge/Spring_Boot_4-6DB33F?style=flat-square&logo=springboot&logoColor=white) ![Java](https://img.shields.io/badge/Java_25-437291?style=flat-square&logo=openjdk&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL_17-4169E1?style=flat-square&logo=postgresql&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)

**Encuentra dónde entrenar, organiza tus rutinas y registra tu constancia.** Digital-Fit reúne un mapa de sitios deportivos, una biblioteca de ejercicios animados y tu historial de entrenos en una sola aplicación web, con estética de templo griego.

**Web:** <https://digitalfit.manuelcasinos.es>

> La web publicada puede ir por detrás de `main`. Lo último (biblioteca de ejercicios y ejercicios en las rutinas) se verá con el próximo despliegue.

![Pantalla de acceso, con la puerta del templo de fondo](docs/img/acceso.jpg)

## Qué puedes hacer

| | |
|---|---|
| **Explorar** | Mapa con gimnasios, parques de calistenia, pistas y piscinas de OpenStreetMap, filtros por actividad y distancia, búsqueda por dirección y «Cómo llegar». |
| **Mis sitios** | Guarda los sitios que usas o añade los tuyos, y avisa de sitios sin verificar. |
| **Ejercicios** | 546 ejercicios con animación, pasos y músculos trabajados. Busca por nombre, músculo o material. |
| **Rutinas** | Rutinas base con sus series y repeticiones. Cópialas y cambia sus ejercicios, o comparte y aprovecha las de la comunidad. |
| **Progreso** | Historial de sesiones, estadísticas y valoraciones. |
| **Cuenta** | Alta con código por correo, recuperación de contraseña, foto de perfil y borrado de la cuenta. |

La interfaz está en castellano, valenciano, inglés y francés, con tema claro y oscuro.

## La aplicación

Capturas de una copia local con una cuenta de ejemplo.

### Inicio y espacio personal

![Portada](docs/img/inicio.jpg)
![Mi espacio](docs/img/mi-espacio.jpg)

### Entrenar

![Entrenar: rutinas base, propias y de la comunidad](docs/img/entrenar.jpg)

### Biblioteca de ejercicios

![Lista de ejercicios con buscador y filtros](docs/img/ejercicios.jpg)
![Ficha de un ejercicio con su animación y sus pasos](docs/img/ficha.jpg)

### Rutinas

![Ejercicios de una rutina con series y repeticiones](docs/img/rutina.jpg)
![Editor de los ejercicios de una rutina propia](docs/img/editor.jpg)

### Explorar y progreso

![Mapa de sitios deportivos](docs/img/explorar.jpg)
![Resumen de progreso](docs/img/progreso.jpg)

### En el móvil

<p>
  <img src="docs/img/movil-espacio.jpg" alt="Mi espacio en el móvil" width="24%">
  <img src="docs/img/movil-ejercicios.jpg" alt="Biblioteca de ejercicios en el móvil" width="24%">
  <img src="docs/img/movil-rutina.jpg" alt="Rutina en el móvil" width="24%">
  <img src="docs/img/movil-explorar.jpg" alt="Mapa en el móvil" width="24%">
</p>

## Cómo está montado

```mermaid
flowchart LR
  U[Navegador] -->|HTTPS| N[Netlify<br/>Angular]
  N -->|/api| R[Render<br/>Spring Boot]
  R --> D[(Neon<br/>PostgreSQL)]
  R --> O[Overpass y Nominatim<br/>OpenStreetMap]
  U --> J[jsDelivr<br/>imágenes de ejercicios]
  U --> T[Teselas de<br/>OpenStreetMap]
```

| Capa | Tecnologías |
|---|---|
| Frontend | Angular 22, TypeScript 6, Tailwind CSS 4, Leaflet, Three.js (entrada 3D) |
| Backend | Java 25, Spring Boot 4, Spring Security, Spring Data JPA, Flyway |
| Datos | PostgreSQL 17 |
| Calidad | Vitest, JUnit, Playwright, ESLint, Prettier, SonarQube Cloud |
| Entrega | Docker, GitHub Actions, Netlify, Render, Neon |

Cada cambio entra por una pull request que pasa tests, lint, análisis de SonarQube, pruebas de extremo a extremo y la construcción de las imágenes Docker. Al fusionar, el backend se publica solo.

**Seguridad:** sesión en cookie `HttpOnly`, protección CSRF, límite de intentos y de escrituras, captcha (Turnstile), cabeceras CSP y HSTS, y comprobación en el servidor de que cada recurso es de quien lo pide. Política de reporte en [SECURITY.md](SECURITY.md).

**Arranque en frío:** el plan gratuito de Render duerme el backend tras 15 minutos sin uso; la primera petición puede tardar más de un minuto.

## Ejecutarlo en tu equipo

Necesitas Git y Docker Desktop.

```bash
git clone https://github.com/Manuelklk03/Digital-Fit-2.0.git
cd Digital-Fit-2.0
docker compose up --build
```

- Aplicación: <http://localhost:4200>
- API: <http://localhost:8080> (salud en `/actuator/health`)

No hay cuentas sembradas: regístrate. Sin claves de correo ni de Turnstile, el alta funciona sin código. `docker compose down` para; con `-v` además borra los datos.

Más detalle en [arquitectura](docs/architecture.md), [despliegue](docs/deployment.md) y [flujo de Git](docs/git-workflow.md). Los cambios están en el [CHANGELOG](CHANGELOG.md).

## Créditos

- Ejercicios e imágenes: [open-exercises-3d](https://github.com/yupipi93/open-exercises-3d), CC BY-SA 4.0.
- Mapas y sitios: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL.
- El resto de recursos, en [docs/recursos-externos.md](docs/recursos-externos.md).

## Origen y autor

Nació como proyecto final de Desarrollo de Aplicaciones Web ([`v1.0.0`](https://github.com/Manuelklk03/Digital-Fit-2.0/tree/v1.0.0)) y la versión 2.0 lo rehace como aplicación publicada.

**Manuel Casinos Pérez** · [Portfolio](https://manuelcasinos.es/) · [GitHub](https://github.com/Manuelklk03) · [LinkedIn](https://www.linkedin.com/in/manuel-casinos-perez/)
