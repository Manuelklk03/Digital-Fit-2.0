# Registro de recursos externos

Distingue qué es solo referencia visual de qué está en el código. Los recursos incorporados se anotan aquí al incorporarlos, con la licencia comprobada y dónde se usan. «Sin verificar» significa que la licencia o los términos de uso no se han comprobado todavía y hay que hacerlo antes de publicar.

## Referencias visuales

| Fecha | Referencia | URL | Principio tomado | Dónde se aplicó | Estado |
| --- | --- | --- | --- | --- | --- |
| 2026-12-18 | Poly Haven (catálogo) | https://polyhaven.com/ | Materiales y cielo realistas para una escena 3D | Prototipo de la intro (`docs/prototipos/intro-scroll/`) | Referencia; sin subir a la aplicación |

## Recursos incorporados

Estado (2026-12-20): la intro ya está portada a la aplicación Angular (`Frontend/digital-fit-frontend/src/app/entrada/` y `public/assets/entrada/`). La columna «Ubicación» indica dónde está cada recurso; el prototipo (`docs/prototipos/intro-scroll/`) sigue sin seguimiento en Git.

| Fecha | Nombre | URL original | Qué se usó | Motivo | Licencia comprobada | Adaptaciones | Dependencias | Ubicación |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-18 | Three.js 0.170.0 | https://threejs.org/ | Motor 3D de la intro (`three.module.min.js`) | Recorrido real por un templo con scroll | MIT (texto de la licencia copiado del paquete `three`) | Ninguna | `three` y `@types/three` 0.170.0 (npm), solo en el chunk diferido `crear-escena` (excepción acordada con Manuel, 2026-12-19) | `node_modules/three` (app) y `docs/prototipos/intro-scroll/vendor/` (prototipo) |
| 2026-12-18 | Poly Haven: marble_01, aerial_grass_rock, pine_bark, clay_roof_tiles_02 | https://polyhaven.com/ | Texturas PBR (color, normal, rugosidad) de mármol, suelo, corteza y tejas | Materiales realistas sin modelar | CC0 según la web de Poly Haven; **no se ha vuelto a comprobar en esta sesión** | Mármol desaturado y aclarado; suelo teñido; reducidas a 1024 px | Ninguna | `Frontend/digital-fit-frontend/public/assets/entrada/pbr/` (12 JPG) |
| 2026-12-18 | Poly Haven: aarfontein_sunrise (HDRI 2k) | https://polyhaven.com/ | Cielo, luz ambiente y dirección del sol | Iluminación creíble de amanecer | CC0 según la web de Poly Haven; **no se ha vuelto a comprobar en esta sesión** | Versión de 1k en lugar de 2k; lectura RGBE propia y conversión a media precisión; filas bajo el horizonte sustituidas por su color medio (1,55 MB a 0,74 MB) | Ninguna | `Frontend/digital-fit-frontend/public/assets/entrada/hdri/aarfontein_sunrise_1k.hdr` |
| 2026-12-18 | Cinzel y Cormorant Garamond | https://fonts.google.com/ | Tipografías de títulos y máximas de la intro | Carácter clásico | OFL 1.1. En la app solo se usa Cinzel y se guarda su licencia (`OFL-Cinzel.txt`). Cormorant Garamond queda en el prototipo y su licencia **no se ha guardado** | Ninguna | Ninguna | `Frontend/digital-fit-frontend/public/assets/entrada/fonts/Cinzel.ttf` (solo se descarga con la entrada) |
| 2026-12-18 | Estatuas, bajorrelieve, columna, brasero, lámina de oro y tablilla | Generadas con Codex (OpenAI) | Imágenes de la intro y láminas por pantalla | Sin banco de imágenes adecuado | **Sin verificar**: términos de uso comercial de las imágenes generadas | Recorte del fondo magenta, conversión a WebP | Ninguna | `docs/prototipos/intro-scroll/assets/` (prototipo), `Frontend/digital-fit-frontend/public/assets/griego/img/lamina-*.webp` (láminas por pantalla, desde 2026-12-18) y `public/assets/entrada/estatuas/` y `tablilla-negra.webp` (entrada y placa del login) |
| 2026-12-23 | Equipamientos municipales (instalaciones deportivas) | https://opendata.vlci.valencia.es/ (conjunto `equipamients-municipals-equipamientos-municipales`) | Nombre, coordenadas, teléfono y portal de 69 instalaciones | OpenStreetMap no las tiene todas | CC BY 4.0 según la API del portal (comprobado el 2026-12-23); se cita en la descripción de cada lugar | Filtrados clubes y lugares no deportivos o ya presentes; nombres en mayúsculas pasados a título; calle tomada de OpenStreetMap (ODbL) | Ninguna | `Backend/digital-fit/src/main/resources/db/migration/V10__instalaciones_deportivas_valencia.sql` |

| 2026-12-29 | open-exercises-3d 1.1.0 (yupipi93) | https://github.com/yupipi93/open-exercises-3d | Catálogo de ejercicios: nombres, pasos, músculos, material e imágenes | Biblioteca de ejercicios | Datos e imágenes CC BY-SA 4.0 (archivo LICENSE leído); textos de wger, Everkinetic y otros, con la licencia de cada ficha; cuerpo 3D de Z-Anatomy (CC BY-SA 4.0) y BodyParts3D (CC BY 4.0) según su SOURCES.md | Índice reducido en el repositorio (con la misma licencia); el resto se pide a jsDelivr | Ninguna | `public/assets/ejercicios/indice.json`; atribución visible en la biblioteca |

Las fuentes consultadas fueron abiertas por su API o descargadas directamente, no solo conocidas por resultados de búsqueda. Las licencias marcadas como «según la web» se tomaron de la propia ficha del recurso en el momento de descargarlo.
- **Inter** (fuente, https://fonts.google.com/specimen/Inter): licencia SIL Open Font License 1.1. Ficheros `latin` y `latin-ext` en `public/assets/fuentes/`, sin cambios; se usan en toda la interfaz.
