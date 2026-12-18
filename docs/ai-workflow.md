# Flujo de trabajo con IA — Digital-Fit

Cómo colaboran Claude Code y Codex en este proyecto, qué herramientas hay disponibles y cómo se evita gastar tokens sin perder calidad.

## Herramientas comprobadas (2026-10-26, PC de Manuel)

| Herramienta | Estado | Cómo se usa |
|---|---|---|
| Claude Code (extensión de VS Code) | Disponible | Guía paso a paso y comprueba; edita solo en tareas autorizadas |
| Plugin `codex@openai-codex` (v1.0.6) | **Listo**: Codex CLI 0.164.0, sesión ChatGPT activa, runtime avanzado | `/codex:review`, `/codex:rescue`, agente `codex:codex-rescue`. Puerta de revisión al cerrar desactivada (`/codex:setup --enable-review-gate` para activarla) |
| Codex CLI (`codex`) | Disponible en `~/.local/bin` | Uso directo desde terminal |
| Claudex (BeamoTech v1.6.4, reparada) | **No funciona**: `claudex --doctor` → «The Codex Windows installation is incomplete: codex.ps1 is missing beside the selected batch shim» | Lanzador aparte de Claude Code; no se usa hasta repararlo |
| Skill `token-efficient-workflow` (Codex) | Instalada en `~/.agents/skills/token-efficient-workflow` | El nombre real es `token-efficient-workflow`, no `token-efficiency-workflow` |
| Java / Maven | No están en el PATH | El backend se compila con Docker (ver [git-workflow.md](git-workflow.md#checklist-de-pr)) |
| Docker | 29.9.2 instalado | Docker Desktop debe estar arrancado |
| GitHub CLI | 2.102.0, autenticado como `Manuelklk03` | PR, merges, configuración del repositorio |

Para volver a comprobar: `node "<ruta del plugin>/scripts/codex-companion.mjs" setup --json` (o `/codex:setup`), `claudex --doctor`, `gh auth status`.

## Plugins de Claude Code

Activos globalmente (`~/.claude/settings.json`): frontend-stack (con frontend-design, impeccable, ui-ux-pro-max, taste, emil-design-eng), imagegen-skills, ponytail, andrej-karpathy-skills, grill-me, antislop, caveman, claude-mem, claude-code-setup, superpowers, headroom y codex.

Configuración del proyecto (`.claude/settings.json`), igual que ValveDex:

- **Desactivados aquí**: `caveman` (respuestas telegráficas que recortan las explicaciones), `superpowers` (impone su propio flujo de planes y ramas) y `claude-mem` (memoria fuera del repositorio; la continuidad vive en `docs/STATUS.md`).
- **Desactivados también (2026-11-11)**: `oh-my-claudecode` y `mempalace` (flujos y memoria propios que chocan con el modo guiado y con `STATUS.md`), `cli-anything` y `lemo-opuscar` (sin uso en este proyecto), `vercel` y `supabase` (el stack es Netlify, Render y Neon) y `scroll-world` (Three.js y scroll cinematográfico descartados en D15). Cada plugin desactivado deja de cargar su lista de skills en la sesión.
- **`ponytail` en `lite`** (`PONYTAIL_DEFAULT_MODE=lite`): construye lo pedido y menciona en una línea la alternativa más simple, sin recortar explicaciones.

Los cambios de `.claude/settings.json` se aplican al abrir una sesión nueva de Claude Code.

## Qué skill usar en cada momento

| Momento | Skill |
|---|---|
| Decisiones de producto o datos que cambian el diseño | `grill-me` (preguntas que cambien el resultado, no de rutina) |
| Dirección visual y componentes | `frontend-stack` como director; apoyan `impeccable`, `frontend-design`, `taste`, `ui-ux-pro-max`, `emil-design-eng` (movimiento) e `imagegen-skills` (referencias) |
| Textos visibles y páginas nuevas | `antislop` (y `antislop-copywriting`, `antislop-forms`, `antislop-nav` según el caso) |
| Revisión de UI | agente `frontend-stack:ui-reviewer` |
| Cambios mínimos | `ponytail` (lite), `andrej-karpathy-skills` |
| Configuración de Claude Code | `claude-code-setup` |
| SEO (tarea 3.9) | `claude-seo` (`seo-technical`, `seo-schema`, `seo-sitemap`, `seo-audit`) |
| Rendimiento y accesibilidad medidos (6.3) | `chrome-devtools-mcp` (Lighthouse, `a11y-debugging`, `debug-optimize-lcp`) |
| Revisión de seguridad (7.0) | `security-audit`, solo con visto bueno de Manuel |
| Revisión por bloque | `codex` (plantilla de abajo) y, para UI, `frontend-stack:ui-reviewer` |

No se activan todos los plugins por sistema: cada skill se carga cuando su tarea lo pide. `taste` queda disponible pero no lidera: la dirección visual (estoico griego, ver [design-system.md](design-system.md)) ya está decidida y no se apilan estilos.

## Skills para el pulido visual y la interacción (2026-12-13)

Manuel pidió que todas las pantallas ganen detalle e interacción, empezando por la **guía inicial** (Dashboard), para que la aplicación se sienta como una app de usuario. Estas skills ya están disponibles (plugins globales; `.claude/settings.json` no las desactiva), así que no hay cambio de configuración: esta tabla indica cuándo usar cada una.

**Orden de mejora:** guía inicial → Hoy → Entrenar → Progreso → Perfil → Explorar (esta última después de decidir la PR #104).

| Tarea | Skill (Claude) | Para qué |
|---|---|---|
| Diseñar cada pantalla | `impeccable` (`craft`, `polish`, `audit`) | Rehacer con la dirección visual, pulir y auditar |
| Interacción y movimiento | `emil-design-eng` (`animate`, `review-animations`, `improve-animations`, `find-animation-opportunities`, `interrupt-ui`, `gestures`, `mobile-native`, `make-interfaces-feel-better`) | Transiciones útiles, interrumpibles y que respeten `prefers-reduced-motion` |
| Probar una idea antes de construirla | `emil-design-eng:prototype` | Prototipo aislado, como el de Explorar |
| Cada área de la interfaz | `antislop-layout`, `antislop-layoutmobile`, `antislop-motion`, `antislop-nav`, `antislop-forms`, `antislop-dashboard`, `antislop-imagery` | Evitar patrones genéricos |
| Gráficas de Progreso | `dataviz` | Gráficas accesibles con SVG o CSS, sin librería nueva |
| Accesibilidad | `ui-design:accessibility-audit`, `accessibility-compliance:wcag-audit-patterns` y `screen-reader-testing` | Contraste, teclado, lectores de pantalla |
| Web moderna | `modern-web-guidance`, `fix-layout-shift`, `asset-optimization` | CSS actual, saltos de diseño y peso de las imágenes WebP |
| Imágenes de referencia | `imagegen-skills` (`imagegen-frontend-web`, `imagegen-frontend-mobile`) y `meigen-ai-design` | Solo referencias y activos; los términos de uso de lo generado se revisan antes de publicar |
| Comprobar en navegador | `playwright-cli`, `webapp-testing`, `chrome-devtools-mcp` | Capturas a 390 y 1440 px, claro y oscuro, Lighthouse |

**Para Codex** (`~/.codex/skills` y `~/.agents/skills`): `ui-design__design-review` y `ui-design__accessibility-audit` al revisar UI; `frontend-mobile-security__xss-scan` (los nombres de sitios de OpenStreetMap los escribe cualquiera); `security-scanning__security-sast` y `security-hardening` antes de la beta; `tdd`, `diagnosing-bugs` y `playwright` para fallos de pruebas; `performance-testing-review__ai-review` para rendimiento.

**No se usan:** `ship-mate`, `conductor` y `agent-teams` (imponen su propio flujo y chocan con el modo guiado y con `STATUS.md`); `gsap-scrolltrigger` y las skills de scroll cinematográfico (descartadas en D15; GSAP solo se carga diferido en la portada). **Excepción acordada con Manuel (2026-12-18):** `threejs` y `cinematic-scroll-storytelling` se usan solo para la intro de entrada al templo, que se carga en un chunk aparte, se muestra una vez por dispositivo a quien no tiene sesión y respeta `prefers-reduced-motion`. No se extienden al resto de la aplicación. Siguen desactivados en este proyecto los plugins listados arriba.

## Modo de trabajo

El modo por defecto es **guiado** (ver «Modo de trabajo: guiado por defecto» en [AGENTS.md](../AGENTS.md)): Manuel escribe el código y la IA explica paso a paso, un archivo cada vez y con un punto de parada. La IA solo edita archivos en las tareas que Manuel autoriza expresamente en automático, y esa autorización se limita a la tarea pedida. Las skills y plugins no cambian este modo.

## Ciclo Claude → Codex

1. **Se escribe el cambio** en su rama: lo escribe Manuel guiado por Claude (modo guiado) o lo escribe Claude (tarea autorizada en automático).
2. **Se comprueba**: build, tests y lo que aplique ([git-workflow.md](git-workflow.md#checklist-de-pr)).
3. **Codex revisa** con un encargo compacto (ver plantilla). Siempre en solo lectura.
4. **Claude analiza** cada hallazgo: lo reproduce o lo contrasta con el código y descarta los falsos explicando el motivo.
   - **Modo guiado:** Claude explica a Manuel cada corrección válida (archivo, lugar exacto, causa y cambio) para que la aplique él.
   - **Tarea en automático:** Claude aplica las correcciones y después explica qué cambió.
5. **Se vuelve a comprobar.** Si la corrección fue grande, segunda revisión de Codex solo sobre ese diff.

Una revisión por tarea o bloque coherente, no por cada edición. Revisión obligatoria antes de cerrar una fase y en cambios de autenticación, permisos, datos o despliegue. No se cierra una tarea con hallazgos válidos sin resolver ni registrar.

Usos de Codex: revisar cambios y decisiones técnicas, depurar errores, investigar fallos de integración, detectar regresiones, revisar backend/API/autenticación/permisos y ayudar con pruebas, rendimiento y accesibilidad.

### Plantilla de encargo

```text
Objetivo: <qué hace el cambio y por qué>
Rama / diff: <rama>, commits <sha..sha> o `git diff main...HEAD`
Archivos relevantes: <lista corta>
Comprobaciones hechas: <comando → resultado real>
Revisa: <correctness, seguridad/permisos, regresiones, accesibilidad…>
Fuera de alcance: <lo que no hay que revisar>
Formato: hallazgos con archivo:línea, gravedad y escenario que falla. Solo lectura.
```

### Edición en paralelo

Nunca dos herramientas editando los mismos archivos del mismo checkout. Si se delega implementación, cada agente trabaja en su rama o en un worktree (`git worktree add ../df-<tarea> -b <rama>`) con archivos asignados.

## Ahorro de tokens (`token-efficient-workflow`)

Aplicación en este repositorio:

- Empezar por `AGENTS.md`, `docs/STATUS.md` y `git status`/`git diff`; leer solo los archivos de la tarea y sus llamadores.
- No volcar en el contexto `package-lock.json`, `data.sql` completo, `logs/`, `dist/`, `node_modules/` ni salidas largas de build: filtrar con `tail`/`grep` y conservar el texto exacto de los errores.
- A Codex, el diff y la plantilla, no la conversación entera. Codex ya tiene `token-efficient-workflow` en `~/.codex/AGENTS.md` (línea 117) y sus skills en `~/.agents/skills` (`antislop`, `tdd`, `diagnosing-bugs`, `playwright`); en cada encargo se le pide además no volcar archivos enteros y marcar lo que no pudo verificar.
- Reutilizar lo ya comprobado (está en STATUS) salvo que hayan cambiado archivos o dependencias.
- El ahorro nunca justifica saltarse comprobaciones ni recortar las explicaciones que Manuel necesita.

## Si una herramienta no está disponible

Prepara un traspaso breve (plantilla de arriba más el estado de STATUS), anota la limitación en `docs/STATUS.md` y **no marques la revisión como hecha**.
