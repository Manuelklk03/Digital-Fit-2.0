# Changelog

Cambios relevantes completados. Las tareas futuras están en el [roadmap](docs/roadmap.md).

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado semántico.

## Sin publicar

### Despliegue del frontend

- Netlify ya no compila en cada push ni PR; la web se publica a mano.

### Silenciar chats y términos obligatorios

- El chat general solo avisa si se activa y cada chat privado se puede silenciar (`V26`).
- El servidor rechaza las peticiones de quien no ha aceptado los términos; puede aceptarlos, salir o borrar su cuenta.

### Avisos, foto y términos

- Contador de mensajes privados sin leer en el menú, el chat y Amigos (`V25`).
- El administrador puede quitar la foto de perfil de un usuario.
- A las cuentas anteriores a los términos se les pide aceptarlos al entrar.

### Ilustración en cada apartado

- Las cabeceras de página llevan una hornacina con su ilustración; privacidad y términos usan la misma tipografía y greca.

### Amigos y chat privado

- Solicitudes de amistad desde el chat o por nombre de usuario, y chat privado entre amigos.
- El administrador ve y borra los mensajes denunciados.

### Términos de uso y moderación de cuentas

- Página `/terminos` y casilla obligatoria al crear la cuenta.
- El administrador puede bloquear, desbloquear y eliminar cuentas de usuario.

### Chat general

- Chat para usuarios con sesión: borrar lo tuyo, denunciar y límite de envío. El administrador puede borrar cualquier mensaje. Caducan a los 30 días.

### Fotos en la comunidad

- La foto de perfil se ve junto a las rutinas que publicas (antes solo la veías tú). El aviso de privacidad lo explica.

### Constructor de entrenos

- Elige ejercicios viendo su imagen y filtrando por músculo, con series, repeticiones y descanso.
- El detalle muestra imágenes grandes, músculos trabajados, tiempo estimado y los pasos.

### Imágenes de los ejercicios

- Sin recuadro blanco, más nítidas y con las posturas inicial y final en alta resolución.

### Móvil y pantallas pequeñas

- Botones y campos de al menos 44 px con el dedo; títulos y botones ya no se cortan a 320 px.
- Explorar vuelve a verse en un móvil en horizontal.

### Ejercicios propios

- Apunta ejercicios que no estén en la biblioteca: nombre, músculo, material y pasos.
- Son privados y se pueden añadir a tus rutinas.

### Biblioteca de ejercicios (2026-12-29)

