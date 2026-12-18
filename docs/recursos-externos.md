# Registro de recursos externos

Distingue qué es solo referencia visual de qué está en el código. Los recursos incorporados se anotan aquí al incorporarlos, con la licencia comprobada y dónde se usan. «Sin verificar» significa que la licencia o los términos de uso no se han comprobado todavía y hay que hacerlo antes de publicar.

## Referencias visuales

| Fecha | Referencia | URL | Principio tomado | Dónde se aplicó | Estado |
| --- | --- | --- | --- | --- | --- |
| 2026-12-18 | Poly Haven (catálogo) | https://polyhaven.com/ | Materiales y cielo realistas para una escena 3D | Prototipo de la intro (`docs/prototipos/intro-scroll/`) | Referencia; sin subir a la aplicación |

## Recursos incorporados

Estado: todo lo de esta tabla está solo en el prototipo `docs/prototipos/intro-scroll/` (sin seguimiento en Git) y todavía **no** está en la aplicación Angular. Se pasa a la sección de la app cuando se porte la intro.

| Fecha | Nombre | URL original | Qué se usó | Motivo | Licencia comprobada | Adaptaciones | Dependencias | Ubicación |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-18 | Three.js 0.170.0 | https://threejs.org/ | Motor 3D de la intro (`three.module.min.js`) | Recorrido real por un templo con scroll | MIT (texto de la licencia copiado del paquete `three`) | Ninguna | `three` (npm) cuando se porte a Angular, solo en el chunk de la intro | `docs/prototipos/intro-scroll/vendor/` |
| 2026-12-18 | Poly Haven: marble_01, aerial_grass_rock, pine_bark, clay_roof_tiles_02 | https://polyhaven.com/ | Texturas PBR (color, normal, rugosidad) de mármol, suelo, corteza y tejas | Materiales realistas sin modelar | CC0 según la web de Poly Haven; **no se ha vuelto a comprobar en esta sesión** | Mármol desaturado y aclarado; suelo teñido | Ninguna | `docs/prototipos/intro-scroll/assets/pbr/` |
| 2026-12-18 | Poly Haven: aarfontein_sunrise (HDRI 2k) | https://polyhaven.com/ | Cielo, luz ambiente y dirección del sol | Iluminación creíble de amanecer | CC0 según la web de Poly Haven; **no se ha vuelto a comprobar en esta sesión** | Lectura RGBE propia y conversión a media precisión | Ninguna | `docs/prototipos/intro-scroll/assets/hdri/` (6,2 MB) |
| 2026-12-18 | Cinzel y Cormorant Garamond | https://fonts.google.com/ | Tipografías de títulos y máximas de la intro | Carácter clásico | OFL; el texto de la licencia de Cormorant **no se ha guardado** | Ninguna | Ninguna | `docs/prototipos/intro-scroll/fonts/` |
| 2026-12-18 | Estatuas, bajorrelieve, columna, brasero, lámina de oro y tablilla | Generadas con Codex (OpenAI) | Imágenes de la intro y láminas por pantalla | Sin banco de imágenes adecuado | **Sin verificar**: términos de uso comercial de las imágenes generadas | Recorte del fondo magenta, conversión a WebP | Ninguna | `docs/prototipos/intro-scroll/assets/` (intro, solo prototipo) y `Frontend/digital-fit-frontend/public/assets/griego/img/lamina-*.webp` (ya en la app, desde 2026-12-18) |

Las fuentes consultadas fueron abiertas por su API o descargadas directamente, no solo conocidas por resultados de búsqueda. Las licencias marcadas como «según la web» se tomaron de la propia ficha del recurso en el momento de descargarlo.