- Las rutinas base muestran sus ejercicios con series y repeticiones, y en las tuyas puedes añadirlos, quitarlos, reordenarlos y cambiar las cifras.
- 546 ejercicios con animación, pasos y músculos trabajados, con buscador y filtros, desde Entrenar. Datos e imágenes de [open-exercises-3d](https://github.com/yupipi93/open-exercises-3d) (CC BY-SA 4.0).

### Entrada sin tarjeta gráfica (2026-12-28)

- En equipos sin aceleración gráfica sale una entrada corta con la imagen del templo en lugar de la escena 3D, que iba a tirones.

### Dominio propio (2026-12-27)

- La web pasa a <https://digitalfit.manuelcasinos.es>; la dirección de Netlify redirige a ella.

### Cómo llegar, ficha del sitio y entrada en móvil (2026-12-25)

- «Mis sitios» tiene botón «Cómo llegar», y en la ficha del mapa sale arriba. La ficha ya no muestra los datos que no se conocen.
- La entrada 3D en móvil se ve más nítida (sin sombras) y el sonido pesa menos para que no se entrecorte.
- El filtro activo de «Mis sitios» vuelve a leerse en el tema claro.

### Google Search Console (2026-12-25)

- Etiqueta de verificación de Google en la página principal.

### Foto de perfil (2026-12-25)

- En el perfil se puede subir una foto propia, que sustituye a la estatua, y quitarla. Se reduce en el navegador y solo la ve su dueño.

### Alta, guía y contraseñas (2026-12-25)

- Al crear la cuenta se entra directamente (el captcha del acceso lo impedía) y la guía sale en inicio, también si se recarga la página.
- Botón para ver la contraseña en el registro, la recuperación y el perfil.
- Los nombres largos ya no se salen de su marco.

### Captcha en el acceso (2026-12-25)

- El inicio de sesión pide la verificación de Cloudflare Turnstile cuando está configurada; el servidor la comprueba antes de mirar la contraseña.

### Móvil, seguridad y dependencias (2026-12-24)

- La entrada 3D pesa menos en móviles y equipos modestos: sin sombras de luces puntuales, con menos vegetación y sin pájaros ni mariposas pegados a la cámara; dentro del templo ya no se dibuja el exterior.
- La barra de idioma del acceso ya no se sale en pantallas estrechas.
- El catálogo de administración valida los datos y cada usuario tiene un tope de 60 cambios por minuto.
- Spring Boot 4.1.4 (corrige vulnerabilidades de Tomcat, Spring Security y Spring Boot), herramientas de desarrollo actualizadas y acciones de CI fijadas a un commit.

- Seguridad: las valoraciones de contenido privado solo las ve su dueño, el orden de las listas no admite datos ajenos, la IP del límite de acceso no se puede elegir, correo único sin mayúsculas y compose de producción sin base publicada.
- Explorar exige sesión y limita las búsquedas por usuario; correos con el código en cuatro idiomas.
- Códigos por correo al registrarse y para recuperar la contraseña (apagados hasta configurar Brevo).
- La puerta del templo pierde el óvalo de luz del centro; conserva el arco.
- Cabeceras de seguridad: CSP, permisos y aislamiento de origen; nginx no anuncia su versión.
- Captcha visible de Cloudflare Turnstile en el registro; se activa con `TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET`.
- La entrada 3D sale en cada visita nueva.
- Privacidad completa (responsable, base, plazos y derechos) y tipografía servida por la propia web, sin Google Fonts.
- Netlify solo compila producción.
- El aviso de cookies espera a que termine la entrada 3D.
- Sin cuenta se entra por el acceso (con su entrada al templo): Inicio exige sesión y se retira la guía de visitante.
- El mapa usa un segundo servidor de Overpass si el principal no responde.
- Seguridad antes de publicar: orden de listas restringido, límite de acceso por cuenta e IP, sin sesiones anónimas, borrado de cuenta con avisos guardados por otros, nombres de usuario sin suplantaciones (`V15`) y retirada del autocompletado sin uso.
- Imagen y datos para compartir la web en redes (Open Graph).

- El registro lleva una comprobación anti-robots propia.
- El administrador puede borrar publicaciones y valoraciones de la comunidad.

- Página de privacidad y cookies, y aviso de cookies necesarias.

- Perfil: nombre visible, estatua como avatar, cambio de contraseña y borrado de cuenta.

- El historial deja elegir un sitio de «Mis sitios» o buscar en el catálogo por nombre.

- Se retiran las cuentas de prueba `admin1` y `usuario1`.
- La cámara del acceso vuelve a seguir el ratón.

- «Cómo llegar» dibuja la ruta dentro del mapa (a pie, en bici o en coche) y la ficha muestra cada dato con su etiqueta.

- Seguridad: límites de consultas externas, registro e intentos; cabeceras en Netlify.

- Ficha del sitio en el mapa con «Cómo llegar» y enlace a OpenStreetMap; «Mis sitios» en el menú.

- Desplazamiento suave de la página y esqueletos de carga en Mi espacio, Progreso y Perfil.
- Los errores de OpenStreetMap quedan registrados con su tipo en el servidor.

### Añadido

- Guía de ocho pasos al crear la cuenta, con instrucciones y ejemplos de cada pantalla.
- Al registrarte entras directamente; al iniciar sesión vas a «Mi espacio».
- Textos más claros e inicio con accesos directos.
- Explorar incluye 69 instalaciones deportivas de València (datos abiertos del Ajuntament, CC BY 4.0).
- Los sitios sin nombre del mapa se llaman por lo que son y la calle o el parque donde están.
- Cursores para el desplazamiento con la rueda pulsada y para el clic derecho.
- Explorar encuentra sitios en todos los filtros y busca al entrar, sin pulsar nada.
- Cursores propios para cada acción en ordenador y favicon con la columna de la marca.
- La entrada al templo descarga unos 800 kB menos.
- Portada nueva con la fachada del templo y tres apartados de lo que hace la aplicación; se retira la dependencia GSAP.
- Registro con el mismo diseño que el acceso; la portada deja de mostrar un asistente y lugares de ejemplo que no existían.
- Valoraciones: puntuación con hojas de laurel, reseñas como inscripciones y formulario en panel lateral.
- Entrenamientos: tarjetas como tablillas, fichas de nivel, detalle con las acciones a mano e historial por meses.
- Explorar: el mapa ocupa toda la pantalla en escritorio, con la búsqueda y la lista flotando encima, y los marcadores usan iconos propios.
- Retiradas las pantallas antiguas de centros y lugares; sus direcciones llevan a Explorar o Mis sitios.

- Perfil con estatua a elegir y tus totales.

- Entrenar tiene tres hornacinas y permite repetir tus últimas sesiones; cursor de lanza de bronce en ordenador.

- Estadísticas muestra en qué días entrenas y qué rutinas repites.

- Colores nuevos «mármol y bronce» en los temas claro y oscuro, y portadas que ya no deslumbran en oscuro.

- Entrada 3D al templo en el acceso (`/login`): un recorrido de unos 8 segundos por un templo dórico (Three.js, escena procedural con cielo, montañas, lago, bosque y estatuas, y un sonido sintetizado que la acompaña siempre) que termina en la puerta y deja el formulario sobre el interior iluminado. Solo la ve quien no tiene sesión (`publicGuard`) y una vez por dispositivo; se puede saltar con «Ir al acceso» o con Escape, no se muestra con movimiento reducido ni sin WebGL y se repite desde «Volver a ver la entrada». Three y la escena van en un chunk diferido (579 kB, 126 kB comprimido) que solo se descarga al reproducirla, y `/login` sigue prerenderizado. El login estático usa el último fotograma como fondo (WebP horizontal y vertical) y el formulario pasa a una placa de mármol negro con filete de oro y título dorado. Textos en los cuatro idiomas.
- El backend puede crear un administrador al arrancar a partir de `ADMIN_INICIAL_USERNAME`, `ADMIN_INICIAL_EMAIL` y `ADMIN_INICIAL_PASSWORD` (contraseña de 12 caracteres como mínimo). No modifica cuentas existentes y falla al arrancar si la configuración es incompleta o insegura. Es el paso previo para retirar la cuenta demo `admin1` (ver `docs/STATUS.md`).
- Explorar pulido: «Ver mis sitios» pasa a la cabecera del listado, junto al contador, en lugar de quedar suelto; la zona de avisos de guardado ya no deja un hueco vacío de unos 60 px sobre las tarjetas; las tarjetas sustituyen los emojis de dirección, equipamiento y horario por iconos SVG con el color del texto; y el campo de búsqueda por dirección deja de ocupar todo el ancho en escritorio (máximo 36 rem). Sin cambios de lógica.

- Perfil pulido: «Tu cuenta» pasa de dos tarjetas sueltas junto al busto (con el correo bajando de línea de forma distinta al usuario) a una sola ficha con el busto de avatar y usuario y correo apilados con su etiqueta, sin romper correos largos. Solo CSS.

- Progreso pulido: el estado vacío del gráfico ya no separa el busto del texto en escritorio (mismo margen automático de `.df-nicho` que en Entrenar), las barras de duración crecen desde cero al aparecer (se desactiva con movimiento reducido) y las tarjetas de «Más detalle» llevan flecha, quedan más bajas y alineadas arriba. Solo HTML y CSS.

- Entrenar pulido: el estado vacío de «Tu último entreno» ya no queda descolocado en escritorio (el busto salía centrado y el texto a la derecha por un margen automático de `.df-nicho`), la imagen del atleta se ancla arriba para que no se recorte la cabeza, las tres vías de rutinas llevan flecha y son filas compactas en móvil, y el último entreno muestra el título arriba y la fecha y duración debajo con flecha. Solo HTML y CSS.

- «Hoy» (Dashboard) pulido: el enlace «Ver todas mis estadísticas» pasa a la cabecera de «Tu actividad» en lugar de quedar suelto bajo las cifras, las filas de últimos entrenos y sitios llevan flecha y reaccionan al pasar el ratón para que se vea que se pulsan, y en móvil los tres accesos finales son filas compactas (icono, texto y flecha) en lugar de tarjetas altas. Solo HTML y CSS; sin cambios de lógica ni de textos.

- La guía inicial del Dashboard pasa a un componente propio (`app-guia-inicial`) y se pule: marca el paso «Siguiente» con su borde y `aria-current`, muestra «Comprobando…» mientras llegan los datos en lugar de dar un paso por pendiente, y «No se pudo comprobar» con un «Reintentar» por paso que solo repite la consulta de ese paso y devuelve el foco al enlace. La guía se pliega con una transición interrumpible (`inert` al plegarla) y el aviso de «recién hecho» solo aparece al completar un paso de verdad, no al cargar. Textos nuevos en los cuatro idiomas. Los estilos salen de `dashboard.css`, que deja de superar el aviso de presupuesto.

- Explorar permite buscar una dirección: el campo «Buscar una dirección» llama a `/api/explorar/geocodificar` (mínimo 3 caracteres), muestra las coincidencias con coordenadas válidas y, al elegir una, mueve el mapa a ese punto y trae los sitios y avisos de la zona. Mensajes para texto corto, sin resultados y error del proveedor, en los cuatro idiomas.
- Explorar con selector **Lista | Mapa** en móvil (Lista por defecto): ya no se reparte la pantalla al 50 % entre lista y mapa. En escritorio se siguen viendo las dos a la vez y el selector se oculta. Al tocar un pin, una **ficha** sube desde abajo con el nombre, la actividad, la distancia, la dirección, el precio (o «Precio no indicado») y «Guardar»; se cierra con la × o con Escape, y en móvil el popup de Leaflet no repite esa información. «Ver en mapa» de una tarjeta cambia a la vista Mapa y centra el sitio. Al salir de Explorar y volver se recuerdan la vista activa y el desplazamiento de la lista. Textos en los cuatro idiomas (también «Buscar en esta zona», que estaba fijo en español).
- Perfil rehecho: portada con las columnas del templo; la cuenta con la estatua como avatar; una sección nueva «Apariencia» con el selector de tema («Como el dispositivo», «Claro» u «Oscuro»), que usa el mismo `TemaService` que la cabecera; el idioma y la guía de inicio de siempre. Las opciones elegidas (tema e idioma) llevan una marca ✓, para que no se distingan solo por el color. En móvil, un valor que no cabe junto a su etiqueta (un correo largo) baja a la línea siguiente en vez de partirse. Textos en los cuatro idiomas. La imagen de la estatua pasa a tener fondo transparente y la hornacina (`.df-nicho`) usa el color de superficie del tema, así que el busto se ve sobre papel cálido de día y sobre carbón de noche; el cambio alcanza a todos los estados vacíos y de error que la usan.
- Progreso rehecho: portada con la estela de mármol y las acciones «Registrar un entreno» y «Ver historial»; cifras reales de `/api/estadisticas`, ahora también con la media por entreno y el entreno más repetido (se omiten si el backend no los da); y un gráfico de barras horizontales con la duración de tus últimas ocho sesiones, sacado del propio historial. El dato va siempre en texto y la barra es decorativa (`aria-hidden`); cada fila enlaza al detalle de la sesión. Carga con esqueleto, error con reintento independiente para las cifras y el gráfico, y vacío con estatua. En móvil las cifras pasan a filas compactas (también en Perfil, que comparte `.vista-datos`). Textos en los cuatro idiomas.
- Entrenar rehecho: portada con el atleta de mármol y la acción «Registrar un entreno», que abre directamente el formulario del Historial (`/historial-entrenamientos?nuevo=1`, con el foco en su título); las tres vías de rutinas (base, propias y comunidad) con icono y misma altura; y un bloque con tu último entreno real (nombre, fecha y duración) con carga, error con reintento y estado vacío. La portada compartida (`.vista-portada`) queda en `vistas.css` para Progreso y Perfil; en móvil la imagen pasa a una banda sobre el panel. Textos en los cuatro idiomas.
- Dashboard «Hoy» rehecho: portada con imagen del estadio, saludo por la hora y una acción principal que cambia con lo que ya has hecho («Registrar tu primer entreno», «Buscar un sitio donde entrenar» o «Registrar un entreno»); tres cifras reales (entrenos, minutos y sitios guardados); dos bloques plegables con tus últimos tres entrenos y tus últimos sitios guardados, cada uno con su carga, error con reintento y estado vacío; y tres accesos con icono a Entrenar, Explorar y Progreso. Sustituye a la sección «Sigue desde aquí». Textos en los cuatro idiomas.
- Tema claro y oscuro con selector en la cabecera («Como el dispositivo», «Claro» u «Oscuro»). Cada color se define una vez con `light-dark()` y `color-scheme`; `data-tema` en `<html>` fuerza el tema y un script de `index.html` lo aplica antes del primer pintado. La preferencia se guarda en el navegador (`digitalfit_tema`). Las clases de color fijas de la portada pasan a los tokens del tema.
- Nueva marca «Digital-FIT» con columna dórica y serif de capitales (`app-marca`) en la cabecera y el pie, en lugar del PNG blanco, que no se veía en el tema claro.
- Guía inicial del Dashboard en tres pasos que se tachan solos con datos reales: guardar un sitio (`/api/mis-sitios`), registrar un entreno (`/api/estadisticas`) y abrir Progreso (preferencia local por cuenta). Incluye barra de avance, estado en texto («Hecho» o «Pendiente»), aviso al completarla y textos en los cuatro idiomas. El título del Dashboard pasa a serif con greca.
- Base visual «estoico griego»: tokens `--df-*` en carbón (`#171715`) y cobre (`#E08A5B`), tipografía de títulos en serif de capitales (`--df-font-display`, del sistema), greca de cobre en el encabezado de página y el pie, y una estatua en hornacina en los estados vacío y de error de los listados. Los assets (6 WebP generados y 6 SVG) están en `public/assets/griego/`. Insignias, alertas, botones, tarjetas, campos, login y registro usan los tokens con `color-mix` en lugar de azules fijos. El tema claro y el resto de pantallas llegan en PR siguientes.
- CI «Tamaño de la PR» (`.github/workflows/tamano-pr.yml` y `.github/scripts/tamano-pr.sh`): rechaza las PR que cambian más de 1500 líneas sin contar tests (`src/test/`, `*.spec.ts`, `e2e/` y `package-lock.json`). El script tiene su propia prueba (`tamano-pr.test.sh`) y se puede ejecutar en local.
- Migración Flyway `V8__avisos_sitios_sin_verificar.sql`, entidad `AvisoSitio` (`SIN_VERIFICAR`, `EN_REVISION`, `RESUELTO`, `RECHAZADO`, `DUPLICADO`), `ReporteAbusoAviso`, API pública/usuario `/api/avisos-sitios` (lectura sin identidad del autor, alta con campos mínimos, retirada por autor y reporte de abuso) y moderación exclusiva `ADMIN` bajo `/api/admin/avisos-sitios` (aprobar contra OSM enlazando guardados sin sobrescribir conflictos, rechazar marcando referencias obsoletas y fusionar duplicados).
- Control de frecuencia por usuario (`RateLimiterAccionUsuarioService`) en `POST /api/avisos-sitios`, `POST /api/avisos-sitios/{id}/reportar`, `POST /api/mis-sitios` y `POST /api/mis-sitios/{id}/refrescar` (HTTP `429` con `Retry-After`), además del máximo de avisos abiertos y detección de duplicados cercanos (`<= 100 m`).
- Guardado de avisos sin verificar en `/api/mis-sitios` mediante `avisoId` (sin inventar `osmId`) y endpoint `POST /api/mis-sitios/{id}/refrescar` con gestión de referencia obsoleta conservando la última instantánea conocida.
- Migración Flyway `V7__mis_sitios_osm.sql`, entidad `MiSitioOsm` (`EstadoMiSitio`: `FAVORITO`, `HABITUAL`, `PENDIENTE`) y API REST `/api/mis-sitios` (`GET` paginado con `sort` restringido, detalle `GET /{id}`, `POST` con verificación e instantánea puntual en Overpass desde el servidor y control de duplicados `409`, `PUT /{id}` y `DELETE /{id}` con aislamiento por usuario `403`).
- Tipo de objeto OSM en la respuesta de Explorar (`osmTipo`), lista de actividades detectadas (`actividades`), dato de acceso (`acceso`) y referencia validada por tipo e ID (`ReferenciaOsm`) para distinguir objetos con números iguales.
- Filtros por actividad aprobados en 8.M1 (`PING_PONG`, `PADEL`, `TENIS`, `SKATE` y `ESCALADA`) en `/api/explorar/lugares` (parámetro `actividad` con alias `categoria`), excluyendo comercios `shop=*` sin instalación y sin filtro de juegos de mesa.
- Validación de parámetros requeridos, rangos geográficos y tipos de parámetro HTTP con respuestas uniformes `400 ProblemDetail` (`urn:problem-type:parametro-requerido` y `argumento-invalido`).
- Página para URLs inexistentes con mensaje y enlace de vuelta al inicio; se marca como no indexable.
- Guía inicial opcional en el Dashboard, con accesos a Explorar, catálogo de rutinas y Progreso; se puede omitir y recuperar desde Dashboard o Perfil. La preferencia se guarda por cuenta en el navegador.
- Vistas privadas `/entrenar`, `/progreso` y `/perfil`: acceso a rutinas existentes, resumen real de actividad, datos de cuenta e idioma de la interfaz en cuatro idiomas.
- Dashboard privado con accesos a funciones existentes y resumen de actividad real, con estados de carga, error y vacío, diseño adaptable y traducciones en los cuatro idiomas de la aplicación.

### Cambiado

- La guía plegable de «Hoy» se sustituye por un recorrido guiado que sale una sola vez, tanto sin sesión (portada) como con cuenta, y se puede repetir desde Perfil.
- Progreso muestra la duración como columnas con selector de 7, 30 y 90 días y línea de media; cada listado vacío tiene su propio dibujo. Corregido: Hoy y Progreso solo tenían en cuenta las 12 últimas sesiones.
- «Hoy» rediseñada: portada del estadio a todo el ancho, quincena interactiva (14 columnas dóricas con tus entrenos; al tocar un día se ven sus sesiones), guía en franja compacta y sin los tres accesos que repetían el menú.
- La migración `V9` neutraliza la cuenta demo `admin1`: deja su contraseña inutilizable sin borrar la cuenta ni su contenido. **No debe aplicarse en un entorno real hasta que exista otro administrador** (variables `ADMIN_INICIAL_*`).
- El contador de resultados de Explorar usa la serif de capitales, como los titulillos del resto de pantallas. Solo estilo.
- Hoy, Entrenar, Progreso y Perfil adoptan el lenguaje del acceso: títulos de sección en la serif de capitales con un filete de cobre, cifras de Hoy y Progreso como «tablillas» (filete arriba, rótulo en capitales pequeñas y número en serif), elevación de 2 px en los tres accesos de Hoy y aparición escalonada de los bloques al cargar (una vez, y sin animación con movimiento reducido). Solo estilos: no cambian textos ni lógica.
- La transición de la entrada al login ya no parpadea: el destello al cruzar la puerta es un resplandor suave (máximo 0,3 de opacidad) y la escena **se queda como fondo del login** en su último fotograma, sin imagen estática que la sustituya ni recarga. La placa emerge con un fundido. El ambiente sonoro sigue en el login, con un botón para silenciarlo (WCAG 1.4.2); en las visitas siguientes, sin entrada, el login es silencioso con la imagen estática.
- El acceso (`/login`) se rehace como la placa de mármol negro del prototipo de la entrada: a la izquierda, con la puerta iluminada visible a la derecha, sin la cabecera ni el pie de la app (solo la marca y el selector de idioma). Añade botón para mostrar u ocultar la contraseña y aviso de Bloq Mayús (textos en los cuatro idiomas). Es una pantalla fija, sin movimiento ni sonido. Los E2E que esperaban el enlace «Entrar» de la cabecera tras cerrar sesión comprueban ahora el formulario de acceso.
- Los estados vacíos de Hoy, Entrenar, Progreso y Explorar usan cada uno su propia lámina de mármol (atleta, lanzador, columna con laurel y bajorrelieve) en lugar del mismo busto. Perfil y los listados compartidos conservan el busto. Las imágenes están generadas con IA y sus términos de uso comercial siguen **sin verificar** (ver `docs/recursos-externos.md`).
- El mapa de Explorar usa las teselas estándar de OpenStreetMap (sin clave) en lugar de CARTO, cuyas teselas sin clave mostraban «API KEY REQUIRED». En el tema oscuro se invierten con un filtro CSS solo sobre las teselas. Es válido para una beta cerrada; para un lanzamiento público hay que elegir un proveedor con clave o alojar teselas propias (ver `docs/architecture.md`).
- Explorar sigue el tema claro y oscuro: la lista, los chips, la tarjeta seleccionada, el mapa, los marcadores, el punto de ubicación y los popups de Leaflet usan los tokens `--df-*` en lugar de colores fijos (azul `#3b82f6`, fondos `#0b0e14` y `#161b22`). Los pines por actividad usan `--df-primary`, `--df-accent` y `--df-warning`. **Pendiente:** las teselas del mapa siguen siendo CARTO `dark_all`, así que el mapa se ve oscuro también en el tema claro hasta que se elija proveedor.
- Explorar deja de deduplicar sitios locales y OSM por nombre, devuelve `precioMensual: null` cuando falta el dato en origen (sin asumir acceso gratuito), evita almacenar en caché fallos o timeouts de Overpass/Nominatim y sincroniza el límite de ritmo de 1 petición/segundo.
- Las rutas privadas conservan el destino durante login y registro, con validación de URL interna y control por rol. El pie presenta enlaces acordes con la sesión.
- La navegación principal de usuarios reúne Dashboard, Entrenar, Explorar, Progreso y Perfil; tras iniciar sesión, el usuario entra en el Dashboard.
- Piezas genéricas de página (estado de carga y avisos, estados de listado, encabezado, paginador y `pagina.css`) movidas de `pages/entrenamientos/compartido/` a `src/app/compartido/`, porque ya las usaban lugares, valoraciones, estadísticas y administración. Sin cambios de comportamiento.
- Los iconos del marcador del mapa (normal, retina y sombra) se sirven desde `public/assets/leaflet/` en lugar de `unpkg.com`: el mapa ya no depende de una CDN externa para pintar el marcador.

### Eliminado

- El botón de acceso demo de administrador del login (`admin1`) y la contraseña de esa cuenta en `docs/deployment.md`. La cuenta sembrada sigue existiendo hasta que se neutralice con una migración (ver `docs/STATUS.md`); esto solo retira el acceso desde la interfaz y la documentación.
- 20 imágenes de `public/` sin ninguna referencia (P12): fotos y logos de la v1 en `public/img/` (incluidos un `favicon.ico` duplicado y un `.png` sin nombre) y `e.ico` y `e2.ico`. Solo se conservan `favicon.ico` y el logo de la cabecera y el pie.

### Corregido

- Explorar: el chip de filtro activo tenía texto oscuro sobre fondo oscuro (usaba el color de texto «sobre primario»); ahora usa el color de texto normal y una marca ✓. En móvil el contenedor se dimensiona con la altura real de la cabecera (119 px), para que la ficha del mapa no quede fuera de la pantalla.
- Explorar: la búsqueda tiene ahora estados reales y distintos. Mientras busca muestra un esqueleto; una zona sin resultados vacía la lista y lo dice («No hay sitios en esta zona»); un fallo del servidor, el límite de peticiones o la falta de conexión se explican como error, con «Reintentar», en lugar de dejar la lista de la zona anterior o mostrar «cero resultados». La ubicación distingue «permiso denegado» de «no disponible». Se retiran los cinco sitios de ejemplo (con precios y horarios inventados) que aparecían si las fuentes propias venían vacías o caían. Textos en los cuatro idiomas.
- Explorar: el selector de radio y «Restablecer filtros» ofrecían 25 km, pero el backend rechaza más de 20 km (`radioKm` en `(0, 20]`). Ahora el máximo es 20 km en los dos sitios; el backend no cambia.
- El encabezado muestra todos los enlaces en un menú desplegable en móvil y anchuras intermedias, con control mediante teclado y acceso al Dashboard para cuentas de usuario.
- Pantallas de detalle (entrenamientos, historial, centros y lugares): un fallo de conexión ya no se presenta como «no encontrado o sin acceso». Se distingue «no existe» (`404`, o `400` por un id no válido), «sin permiso» (`403`) y fallo de conexión o del servidor, y solo en este último se ofrece «Reintentar». Textos en los 4 idiomas.
- Al cerrar el formulario de edición (catálogo, comunidad, centros y lugares, valoraciones), el foco vuelve al botón «Editar» del elemento editado en lugar de al botón «Nuevo».

## [2.0.0] — 2026-11-21

Renovación profesional integral de la plataforma Digital-Fit (evolución desde el proyecto final de DAW hacia estándares de producción para portfolio). Migración tecnológica completa: Angular 22 + TypeScript 6.0 (frontend), Spring Boot 4 + Java 25 (backend), PostgreSQL 17 relacional con Flyway, arquitectura de despliegue cloud distribuida (Netlify + Render + Neon) y automatización de calidad con CI/CD, SonarQube Cloud y suite E2E en Playwright.

### Añadido

- Despliegue final y verificación en producción (tarea 7.1): verificación empírica del prerender estático en Netlify (`https://digital-fit.netlify.app`) confirmando existencia de `<h1>` y URLs canónicas en `/inicio`, `/login` y `/register`, junto con respuesta SPA `index.csr.html` y cabecera `X-Robots-Tag: noindex, nofollow` en rutas privadas; comprobación del recorrido 2.4 con autenticación de `usuario1` (rol `USER`) y `admin1` (rol `ADMIN`), aislamiento de permisos 401/403, creación y borrado de recursos sin residuos en base de datos; verificación inocua de Rate Limiting en producción (parada G12) con respuesta HTTP 429 (`Retry-After: 60`) al 6º intento fallido con usuario aislado; y auditoría móvil de Lighthouse en producción con prerender: Rendimiento 87–89, Accesibilidad 95–96, Buenas prácticas 96, SEO 100 y TBT de 20–40 ms.

- README de portfolio profesional para Digital-Fit 2.0 (tarea 7.2): renovación exhaustiva del documento principal incorporando enlace directo al despliegue público (`https://digital-fit.netlify.app`), cuatro capturas de pantalla reales en alta resolución (`docs/img/`), credenciales de demostración preconfiguradas (`usuario1` / `admin1`), diagrama de arquitectura cloud distribuida (Netlify + Render + Neon), desglose de capacidades y guía de ejecución local mediante Docker Compose sin prometer funcionalidades no implementadas.

- Prerender estático con `@angular/ssr` de `/inicio`, `/login` y `/register` (tarea 3.9): llegan como HTML con su contenido y sus metadatos aunque el rastreador no ejecute JavaScript; el resto de rutas se pinta en el navegador desde `index.csr.html`. Las rutas con mapa se cargan en diferido y el bundle inicial baja de 882 kB a 693 kB. Auditoría con Lighthouse documentada en `docs/performance-security-audit.md`.

- Revisión integral de la Fase 6 con OpenAI Codex CLI (tarea 6.4): ejecución de auditoría de código no interactiva sobre los recorridos E2E, seguridad y configuración de empaquetado, resolviendo 3 hallazgos documentales sobre el estado de la parada G12, la precisión de cabeceras seguras activas y la delimitación de la medición de Lighthouse para la tarea 3.9 de SEO asignada a Claude.

- Auditoría de seguridad y rendimiento de bundles frontend (tarea 6.3): optimización de presupuestos (`budgets`) de compilación en `angular.json` y supresión de advertencias de dependencias CommonJS (`leaflet`, `leaflet-control-geocoder`), reduciendo el paquete inicial a 881 kB en crudo (~183 kB transferidos con compresión Brotli/Gzip); verificación empírica de seguridad y rendimiento en producción (`https://digital-fit.netlify.app`), confirmando protección activa contra CSRF (cookie `XSRF-TOKEN` `Secure` y `SameSite=Lax`), cabeceras HTTP de seguridad (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, HSTS) y cierre de endpoints administrativos y Actuator tras el proxy inverso (resolviendo la parada G12).

- Comprobación de formato de código con Prettier en CI (tarea 6.5): scripts `format` y `format:check` en `Frontend/digital-fit-frontend`, exclusión de directorios de herramientas y artefactos compilados mediante `.prettierignore`, formateo integral del frontend según `.prettierrc` y verificación automática en el flujo de CI.

- Suite de pruebas End-to-End (E2E) con Playwright en carpeta aislada `e2e/` (tareas 6.2 y 6.1): flujos completos de registro con identificador único, login y logout; navegación y adición de rutinas desde el catálogo base a «Mis entrenamientos» con borrado y gestión del diálogo nativo `confirm()`; control de acceso y permisos (usuario normal sin enlace administrativo y 403 en `/api/admin/**`, usuario anónimo con 401); y verificación de limitación de tasa de intentos (6 intentos fallidos devuelven HTTP 429 con mensaje «Demasiados intentos fallidos»).
- Job de pruebas E2E en GitHub Actions (`.github/workflows/ci.yml`) que orquesta `docker compose up -d --wait`, ejecuta la suite de Playwright contra el entorno de contenedores y publica trazas y reportes si falla.

- Revisión de seguridad integral del backend (tarea 7.0): activación de protección CSRF con cookie legible `XSRF-TOKEN` (`CookieCsrfTokenRepository.withHttpOnlyFalse()`), patrón SPA de Spring Security 6/7 (`SpaCsrfTokenRequestHandler` y `CsrfCookieFilter`) y endpoint `GET /api/auth/csrf`; sistema de limitación de tasa de intentos de login en memoria (`LoginRateLimiterService` y `LoginRateLimitingFilter`) con respuesta `429 Too Many Requests`, cabecera `Retry-After` y soporte de proxy inverso con `X-Forwarded-For`; cabeceras de seguridad (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-Frame-Options: DENY`, HSTS); y cierre de Actuator en producción dejando únicamente `/actuator/health` sin detalles y sin trazas de error en respuestas.
- SEO: título, descripción, `robots`, URL canónica y Open Graph por página y por idioma; solo `/inicio`, `/login` y `/register` se indexan y el resto lleva `noindex`. `robots.txt`, `sitemap.xml` y datos estructurados `WebApplication` (JSON-LD).
- Migas de pan visibles en listados y detalles, y `BreadcrumbList` en JSON-LD en las páginas públicas.
- Manejador para `HttpRequestMethodNotSupportedException` en `GlobalExceptionHandler` que estandariza los métodos HTTP no soportados con respuesta `405 Method Not Allowed` (`ProblemDetail` RFC 7807 con tipo `urn:problem-type:metodo-no-permitido`) y cabecera `Allow` con los métodos soportados, resolviendo el punto 1 del bloqueo G10.

- Esqueletos de carga: componente reutilizable `df-skeleton`, usado en `/explorar` y en la carga inicial de la aplicación (que espera a la comprobación de sesión), con aviso accesible y sin animación si el usuario prefiere movimiento reducido.
- Configuración y parametrización de entornos `dev`, `staging` y `prod` (tarea 2.3, D2, D9): perfil de Spring Boot `staging` (`application-staging.properties`) con `ddl-auto=validate`, logs en INFO y ocultación de trazas de error; parametrización de variables de entorno seguras (`SESSION_COOKIE_SECURE`, `CORS_ALLOWED_ORIGINS`, bases de datos) en `.env.example` y `docker-compose.yml`; archivo `netlify.toml` con proxy inverso transparente `/api/*` hacia Render y redirección SPA; suites de verificación `NetlifyConfigTest` y `PerfilesPropertiesTest`; y documentación de la matriz de entornos en `docs/deployment.md` registrando la parada G4 en `docs/HANDOFF.md`.

- Migración Flyway `V6__ampliar_descripciones_y_comentarios.sql` que amplía a `VARCHAR(1500)` las columnas `descripcion` (entrenamientos base y de usuario, centros privados y lugares públicos base y de usuario) y `valoraciones.comentario` sin pérdida de datos, alineando el esquema relacional con las reglas de validación de los DTOs y verificada mediante `LongitudCamposDtoVsEsquemaTest` (parada G9).
- Parámetro opcional de búsqueda textual `q` en `GET /api/valoraciones/mis-valoraciones`, permitiendo filtrar por contenido de comentario de forma insensible a mayúsculas, preservando paginación, orden por fecha descendente y aislamiento por usuario (parada G9).
- Rediseño de los recorridos de **Progreso** y **Administración** (fase 5, completada): estadísticas con cifras del historial, estado vacío y media con el separador decimal del idioma; valoraciones con estrellas accesibles (radios nativos), listados paginados de las propias y de la comunidad filtrada por categoría, y edición o borrado de las propias; alta de administradores con validación. Enlace «Progreso» en la cabecera. Modelos tipados (`models/progreso.ts`) y textos en los 4 idiomas.
- Proxy de desarrollo `proxy.conf.json` para `ng serve` (P1).
- Rediseño del recorrido de **Lugares** (fase 5): catálogos de centros privados y lugares públicos, mis centros, mis lugares y sus cuatro detalles con Neutral Sport / Industrial, OnPush y signals, modelos tipados sin `any` (`models/lugar.ts`), paginación real con filtro de un solo campo (nombre, dirección y precio máximo o tipo) y textos en los 4 idiomas. Las ocho pantallas son envoltorios de dos componentes comunes (`pages/lugares/listado-sitios` y `detalle-sitio`) configurados por pantalla. Formulario con mapa que autocompleta desde OpenStreetMap solo los campos vacíos o autocompletados antes, sin pisar lo escrito por el usuario. En el catálogo, las acciones esperan a conocer el rol para no mostrar un botón que después cambia.
- Selector de mapa (`mapa-selector`) con OnPush y signals: mueve el marcador cuando cambian las coordenadas (antes, al editar otro sitio el mapa no se movía), libera Leaflet y los temporizadores al destruirse, mensajes en una región viva y marcador fuera del orden de tabulación.
- Búsqueda por texto en el historial de entrenamientos con el parámetro `q` del backend.
- Parámetro opcional de búsqueda textual `q` en `GET /api/entrenamientos/mi-historial`, con filtrado `LIKE` insensible a mayúsculas sobre notas, rutinas y centros o espacios públicos, preservando la paginación y el orden descendente por fecha (parada G8).
- Rediseño del recorrido de **Entrenamientos** (fase 5): catálogo base, mis entrenamientos, comunidad, historial y sus cuatro detalles con el sistema Neutral Sport / Industrial, componentes OnPush con signals, modelos tipados sin `any` (`models/entrenamiento.ts`), estados reales de carga, vacío, error y recarga, y textos en los 4 idiomas. Paginación real en pantalla (12 por página) con filtro de un solo campo, como aplica el backend; errores `ProblemDetail` mostrados al usuario; confirmación antes de borrar; foco gestionado al abrir y cerrar formularios. Piezas compartidas en `pages/entrenamientos/compartido/` (estado paginado, filtro, tarjeta, formulario y paginador).
- Frontend adaptado a la API paginada: interfaz `PaginaResponse<T>` y los 9 servicios de listados (entrenamientos, centros, lugares y valoraciones) piden `size=100` y devuelven el contenido, sin cambiar las pantallas. Paginación visible en cada pantalla: recorridos 5.2–5.4.
- Paginación y ordenación en los listados de la API REST mediante Spring Data `Pageable` (`page`, `size` [por defecto 20, máximo 100], `sort`) y encapsulación en el DTO genérico `PaginaResponse<T>` (`content`, `page`, `size`, `totalElements`, `totalPages`), resolviendo la deuda técnica P6 y optimizando consultas N+1 con `@EntityGraph` en comunidad, historial y valoraciones (tarea 4.8).
- Orquestador de producción `docker-compose.prod.yml` que utiliza las imágenes inmutables de Docker Hub (`manuelklk03/digital-fit-backend` y `manuelklk03/digital-fit-frontend`) en lugar de compilación local, preservando sondas de salud (`/actuator/health`), sincronización con `service_healthy` y parametrización por entorno para cookies seguras, CORS y perfil `prod` (tarea 1B.6).
- Paso opcional de notificación de *deploy hook* a Render tras la publicación de la imagen del backend en Docker Hub en `.github/workflows/ci.yml`. Condicionado al secreto `RENDER_DEPLOY_HOOK`, omitiéndose limpiamente sin fallos mientras no esté configurado (tarea 1B.5, D9).
- Revisión y saneamiento **antislop** integral de la portada `/inicio`: sustitución de métricas y textos artificiales por datos verificables del sistema (catálogo de 10 rutinas, Overpass API, cronómetro en vivo y código libre), eliminación de emojis decorativos en favor de iconos técnicos SVG y unificación de tarjetas hacia las tres áreas nucleares de la plataforma.
- Componente de alerta reutilizable `AlertComponent` (`app-alert`) en `src/app/components/ui/alert` con soporte para variantes de éxito, error e información, accesibilidad WCAG AAA y atributos ARIA completos.
- Rediseño visual del recorrido de **Acceso (Login y Registro)** en la fase 5 bajo el sistema de diseño Neutral Sport / Industrial, integrando `CardComponent`, `BadgeComponent`, `InputDirective` y `ButtonComponent`.
- Panel accesible con credenciales de prueba en `/login` para evaluadores y pruebas de demostración (`usuario1` / `admin1`).
- Validaciones accesibles en `/register` (formato de correo electrónico, longitud mínima de contraseña de 6 caracteres y campos obligatorios) con avisos inline `role="alert"`.
- Soporte multilingüe completo para login y registro en los 4 idiomas soportados (`es`, `ca`, `en`, `fr`) mediante `I18nService`.
- Suites de pruebas unitarias actualizadas para `login.spec.ts` (6 tests) y `register.spec.ts` (6 tests), totalizando 118 tests pasando en el frontend.
- Migraciones versionadas de base de datos con Flyway (`V1__esquema_inicial.sql` con DDL completo de PostgreSQL 17, `V2__catalogos_base.sql` y `V3__usuarios_demo.sql`), retirando la inicialización legacy con `data.sql` y configurando `ddl-auto=validate` en producción, resolviendo la deuda técnica P4 y formalizando la decisión D3 (tarea 4.4).
- Documentación explícita de credenciales de los usuarios de demostración (`admin1` / `Admin123!` y `usuario1` / `Usuario123!`) en `docs/deployment.md`, eliminando el bloqueo histórico del repositorio (tarea 4.5).
- Segregación de perfiles de configuración de Spring Boot (`application-dev.properties` vs `application-prod.properties`) con `spring.profiles.active=${SPRING_PROFILES_ACTIVE:dev}`, desactivando `show-sql` y niveles DEBUG en producción y manteniendo trazabilidad en desarrollo local, resolviendo la deuda técnica P10 (tarea 4.7).
- Suites de pruebas de integración de seguridad y permisos en Spring Security: aislamiento estricto de recursos entre usuarios (`AislamientoRecursosUsuarioTest`, 12 tests) verificando denegación (`OperacionNoPermitida` / 403) ante intentos de acceso cruzado entre usuario A y B, y protección de las rutas `/api/admin/**` con `AdminRutasPermisosSecurityTest` (15 tests) verificando 401 para anónimos, 403 para rol `USER` y 200/201/204 para rol `ADMIN` (tarea 4.2).
- Estandarización de respuestas de error de la API REST mediante `ProblemDetail` (RFC 7807/RFC 9457) en `GlobalExceptionHandler`, con mapa de validaciones de campo en errores 400 y suite de pruebas unitarias `GlobalExceptionHandlerTest` (tarea 4.3, deuda técnica P5).
- Utilidad de seguridad `LogSanitizer` para neutralizar inyecciones de logs CRLF (Sonar `java:S5145`) aplicada en servicios de autenticación, geocodificación y gestión de centros y entrenamientos (tarea 4.1).
- Parámetros de seguridad de cookies de sesión (`server.servlet.session.cookie.http-only=true`, `same-site=lax` y `secure` configurable) y parametrización de CORS dinámico por entorno (`CORS_ALLOWED_ORIGINS`, P2 y P3).
- Retirado el endpoint duplicado `/api/auth/yo` en `AuthController`, eliminando la deuda técnica P13.
- Soporte multilingüe completo (español por defecto, valenciano, inglés y francés, decisión D11) mediante `I18nService` reactivo con Angular Signals, diccionarios tipados desacoplados y persistencia en `localStorage`.
- Selector desplegable de idioma accesible en la cabecera (`HeaderComponent`) con banderas, abreviaturas, navegación por teclado y atributos ARIA (`aria-expanded`, `aria-haspopup`, `role="listbox"`).
- Integración de traducciones en tiempo real en la navegación global y las secciones de la portada `/inicio` (Hero, Asistente en vivo, Radar OSM y Comunidad).
- Portada `/inicio` cinematográfica bajo la dirección Neutral Sport / Industrial con narrativa visual por scroll (GSAP ScrollTrigger dinámico y alternancia estática accesible con `prefers-reduced-motion: reduce`, decisión D15).
- Demostración interactiva en la portada del asistente de entrenamiento en tiempo real (series, peso táctil y cronómetro regresivo de descanso con tipografía tabular).
- Carga diferida (`loadComponent`) para `/inicio` y sus dependencias de animación en `app.routes.ts`, reduciendo el CSS a 1.4 kB y optimizando el bundle.
- Healthchecks en Docker Compose (`/actuator/health` público en el backend; el frontend espera a que el backend esté sano), que elimina el 502 de los primeros segundos. La prueba de humo de la CI usa `docker compose up --wait`.
- Entrega continua: en cada merge a `main` y en cada tag `v*` la CI publica las imágenes de backend y frontend en Docker Hub. Prueba de humo con Docker Compose en cada PR.
- Análisis de calidad con SonarQube Cloud en la CI, con cobertura de JaCoCo (backend) y Vitest (frontend); el Quality Gate *Sonar way* es un check obligatorio. Insignia en el README.
- ESLint con `angular-eslint` (`npm run lint`) y job de lint en la CI. Corregidos los errores del código existente (interfaces de ciclo de vida, accesibilidad del selector de estrellas, `inject()`); `any` y OnPush quedan como avisos hasta la fase 5.
- Integración continua con GitHub Actions (`ci.yml`): tests y build de backend (con PostgreSQL) y frontend en cada PR y en `main`; insignia de estado en el README.
- Documentación para la renovación 2.0: `AGENTS.md`, `CLAUDE.md` y `docs/` (estado, roadmap, arquitectura, sistema de diseño, despliegue, flujo con IA y flujo de Git).
- GitHub Flow como flujo de trabajo y plantilla de pull request.
- Modo de trabajo guiado para las IA: Manuel escribe el código y la IA explica paso a paso; la IA solo edita en tareas autorizadas.
- Configuración de Claude Code del proyecto (`.claude/settings.json`).
- Fase 1B (DevOps) en el roadmap: CI con GitHub Actions, ESLint, SonarQube Cloud y publicación de imágenes en Docker Hub.
- `.gitignore` en la raíz (logs, `.env`, estado local de herramientas).

### Cambiado

- Footer rehecho con el sistema Neutral Sport / Industrial: navegación, enlace al código y a la licencia de OpenStreetMap, año actual y textos en los 4 idiomas. Retirados el símbolo «®» y los estilos globales v1 del pie.
- Cabecera rehecha con el sistema Neutral Sport / Industrial: superficie plana, enlace activo señalado con `aria-current`, botones del sistema, menú deslizable en móvil y selector de idioma accesible (Escape y cierre al pulsar fuera) sin banderas emoji. Retirados los estilos globales v1 de cabecera, menú y estado de usuario.
- Retirada del sistema de tickets de soporte en el frontend (decisión de la tarea 3.1): pantallas, rutas, servicios, enlaces y textos en los 4 idiomas. El backend de tickets se retira aparte.

- Imágenes Docker sin root (usuario `app` en el backend, `nginx-unprivileged` en el puerto 8080 en el frontend) y `npm ci --ignore-scripts`.
- `main` exige los checks de la CI en verde (cinco desde 1B.5) y la rama al día para fusionar.
- Spring Boot 4.0.6 → 4.1.2.
- Angular 21 → 22.2.4 y TypeScript 5.9 → 6.0.3, con las migraciones de `ng update` que mantienen el comportamiento anterior.
- Base de datos: PostgreSQL 17 en lugar de MySQL 8 (driver, URL, Compose en el puerto 5433 y `data.sql` con `ON CONFLICT DO NOTHING`). Credenciales por `.env` (plantilla en `.env.example`).

### Eliminado

- Backend completo de tickets de soporte: eliminados controladores (`SoporteRestController`, `SoporteAdminRestController`), servicio `SoporteService`, entidades `Soporte` y `MensajeSoporte`, enum `EstadoSoporte`, repositorios y DTOs asociados. Incorporada migración Flyway `V4__eliminar_soporte.sql` para eliminar las tablas `mensajes_soporte` y `soporte` de la base de datos (decisión D13).
- Dependencias no utilizadas `spring-boot-starter-thymeleaf` y `spring-boot-starter-thymeleaf-test` en `Backend/digital-fit/pom.xml`, preservando `spring-boot-starter-actuator` para las sondas de salud `/actuator/health` en Docker Compose (tarea 4.9).
- Tests del frontend: 51/51 en verde (los specs usaban nombres de clase inexistentes y no daban router ni `HttpClient`).
- Roadmap: actualización de Spring Boot y Angular (1.10, 1.11) y rediseño con mapa tipo Google Maps, i18n y SEO (3.6–3.9).
- `docker-compose.yml`: rutas de `context` con `/`, válidas fuera de Windows.
- `mvnw` versionado como ejecutable.
- Decisiones de arquitectura: PostgreSQL en lugar de MySQL (pendiente de aplicar, tarea 1.9) y despliegue en Vercel/Netlify + backend en contenedor + PostgreSQL gestionado.
- README reescrito: presenta Digital-Fit como proyecto en evolución hacia 2.0 y documenta la ejecución real.

### Eliminado

- Tres archivos `.log` que estaban versionados.
- Materiales de la entrega académica: memoria, guía del centro, manuales de uso y despliegue, presentación de defensa y guías de preparación. Se conservan en el tag `v1.0.0`; la información técnica vigente del manual de despliegue pasa a `docs/deployment.md`.

### Corregido

- Login: ante el límite de intentos fallidos (`429`) se avisa de «demasiados intentos», y ante un fallo de conexión, un rechazo de CSRF (`403`) o un error del servidor se avisa de que no se pudo iniciar sesión, en lugar de decir que usuario o contraseña son incorrectos. Solo el `401` culpa a la clave. Textos en los 4 idiomas.
- El esqueleto de la carga inicial ya no desaparece cuando un guard redirige al login: se mantiene hasta que termina la navegación al destino.
- Explorar: el aviso de carga se anuncia al lector de pantalla (sin `aria-busy` en su contenedor).
- El texto escrito en los campos del login y del registro era invisible (fondo blanco heredado de un selector v1 sobre texto claro).
- Sin elevación global en `button:hover`, selección de texto legible sobre fondo oscuro y `prefers-reduced-motion` respetado en toda la aplicación.
- Validación `@Valid` en `@RequestBody CrearValoracionDTO` en `ValoracionRestController.crearOActualizar`, devolviendo 400 ProblemDetail cuando el comentario supera los 1500 caracteres o la puntuación queda fuera del rango 1–5, cubierto en la suite `ValidacionRestControllersTest` (parada G9).
- Exigencia de longitud mínima de 6 caracteres (`@Size(min = 6)`) en contraseñas de `CrearAdmin` y `UsuarioDTO` para evitar contraseñas débiles mediante petición directa, devolviendo 400 ProblemDetail y verificado en `ValidacionRestControllersTest` (parada G9).
- `explorar.ts` mostraba los centros privados de la app como lugares públicos: el backend envía `LOCAL_PRIVADO`/`LOCAL_PUBLICO` y el frontend esperaba `PRIVADO`/`PUBLICO`.
- Los errores de peticiones con `responseType: 'text'` (crear administrador) mostraban el JSON del `ProblemDetail` sin parsear.
- Descripciones y comentarios limitados a 1000 caracteres en los formularios: las columnas de la base de datos admiten 1000 aunque los DTO aceptan 1500 (corrección de fondo, para Antigravity en G9).
- Eliminados los últimos `any` del frontend (P7).
- `explorar.ts` leía un campo `equipamiento` que el DTO de lugares públicos no tiene y situaba en el mapa sitios sin coordenadas; ahora los omite.
- Hashes bcrypt de usuarios demo en migración Flyway `V5__actualizar_hashes_demo.sql` para `admin1` (`Admin123!`) y `usuario1` (`Usuario123!`), solventando el fallo 401 en el panel de login demo (parada G8).
- Manejo de `NoResourceFoundException` en `GlobalExceptionHandler`, respondiendo con código 404 ProblemDetail en lugar de error interno 500 ante rutas no mapeadas de la API (parada G8).
- Los guards `authGuard` y `publicGuard` llamaban a `/api/auth/yo`, retirado en la tarea 4.1, y redirigían siempre a `/login` (afectaba a `/entrenamientos`). Ahora usan `/api/auth/me`.
- Contraste AA en los chips sutiles `primary` y `danger` de `BadgeComponent`.

## [1.0.0] — 2026-10-26

Versión original entregada como proyecto final de 2º de DAW (commit `218f26d`), etiquetada al comenzar la renovación. Historial reconstruido con GitHub Flow en las PR #1–#22, con mensajes en Conventional Commits. Angular 21 + Spring Boot 4 + MySQL 8 con Docker Compose, para ejecución local. No validada para producción.
