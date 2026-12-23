# Propuesta de arquitectura de información — Fase 8

**Estado:** propuesta de producto y arquitectura de información tras el cuestionario de Manuel, parcialmente iniciada con el Dashboard y el menú móvil. El resto de la fase no está aprobado ni implementado. **Fecha:** 2026-11-26. La fase 8 y sus identificadores se proponen aquí: todavía no figuran en `roadmap.md`. La versión 2.0.0 ya está publicada; este documento describe un trabajo posterior. Las decisiones de producto recogidas abajo proceden de Manuel; los contratos, rutas nuevas y fases son propuestas técnicas sujetas a revisión.

## 1. Resumen y decisiones ya tomadas

**Visión:** Digital-Fit será un hub deportivo para descubrir lugares, entrenar con un asistente y llevar un registro unido de actividades, visitas, estadísticas, metas y retos. Descubrir lugares y entrenar tienen el mismo peso. El orden de desarrollo acordado es **estructura y navegación → funciones → diseño visual**. El orden de molestias percibidas es navegación, apariencia, mapa, progreso y entrenamientos; esa prioridad de experiencia no cambia el orden técnico anterior. Las funciones sociales se desarrollan al final y en un bloque separado, aunque los retos públicos sin amigos se podrán definir antes.

Las pantallas funcionales se organizan en **Dashboard, Entrenar, Explorar, Progreso/Retos y Perfil**. `/inicio`, `/login` y `/register` siguen siendo páginas públicas de acceso y presentación, fuera de esas cinco vistas. La administración se centra en usuarios, incidencias y moderación; debe quedar restringida a `ADMIN`. Se desarrollarán incrementos comprobables, pero Manuel prefiere **publicar el rediseño completo** tras probarlo con dos o tres personas que no conozcan la app.

El mapa deja de crear lugares verificados mediante un clic. Explorar ofrece sitios de OSM cercanos al usuario con su permiso. «Añadir» busca una dirección, muestra sitios OSM de esa zona y permite guardar una referencia en «Mis sitios». **Decisión posterior de Manuel:** si un sitio falta en OSM, la persona podrá comunicarlo desde Digital-Fit con el mínimo de pasos. El aviso será visible para todos, pero marcado **«Sin verificar»** y separado de los sitios OSM. La administración lo revisará y decidirá si envía una nota pública a OSM o edita allí el lugar. No se publicarán objetos OSM automáticamente ni se presentará el aviso como sitio verificado. Se retiran el selector de coordenadas por clic y los formularios actuales de alta de centros y lugares. **No se eliminan datos existentes en esta propuesta.**

Fuentes de la comprobación local: [`app.routes.ts`](../Frontend/digital-fit-frontend/src/app/app.routes.ts), [`header.html`](../Frontend/digital-fit-frontend/src/app/components/header/header.html), [`ExploracionOsmService.java`](../Backend/digital-fit/src/main/java/com/example/digital_fit/service/Explorar/ExploracionOsmService.java), [`ExploracionRestController.java`](../Backend/digital-fit/src/main/java/com/example/digital_fit/controller/Explorar/ExploracionRestController.java). Hay **29 definiciones** en el array de rutas: 28 entradas concretas, contando la redirección de `/`, y el comodín `**`. El enum [`TipoLugarPublico`](../Backend/digital-fit/src/main/java/com/example/digital_fit/model/Enums/TipoLugarPublico.java) contiene **22** constantes actualmente, no 21.

## 2. Mapa de rutas

La «ruta nueva» es el destino final propuesto. Las cinco rutas principales ya existen como entradas estructurales; varias funciones de sus recorridos siguen pendientes. `?pestaña=...` indica estado de la vista; una subvista de detalle debe conservar un identificador estable y admitir enlace directo. Los identificadores antiguos son IDs de base de datos local, no necesariamente IDs de OSM: las redirecciones de detalle necesitarán un resolvedor de compatibilidad durante la transición. No se debe convertir un `:id` local en `osmId` por simple sustitución. Manuel quiere **conservar temporalmente las pantallas y enlaces antiguos** hasta completar la migración; por ello los destinos de la tabla describen la meta final, no una redirección que deba activarse en el primer incremento.

| Ruta actual | Ruta nueva o destino | Acción | Redirección o compatibilidad necesaria |
|---|---|---|---|
| `/` | `/inicio` | Se mantiene la redirección | Redirección completa, como ahora. |
| `/inicio` | `/inicio` | Se mantiene | Ninguna. |
| `/login` | `/login` | Se mantiene | Tras entrar, destino previsto `/dashboard` o retorno seguro a la ruta solicitada. |
| `/register` | `/register` | Se mantiene | Tras registrarse, destino previsto `/dashboard`. |
| `/entrenar` | `/entrenar` | Se mantiene y amplía | Ninguna. |
| `/explorar` | `/explorar` | Se mantiene y amplía | Ninguna. |
| `/privados` | `/explorar?tipo=centro` | Se funde en Explorar | Alias temporal que conserva el filtro «centro». |
| `/privados/:id` | `/explorar/sitio/:id` | Pasa a subvista de detalle | Resolver el ID local; si no hay OSM, mostrar el registro legado mientras se decide su destino. |
| `/publicos` | `/explorar?tipo=publico` | Se funde en Explorar | Alias temporal con filtro «público». |
| `/publicos/:id` | `/explorar/sitio/:id` | Pasa a subvista de detalle | Igual que el detalle privado; evitar confundir IDs de ambas tablas. |
| `/entrenamientos` | `/entrenar?pestaña=catalogo` | Pasa a pestaña | Alias temporal. |
| `/entrenamientos/:id` | `/entrenar/catalogo/:id` | Pasa a subvista | Conservar el ID y el acceso directo. |
| `/entrenamientos-comunidad` | `/entrenar?pestaña=comunidad` | Pasa a pestaña | Mantener su guard de usuario. |
| `/entrenamientos-comunidad/:id` | `/entrenar/comunidad/:id` | Pasa a subvista | Conservar ID y permisos. |
| `/mis-entrenamientos` | `/entrenar?pestaña=mis-entrenamientos` | Pasa a pestaña | Alias temporal. |
| `/mis-entrenamientos/:id` | `/entrenar/mis-entrenamientos/:id` | Pasa a subvista | Conservar ID y permisos de propiedad. |
| `/mis-centros` | `/explorar?pestaña=mis-sitios&tipo=centro` | Se funde en «Mis sitios» | Alias temporal con el filtro original. |
| `/mis-centros/:id` | `/explorar/mis-sitios/:id` | Pasa a subvista | Resolver tabla e ID antiguos; comprobar propiedad en backend. |
| `/mis-lugares` | `/explorar?pestaña=mis-sitios&tipo=publico` | Se funde en «Mis sitios» | Alias temporal con el filtro original. |
| `/mis-lugares/:id` | `/explorar/mis-sitios/:id` | Pasa a subvista | Igual que «Mis centros»; IDs antiguos pueden coincidir entre tablas. |
| `/historial-entrenamientos` | `/progreso?pestaña=historial` | Pasa a pestaña | Alias temporal. |
| `/historial-entrenamientos/:id` | `/progreso/historial/:id` | Pasa a subvista | Conservar ID y propiedad. |
| `/estadisticas` | `/progreso?pestaña=estadisticas` | Se funde en Progreso/Retos | Alias temporal. |
| `/valoraciones` | `/progreso?pestaña=valoraciones` | Pasa a pestaña | Alias temporal; verificar relaciones con lugares antes de migrar. |
| `/admin/crear-admin` | `/perfil/admin/crear-admin` | Pasa a subvista restringida | Alias con guard `ADMIN` en frontend y backend. |

El comodín `**` muestra ahora una página 404 no indexable y el login recupera una ruta privada interna solicitada. Los alias y pantallas antiguas solo se retirarían tras comprobar enlaces entrantes, favoritos, datos legados y E2E. Los detalles nuevos requieren identificadores tipados: un ID local de centro, uno de lugar, un objeto OSM y un aviso pendiente no son intercambiables.

## 3. Las cinco vistas y sus recorridos

| Vista | Responsabilidad y datos | Recorrido principal | Funciones actuales que reúne |
|---|---|---|---|
| **Dashboard** `/dashboard` | Primer incremento implementado: accesos a Explorar, Progreso, catálogo de entrenamientos, rutinas propias e historial; totales reales de actividad. | Meta final: «¿Qué quieres hacer hoy?» con Explorar, Progreso y Entrenar; después resumen de actividad y próxima sesión. Los bloques futuros muestran sitios cercanos o guardados, sesiones y tiempo, meta y retos, y opciones para continuar, repetir o iniciar libre. Cada bloque lleva a su vista para profundizar; en móvil el resumen es corto. La próxima sesión y las métricas semanales aún no existen. | Extractos de entrenamiento, historial, estadísticas y lugares, sin duplicar pantallas completas. |
| **Entrenar** `/entrenar` | Rutinas base, propias y de comunidad; sesiones activas y libres. | Elegir rutina o sesión libre; alternar guía paso a paso y lista completa; registrar series o datos específicos de la actividad; descanso manual o automático; continuar, guardar como incompleta o descartar una sesión interrumpida. Los cambios de sesión pueden guardarse en la rutina futura cuando el usuario lo solicite. | `/entrenar`, catálogos y detalles base, propios y de comunidad. |
| **Explorar** `/explorar` | Descubrir sitios, consultar detalles y gestionar «Mis sitios». | Abrir lista ordenada por distancia en móvil, alternar mapa, buscar dirección o cercanía con permiso, filtrar, guardar como favorito/habitual/pendiente, registrar visitas y comunicar sitios ausentes. | `/privados`, `/publicos`, `/mis-centros`, `/mis-lugares` y detalles. |
| **Progreso/Retos** `/progreso` | Fuente de verdad del historial, estadísticas, metas, retos y logros. | Ver resumen conjunto, lista o calendario; abrir y corregir una actividad; consultar constancia, rendimiento y variedad; crear metas y participar en retos individuales o públicos. Las clasificaciones son opcionales por reto y la aparición pública requiere elección del participante. | Historial y detalle, estadísticas y valoraciones; debe revisarse si las valoraciones corresponden mejor al objeto valorado. |
| **Perfil** `/perfil` | Cuenta, idioma, tema, privacidad, datos personales y sesiones abiertas. | Configurar qué se comparte, exportar o borrar datos, gestionar seguridad y, en la fase social, amigos. Administración restringida para `ADMIN`. | Estado de usuario y salida de la cabecera; administración actual. |

### Primera visita y sesión

La guía inicial será **opcional, saltable y recuperable**: actividades favoritas, primera meta, primer sitio y primera rutina. Si se omite, la app funciona y muestra un recordatorio discreto. La ubicación se solicita al pulsar «Ver sitios cercanos», con explicación previa. El Dashboard sin datos guía las primeras acciones; no muestra estadísticas ficticias. Tras entrar, la ruta propuesta es `/dashboard`, salvo que haya un enlace directo privado al que regresar de forma segura.

### Una actividad, varios contextos

Un entrenamiento vinculado a un sitio aparece tanto en Entrenar/Historial como en la actividad de ese sitio, **sin duplicar duración, visitas ni puntos**. También se puede registrar una visita sin entrenamiento guiado, con actividad, fecha, duración y nota opcional. Los formularios parten de categorías amplias (fuerza, resistencia, agua, raqueta, equipo y otras) y añaden campos específicos gradualmente; no fuerzan series y repeticiones a deportes que no las usan. La lista y el calendario leen los mismos registros. Se admiten varias actividades por día: el calendario resume cantidad y tipo y permite abrir todas.

Una actividad completada podrá corregirse. Se conserva una trazabilidad interna de los cambios y las metas personales se recalculan. Los retos públicos distinguen resultados **declarados** de los calculados con datos suficientes. Manuel prefiere reglas por tipo de reto y evitar cambios retroactivos en puntos o logros; antes de codificar habrá que definir cómo impedir que una corrección convierta una clasificación o premio en un resultado incoherente.

La interfaz puede tener pestañas y detalles, pero la navegación principal presenta cinco destinos. La autorización continúa en el backend: un guard de Angular solo mejora la navegación.

## 4. Navegación, estados y diseño visual

- **Tres estructuras para comparar antes de elegir:** A) cabecera de cinco destinos en escritorio y barra inferior de cinco en móvil; B) barra lateral en escritorio y barra inferior de cinco en móvil; C) cabecera en escritorio y barra móvil de tres destinos con Dashboard en el logotipo y Perfil en el avatar. Manuel quiere ver las tres en contexto antes de decidir. No se declara ninguna implementada o aprobada.
- **Estado de navegación:** al salir de Explorar y volver durante la misma sesión, se conservan filtros, zona y vista de lista o mapa. Volver desde un detalle restaura la lista y la posición de desplazamiento. Las subrutas mantienen enlaces directos. El mapa permite alternar lista/mapa y mantiene atribución visible.
- **Sin sesión:** `/inicio`, `/login` y `/register` permanecen públicos; las cinco vistas privadas solicitan acceso. No se activa geolocalización en la portada.
- **Con sesión:** entrada prevista a Dashboard y retorno seguro a enlaces privados solicitados. Administración solo aparece para `ADMIN`, con controles reales en backend. Se muestran estados de carga, error, vacío y éxito. Teclado, foco visible y movimiento reducido se comprueban en las tres estructuras.
- **Apariencia:** se replantea de forma completa después de definir estructura y funciones, con tema claro y oscuro según sistema y opción de cambio. La vista determina si predominan acciones, datos o mapa. La interfaz ofrece información suficiente para actuar rápido y puede plegar controles avanzados. La prioridad visual declarada por Manuel no autoriza a adelantar una implementación visual sin cerrar la estructura.

La cabecera y el pie muestran las cinco entradas estructurales a `USER`; los contenidos futuros de cada vista siguen el calendario de implementación. En móvil, la cabecera se abre mediante un botón de menú accesible.

## 5. Rediseño del mapa

### Recorridos

**Explorar:** 1) abrir lista ordenada por distancia, con mapa alternativo en móvil; 2) al pulsar «Ver sitios cercanos», explicar y pedir permiso de ubicación; 3) consultar mediante backend o buscar manualmente por dirección si el permiso se niega; 4) permitir radio ajustable, zona visible del mapa y «Buscar en esta zona»; 5) aplicar actividad, distancia y tipo de sitio; 6) abrir detalle. Los filtros de precio y disponibilidad solo aparecen si hay cobertura suficiente; cuando el precio de un resultado falte, se indica «Precio desconocido». Horarios y enlaces de reserva se muestran si existen. Las plazas libres requieren integración con el centro: no se infieren de OSM. La ubicación precisa se usa para la consulta y no se guarda en el perfil por defecto.

**Añadir un sitio OSM:** 1) introducir dirección y pulsar «Buscar»; 2) el backend consulta Nominatim y devuelve zonas candidatas; 3) elegir zona y listar sitios OSM mediante Overpass; 4) elegir un sitio desde lista o mapa; 5) guardarlo como favorito, habitual o pendiente, con nota privada opcional. Si ya estaba guardado, mostrar «Ya está guardado» y abrir sus opciones, sin duplicarlo. En el detalle, la acción destacada depende del estado del sitio. Las tarjetas muestran únicamente datos disponibles: nombre, actividad, distancia, dirección, horario, precio y estado de guardado/visita cuando existan. Si OSM cambia o retira un sitio guardado, se conserva la última información conocida, se advierte y se permite quitarlo.

**Comunicar un sitio ausente:** desde la búsqueda, el usuario confirma el punto y aporta como mínimo nombre y actividad; la app prepara el contexto. El aviso se muestra a todos **separado de los resultados OSM y marcado «Sin verificar»**. Se puede consultar, aportar información y guardarlo en «Mis sitios» con esa marca; no registrar visitas ni usarlo como lugar confirmado. El servidor limita abuso y duplicados. La administración revisa el aviso y decide, según el caso, si edita OSM manualmente o publica una nota OSM con información comprobada y sin datos personales. La nota no equivale a un objeto OSM ni garantiza su alta. Un aviso falso se retira conservando registro interno; un duplicado se fusiona con el sitio correcto manteniendo guardados. Esta capa de avisos **es un cambio de decisión posterior al primer borrador**: es dato temporal propio, no un CRUD de lugares verificados.

Actualmente el backend expone `/api/explorar/lugares`, `/api/explorar/geocodificar` y `/api/explorar/geocodificar/inversa`. `ExploracionOsmService` consulta `leisure=fitness_centre`, `amenity=gym`, `leisure=fitness_station`, `leisure=sports_centre`, `leisure=swimming_pool`, `leisure=pitch` y `leisure=track`; asigna resultados a categorías Gimnasio, Calistenia, Polideportivo, Piscina u Otro. También mezcla registros locales. Existen CRUD de bases y de recursos de usuario, incluidos `POST /api/mis-centros-privados/centros-app/{id}` y `POST /api/mis-lugares-publicos/base/{idBase}` para copiar un registro base a la lista propia. `POST /api/mis-centros-privados/centros-maps` sigue existiendo. Estos contratos no sirven por sí solos para guardar cualquier objeto OSM: el backend necesita un contrato nuevo o una adaptación explícita. En frontend siguen presentes `components/mapa-selector` y `pages/lugares/` con `formulario-sitio`, listado, detalle, filtro y tarjeta.

### Catálogo y medición 8.M1

**Medición realizada el 2026-11-29.** La instancia principal y una consulta posterior a Private.coffee agotaron el tiempo de espera; una primera respuesta aislada de `overpass.kumi.systems` no se mezcla con la tabla porque procede de otra instancia. La tabla usa exclusivamente `https://ovp.dresel.systems/api/interpreter` (extracto europeo con actualizaciones diarias): dos consultas agrupadas, una por zona, con cada etiqueta medida mediante `nwr(around:R,lat,lon)[etiqueta];out count;`. Se recibieron 30 recuentos; la salida estructurada y las muestras se conservaron en archivos temporales fuera del repositorio. Los números son objetos OSM, **no sitios distintos, públicos ni accesibles**; varias pistas o piscinas pueden pertenecer al mismo centro.

| Actividad o etiqueta candidata | Valencia centro: 39.4699, -0.3763, 5 km | Xàtiva: 38.9904, -0.5207, 3 km | Uso propuesto mientras falta medición |
|---|---:|---:|---|
| `leisure=fitness_station` (calistenia) | 79 | 0 | Equipamiento de ejercicio; la muestra no tenía nombre ni `sport=calisthenics`. |
| `sport=calisthenics` | 0 | 0 | La etiqueta específica no aporta cobertura en estas zonas. |
| `sport=table_tennis` (ping-pong) | 38 | 3 | Las muestras son pistas sin nombre; comprobar acceso en el detalle. |
| `leisure=pitch` + `sport=table_tennis` | 38 | 3 | Misma cobertura aquí: es intersección, no se suma a la fila anterior. |
| `shop=games` (tienda de juegos) | 7 | 0 | La muestra son tiendas; no demuestra espacio para jugar. |
| `club=games` | 0 | 0 | Sin cobertura observada en estas zonas. |
| `leisure=amusement_arcade` | 2 | 0 | Arcade, no juegos de mesa. |
| `board_game=yes` | 0 | 0 | Sin cobertura observada en estas zonas. |
| `sport=padel` | 53 | 4 | Pistas individuales; una muestra tenía `access=private`. |
| `sport=tennis` | 174 | 16 | Principalmente pistas individuales sin nombre en la muestra. |
| `leisure=fitness_centre` (gimnasio) | 75 | 2 | Muestra con gimnasios identificables; ya se consulta en la app. |
| `leisure=swimming_pool` (piscina) | 446 | 124 | Mezcla de piscinas municipales y objetos sin nombre o acceso; el total no equivale a oferta pública. |
| `leisure=pitch` | 937 | 85 | Etiqueta genérica; requiere actividad y agrupación para no duplicar centros. |
| `sport=skateboard` (skatepark) | 25 | 1 | La muestra incluye skateparks y una tienda: se requiere validar tipo de lugar. |
| `sport=climbing` (escalada) | 7 | 0 | Muestra valenciana con centros; cobertura local escasa. |

**Conclusión de la medición:** ping-pong, pádel y tenis tienen objetos en ambas zonas, pero requieren control de acceso y agrupación por centro; skatepark y escalada tienen cobertura desigual. Gimnasio y calistenia conservan el soporte actual, aunque Xàtiva no devuelve estaciones de ejercicio en este radio. Piscina necesita distinguir instalaciones utilizables de piscinas privadas o sin datos. No hay base para ofrecer «juegos de mesa» como filtro de lugares donde jugar. Un cero solo describe esta etiqueta, radio, zona, instancia y fecha; no demuestra que la actividad no exista.

**Decisión de Manuel (2026-11-29): ampliación gradual.** Mantener los filtros actuales y añadir ping-pong, pádel y tenis; skate y escalada solo donde la búsqueda devuelva resultados. No añadir «juegos de mesa» como filtro de sitios verificados. Los resultados sin datos de acceso no se presentarán como públicos ni disponibles para reservar. La implementación espera al contrato de 8.M2 y a la búsqueda de 8.M3: esta decisión no implica que la interfaz actual ya filtre por esas actividades.

### Modelo de «Mis sitios» y legado

Propuesta conceptual: una asociación **usuario ↔ sitio OSM** con ID interno, `usuarioId`, `osmTipo` (`node`, `way` o `relation`), `osmId` numérico, estado personal (`FAVORITO`, `HABITUAL` o `PENDIENTE`), nota privada y una instantánea mínima de nombre, coordenadas, dirección si existe, actividades y fecha de consulta. La clave externa real es **(`osmTipo`, `osmId`)**: el número por sí solo puede repetirse entre tipos. Una restricción única (`usuarioId`, `osmTipo`, `osmId`) evita guardados duplicados. El servidor obtiene el usuario de la sesión, comprueba propiedad al leer o borrar y valida/reconsulta la referencia OSM; el cliente no decide `usuarioId`. La instantánea permite mostrar la lista si OSM no responde, pero debe indicarse cuándo se actualizó. `tipo` de sitio y actividades se derivan de etiquetas, sin un enum rígido de 22 valores.

Un **aviso de sitio ausente** tiene identidad y ciclo de vida propios (`SIN_VERIFICAR`, `EN_REVISION`, `RESUELTO` o `RECHAZADO`, nombres provisionales). Guarda punto y datos mínimos, autor para moderación, fecha y referencia a una eventual nota u objeto OSM. El aviso visible no revela identidad ni nota privada del autor. Puede añadirse a «Mis sitios», pero la asociación utiliza el ID interno del aviso, nunca un `osmId` ficticio. Al resolverse contra un objeto OSM, se enlazan los guardados y se evita perderlos. Hay que limitar frecuencia, detectar duplicados, permitir reportar abusos y moderar aportaciones. Este modelo no añade automáticamente lugares a OSM.

Una **actividad** es el registro común al historial, estadísticas, visitas, metas y retos. Puede enlazar un sitio OSM verificado; una visita sin rutina es también actividad. Una sesión de entrenamiento vinculada a un sitio produce una actividad con ambas dimensiones, no dos registros que se sumen. Los borradores incompletos, correcciones y eliminaciones necesitan estados y trazabilidad. Las reglas de puntos y clasificaciones deben evitar duplicados y efectos inconsistentes al corregir datos.

### Contrato incremental de 8.M2

**Identidad aplicada en la primera entrega:** `ReferenciaOsm` reúne `TipoElementoOsm` (`NODE`, `WAY`, `RELATION`) e ID positivo. `GET /api/explorar/lugares` añade `osmTipo` a los resultados OSM y mantiene `osmId`; ambos son nulos en registros locales cuyo tipo OSM no se conoce. La pareja `(osmTipo, osmId)` diferencia objetos aunque compartan número o nombre. La deduplicación por nombre se retira: un registro local y uno OSM con el mismo nombre se conservan hasta que el inventario del legado permita relacionarlos con pruebas. No se infiere el tipo a partir del número antiguo ni se cambia un ID interno por UUID.

### Contrato cerrado de Exploración (`/api/explorar`)

Especificación estable implementada en el backend para consumo directo desde el frontend:

#### 1. Endpoints y parámetros

| Endpoint | Método | Parámetros query | Reglas y límites |
|---|---|---|---|
| `/api/explorar/lugares` | `GET` | `lat` (`Double`, **obligatorio**), `lon` (`Double`, **obligatorio**), `radioKm` (`Double`, opcional, defecto `5.0`), `actividad` (`String`, opcional, defecto `TODOS`; alias heredado `categoria`) | `lat` en `[-90.0, 90.0]`; `lon` en `[-180.0, 180.0]`; `radioKm` en `(0, 20.0]`. Ordenados por `distanciaKm` ascendente: con `actividad`, máximo **150**; sin ella, máximo **40 por actividad**. Se omiten las piscinas y pistas particulares sin nombre. Si vienen `actividad` y `categoria`, prevalece `actividad`. |
| `/api/explorar/geocodificar` | `GET` | `q` (`String`, **obligatorio**) | Entre **3 y 200 caracteres** útiles (sin contar espacios extremos). Busca en Nominatim (`limit=5`, `countrycodes=es`). Rechaza `< 3` caracteres para impedir autocompletado pulsación a pulsación. |
| `/api/explorar/geocodificar/inversa` | `GET` | `lat` (`Double`, **obligatorio**), `lon` (`Double`, **obligatorio**) | `lat` en `[-90.0, 90.0]`; `lon` en `[-180.0, 180.0]`. Devuelve `200 OK` con `GeocodificacionResultadoDTO` o `204 No Content` si no hay dirección. |

#### 2. Códigos de actividad admitidos (`actividad`)

| Código estable | Origen / etiquetas OSM mapeadas | Notas de contrato |
|---|---|---|
| `TODOS` | Todas las actividades admitidas (valor por defecto) | No consulta juegos de mesa ni tiendas comerciales. |
| `GIMNASIO` | `leisure=fitness_centre`, `amenity=gym` + `CentroPrivadoBase` | Incluye gimnasios locales y de OSM. |
| `CALISTENIA` | `leisure=fitness_station`, `sport=calisthenics` + locales | Conserva soporte actual. |
| `POLIDEPORTIVO` | `leisure=sports_centre`, `leisure=stadium`, `leisure=pitch`, `leisure=track` + locales | Incluye centros y pistas genéricas. |
| `PISCINA` | `leisure=swimming_pool`, `sport=swimming` + locales | No garantiza acceso público si `acceso == null` o `"private"`. |
| `PING_PONG` | `sport=table_tennis` | Aprobado en `8.M1`. |
| `PADEL` | `sport=padel` | Aprobado en `8.M1`. |
| `TENIS` | `sport=tennis` | Aprobado en `8.M1`. |
| `SKATE` | `sport=skateboard` (excluyendo `shop=*` sin `leisure`) | El filtro se muestra siempre (2026-12-23; antes solo con resultados en la zona). |
| `ESCALADA` | `sport=climbing` (excluyendo `shop=*` sin `leisure`) | El filtro se muestra siempre (2026-12-23; antes solo con resultados en la zona). |
| `OTRO` | Otros tipos locales no cubiertos arriba | Fallback de compatibilidad. |

- **Exclusión expresa de juegos de mesa:** El backend no consulta `shop=games`, `club=games`, `leisure=amusement_arcade` ni `board_game=yes`. Solicitar `JUEGOS_MESA` o un código desconocido devuelve `400 Bad Request`.
- **Exclusión de tiendas:** Cualquier nodo/vía OSM con etiqueta `shop=*` sin `leisure` ni `amenity=gym` se descarta en backend para evitar listar comercios como instalaciones.
- **Advertencia sobre cifras de 8.M1:** Los recuentos de `8.M1` representan objetos OSM individuales y no centros distintos ni acceso garantizado; la API no promete conteos previos ni asume acceso público si `acceso` es `null`.

#### 3. Forma exacta de la respuesta (`LugarExploracionDTO`)

```json
[
  {
    "id": null,
    "osmId": 123456789,
    "osmTipo": "WAY",
    "nombre": "Club Padel Turia",
    "categoria": "PADEL",
    "actividades": ["PADEL", "POLIDEPORTIVO"],
    "tipoOrigen": "OSM",
    "direccion": "Calle Mayor 12, Valencia",
    "latitud": 39.4699,
    "longitud": -0.3763,
    "telefono": "963000111",
    "horario": "Mo-Su 08:00-22:00",
    "precioMensual": null,
    "equipamiento": "padel",
    "acceso": "private",
    "distanciaKm": 0.4
  }
]
```

- `id` (`Long | null`): ID interno solo cuando `tipoOrigen` es `"LOCAL_PRIVADO"` o `"LOCAL_PUBLICO"`.
- `osmTipo` (`"NODE" | "WAY" | "RELATION" | null`) y `osmId` (`Long | null`): pareja identificadora única para sitios OSM (`tipoOrigen = "OSM"`). En registros locales `osmTipo` permanece `null`.
- `categoria` (`String`): actividad principal (priorizando actividades específicas sobre `POLIDEPORTIVO`).
- `actividades` (`String[]`): lista sin duplicados de códigos de actividad detectados en ese sitio (si un sitio combina `leisure=pitch` + `sport=padel`, contiene `["PADEL", "POLIDEPORTIVO"]`).
- `precioMensual` (`Double | null`): `null` en OSM y en sitios locales sin tarifa; el frontend debe mostrar «Precio no indicado» cuando sea `null`.
- `acceso` (`String | null`): valor en minúsculas de la etiqueta OSM `access` (`"yes"`, `"public"`, `"private"`, `"customers"`, etc.) o `null` si no existe.

#### 4. Errores (`ProblemDetail` RFC 7807)

| Código HTTP | `type` | Cuándo ocurre |
|---|---|---|
| `400 Bad Request` | `urn:problem-type:parametro-requerido` | Falta un parámetro obligatorio (`lat`, `lon` o `q`). |
| `400 Bad Request` | `urn:problem-type:argumento-invalido` | Formato inválido (`lat=abc`), coordenadas fuera de rango, `radioKm <= 0` o `> 20.0`, `actividad` no admitida (incluido `JUEGOS_MESA`), o `q` con menos de 3 o más de 200 caracteres. |
| `405 Method Not Allowed` | `urn:problem-type:metodo-no-permitido` | Método HTTP distinto de `GET` (incluye cabecera `Allow`). |

#### 5. Instancia Overpass, Nominatim y comportamiento ante fallos

- **Instancia de Overpass en backend:** `ExploracionOsmService` consulta por defecto `https://overpass-api.de/api/interpreter` (configurable mediante la propiedad `app.osm.overpass-url`), con `connectTimeout = 6 s`, `timeout = 15 s`, consulta `[out:json][timeout:15]` acotada por `around` y cabecera `User-Agent: Digital-FIT/2.0 (+https://github.com/Manuelklk03/Digital-Fit-Proyecto)`.
- **Si Overpass no responde o devuelve HTTP != 2xx (como ocurrió con la instancia principal durante la medición del 29/11):** El servicio captura el error/timeout, registra un `WARN` en los logs, **no guarda ese fallo en caché** (para que la siguiente petición vuelva a intentarlo) y degrada devolviendo únicamente los registros locales disponibles dentro del radio (o `[]` si no hay), sin lanzar error `500` ni bloquear el mapa.
- **Límite de ritmo y caché:** Tanto `ExploracionOsmService` (Overpass) como `GeocodificacionService` (Nominatim) aplican un límite de ritmo sincronizado de **1 petición/segundo** (`RATE_LIMIT_MS = 1000`) y caché en memoria (50 zonas en Overpass y 200 consultas en Nominatim), cacheando únicamente respuestas HTTP `2xx` válidas.

### Modelo de «Mis sitios» y migración `V7__mis_sitios_osm.sql` (8.M2)

**Estado:** aprobado e implementado en backend (`V7__mis_sitios_osm.sql`, entidad `MiSitioOsm`, enum `EstadoMiSitio` y API `/api/mis-sitios` en la rama `feature/mis-sitios-osm`). Las tablas heredadas de centros y lugares se conservan intactas en modo lectura/compatibilidad hasta `8.M6`.

```sql
CREATE TABLE IF NOT EXISTS mis_sitios_osm (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    osm_tipo VARCHAR(16) NOT NULL CHECK (osm_tipo IN ('NODE', 'WAY', 'RELATION')),
    osm_id BIGINT NOT NULL CHECK (osm_id > 0),
    estado VARCHAR(24) NOT NULL CHECK (estado IN ('FAVORITO', 'HABITUAL', 'PENDIENTE')),
    nota_privada VARCHAR(1000),
    -- Instantánea mínima para renderizar sin saturar Overpass si el servicio externo falla
    nombre_snapshot VARCHAR(255) NOT NULL,
    latitud_snapshot DOUBLE PRECISION NOT NULL,
    longitud_snapshot DOUBLE PRECISION NOT NULL,
    direccion_snapshot VARCHAR(255),
    actividades_snapshot VARCHAR(500),
    acceso_snapshot VARCHAR(64),
    fecha_actualizacion_osm TIMESTAMP NOT NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_mis_sitios_usuario_osm UNIQUE (usuario_id, osm_tipo, osm_id)
);
```

- **Reglas del modelo implementado:**
  - La identidad externa real es `(osm_tipo, osm_id)`, impidiendo colisiones si un `NODE` y un `WAY` comparten número.
  - `usuario_id` se extrae siempre de la sesión autenticada en backend (nunca del cuerpo enviado por el cliente), y toda lectura/modificación/borrado comprueba propiedad en el servicio (`OperacionNoPermitida` → `403`).
  - No se duplica el catálogo completo de OSM en nuestra base de datos: solo se guarda una instantánea mínima por sitio guardado rellenada por el servidor tras consultar puntualmente Overpass (`<tipo>(<id>); out center tags;`, sin usar caché sin TTL para garantizar una `fechaActualizacionOsm` honesta).
- **Qué ocurre con las tablas actuales (`centros_privados_base`, `centros_privados_usuario`, `lugares_publicos_base`, `lugares_publicos_usuario`):**
  - Se mantienen **intactas y sin borrar ni alterar** en **modo lectura / compatibilidad** para no romper historiales existentes (`historial_entrenamientos`), valoraciones (`valoraciones`) ni enlaces heredados (`/privados/:id`, `/publicos/:id`, `/mis-centros/:id`, `/mis-lugares/:id`).
  - La decisión de inventario, migración reversible o archivo definitivo pertenece exclusivamente a **`8.M6`** previa aprobación de Manuel.

### Contrato cerrado de «Mis sitios» (`/api/mis-sitios`)

Todos los endpoints de `/api/mis-sitios` requieren sesión autenticada (`JSESSIONID`). Las operaciones mutantes (`POST`, `PUT`, `DELETE`) exigen cabecera CSRF `X-XSRF-TOKEN` conforme al flujo SPA. Sin sesión responden `401 Unauthorized`.

#### 1. Rutas y parámetros

| Método y ruta | Parámetros | Cuerpo de entrada | Respuesta éxito | Errores posibles (`ProblemDetail`) |
|---|---|---|---|---|
| `GET /api/mis-sitios` | `estado` (`FAVORITO \| HABITUAL \| PENDIENTE`, opcional), `page` (`0+`, def. `0`), `size` (`1..100`, def. `20`), `sort` (def. `fechaCreacion,desc`) | — | `200 OK` (`PaginaResponse<MiSitioOsmDTO>`) | `400` (`estado` inválido o `sort` fuera de `{fechaCreacion, fechaActualizacionOsm, nombreSnapshot, estado, id}`), `401` |
| `GET /api/mis-sitios/{id}` | Path: `id` (`Long`) | — | `200 OK` (`MiSitioOsmDTO`) | `400`, `401`, `403` (ajeno), `404` (no existe) |
| `POST /api/mis-sitios` | — | `CrearMiSitioOsmDTO` JSON (`osmTipo`+`osmId` o `avisoId`) | `201 Created` (`MiSitioOsmDTO`) | `400` (campos/enum inválidos o mezcla OSM+aviso), `401`, `404` (sitio OSM o aviso no encontrado), `409` (ya guardado), `429` (`Retry-After`, límite por usuario), `503` (Overpass no disponible) |
| `POST /api/mis-sitios/{id}/refrescar` | Path: `id` (`Long`) | — | `200 OK` (`MiSitioOsmDTO`) | `401`, `403` (ajeno), `404` (no existe), `429` (`Retry-After`, límite por usuario) |
| `PUT /api/mis-sitios/{id}` | Path: `id` (`Long`) | `ActualizarMiSitioOsmDTO` JSON | `200 OK` (`MiSitioOsmDTO`) | `400` (campos/enum inválidos), `401`, `403` (ajeno), `404` (no existe) |
| `DELETE /api/mis-sitios/{id}` | Path: `id` (`Long`) | — | `204 No Content` | `400`, `401`, `403` (ajeno), `404` (no existe) |

#### 2. Cuerpos de entrada y validación (Bean Validation)

**`POST /api/mis-sitios` (`CrearMiSitioOsmDTO`):**
```json
{
  "osmTipo": "WAY",
  "osmId": 123456789,
  "estado": "FAVORITO",
  "notaPrivada": "Pistas cubiertas y buen vestuario"
}
```
O bien para guardar un aviso sin verificar (sin inventar `osmId`):
```json
{
  "avisoId": 15,
  "estado": "PENDIENTE",
  "notaPrivada": "Comprobar si ya existe en OSM"
}
```
- Referencia de origen (mutuamente excluyente): bien pareja `osmTipo` (`"NODE" | "WAY" | "RELATION"`) + `osmId` (`> 0`), bien `avisoId` (`> 0`). Rechaza con `400` si faltan ambos o se mezclan.
- Límite de abuso por usuario: máximo `10` peticiones cada `60` segundos en `POST /api/mis-sitios` y `POST /api/mis-sitios/{id}/refrescar` (comprobado antes de esperar el rate limit global de Overpass; devuelve `429` con cabecera `Retry-After`).
- `estado`: obligatorio (`"FAVORITO" | "HABITUAL" | "PENDIENTE"`).
- `notaPrivada`: opcional, máximo `1000` caracteres (espacios extremos recortados; cadena vacía se guarda como `null`).
- El cliente **no** envía `usuarioId` ni datos de instantánea (`nombre`, coordenadas, dirección, actividades, acceso).

**`PUT /api/mis-sitios/{id}` (`ActualizarMiSitioOsmDTO`):**
```json
{
  "estado": "HABITUAL",
  "notaPrivada": "Horario ampliado los sábados"
}
```
- `estado`: obligatorio (`"FAVORITO" | "HABITUAL" | "PENDIENTE"`).
- `notaPrivada`: opcional, máximo `1000` caracteres. **Si se omite en el JSON, llega `null` o llega en blanco, borra la nota privada previa** (se guarda `null` en BD).

#### 3. Forma exacta de la respuesta (`MiSitioOsmDTO`)

```json
{
  "id": 7,
  "tipoReferencia": "OSM",
  "verificado": true,
  "marca": null,
  "osmTipo": "WAY",
  "osmId": 123456789,
  "avisoId": null,
  "estadoAviso": null,
  "estado": "FAVORITO",
  "notaPrivada": "Pistas cubiertas y buen vestuario",
  "nombre": "Club Padel Turia",
  "latitud": 39.4699,
  "longitud": -0.3763,
  "direccion": "Calle Mayor 12, Valencia",
  "actividades": ["PADEL", "POLIDEPORTIVO"],
  "acceso": "private",
  "referenciaObsoleta": false,
  "motivoObsolescencia": null,
  "fechaActualizacionOsm": "2026-12-07T01:55:12",
  "fechaCreacion": "2026-12-07T01:55:12"
}
```
- Si se guardó desde un aviso: `tipoReferencia = "AVISO_SIN_VERIFICAR"`, `verificado = false`, `marca = "Sin verificar"`, `osmTipo = null`, `osmId = null`, `avisoId = <id>`.
- **Referencia obsoleta (`POST /api/mis-sitios/{id}/refrescar`):** si OSM retiró el sitio (404), Overpass no responde (503) o el aviso fue rechazado/retirado, el servidor **conserva la última instantánea conocida**, activa `referenciaObsoleta = true` con `motivoObsolescencia` y permite seguir consultándolo y borrándolo con `DELETE`.

#### 4. Errores (`ProblemDetail` RFC 7807)

| Código HTTP | `type` | Motivo |
|---|---|---|
| `400 Bad Request` | `urn:problem-type:validacion-datos` / `argumento-invalido` | `osmTipo`/`osmId`/`avisoId`/`estado` nulos, inválidos o mezclados, `osmId <= 0`, `notaPrivada > 1000`, `sort` no permitido o JSON ilegible. |
| `401 Unauthorized` | (Spring Security EntryPoint) | Petición sin sesión autenticada. |
| `403 Forbidden` | `urn:problem-type:operacion-no-permitida` | El registro `id` pertenece a otro usuario (ni se lee ni se modifica ni se borra ni se refresca), o falta/es inválido el token CSRF. |
| `404 Not Found` | `urn:problem-type:recurso-no-encontrado` | El `id` en `/api/mis-sitios/{id}` no existe, o en `POST` el objeto `(osmTipo, osmId)` o `avisoId` no existe. |
| `409 Conflict` | `urn:problem-type:recurso-duplicado` | El usuario ya tiene guardado `(osmTipo, osmId)` o `avisoId`. |
| `429 Too Many Requests` | `urn:problem-type:demasiadas-peticiones` | El usuario superó el límite de peticiones sobre `/api/mis-sitios` antes de alcanzar Overpass (incluye cabecera `Retry-After`). |
| `503 Service Unavailable` | `urn:problem-type:servicio-externo-no-disponible` | Overpass API no respondió, agotó el tiempo de espera o devolvió error HTTP al verificar el sitio en `POST`. |

### Contrato cerrado de «Avisos de sitios sin verificar» (`/api/avisos-sitios` y `/api/admin/avisos-sitios`) — 8.M4

Implementado en backend con la migración `V8__avisos_sitios_sin_verificar.sql` (tablas `avisos_sitios`, `reportes_abuso_aviso` y extensión de `mis_sitios_osm`). Los avisos tienen identidad y ciclo de vida propios, **nunca** se mezclan en `GET /api/explorar/lugares` ni inventan un `osmId` ficticio.

#### 1. Rutas públicas y de usuario (`/api/avisos-sitios`)

| Método y ruta | Acceso | Parámetros / Entrada | Respuesta éxito | Errores posibles (`ProblemDetail`) |
|---|---|---|---|---|
| `GET /api/avisos-sitios` | Público (`permitAll`) | `lat` (`Double`), `lon` (`Double`), `radioKm` (`0..20.0`, def. `5.0`), `actividad` (`String`), `page`, `size`, `sort` | `200 OK` (`PaginaResponse<AvisoSitioPublicoDTO>`) | `400` (`lat`/`lon` incompletos, coordenadas fuera de rango, `actividad` no admitida o `sort` inválido) |
| `GET /api/avisos-sitios/{id}` | Público (`permitAll`) | Path: `id` numérico | `200 OK` (`AvisoSitioPublicoDTO`) | `404` (no existe o fue `RECHAZADO`) |
| `GET /api/avisos-sitios/mios` | Autenticado | `page`, `size`, `sort` | `200 OK` (`PaginaResponse<MiAvisoSitioDTO>`) | `401` |
| `POST /api/avisos-sitios` | Autenticado + CSRF | `CrearAvisoSitioDTO` JSON | `201 Created` (`MiAvisoSitioDTO`) | `400` (campos/coordenadas/actividad inválidos), `401`, `409` (aviso duplicado <= 100 m), `429` (frecuencia o máx. avisos abiertos) |
| `DELETE /api/avisos-sitios/{id}` | Autor + CSRF | Path: `id` numérico | `204 No Content` | `400` (ya moderado/en revisión), `401`, `403` (no es autor), `404` |
| `POST /api/avisos-sitios/{id}/reportar` | Autenticado + CSRF | `ReportarAbusoAvisoDTO` (`motivo` 5..300) | `201 Created` | `400` (aviso cerrado o motivo inválido), `401`, `404`, `409` (ya reportado por este usuario), `429` |

- **Campos mínimos de entrada (`CrearAvisoSitioDTO`):** `nombre` (3..120), `actividad` (mismos códigos estables de `/api/explorar` excepto `TODOS`/`JUEGOS_MESA`), `latitud` (-90..90), `longitud` (-180..180); opcionales: `direccionAproximada` (max 255) y `notaAutor` (max 500, **privada para moderación**).
- **Respuesta pública (`AvisoSitioPublicoDTO`):** siempre incluye `tipoOrigen: "AVISO_SIN_VERIFICAR"`, `marca: "Sin verificar"` (en `SIN_VERIFICAR` / `EN_REVISION`), `verificado: false` y `osmResueltoTipo`/`osmResueltoId` nulos mientras no exista resolución OSM. **Nunca** expone `autorUsername` ni `notaAutor`.
- **Límites de abuso:** máximo `5` avisos en `600` segundos por usuario (`429` con `Retry-After`), máximo `5` avisos abiertos simultáneos (`SIN_VERIFICAR` o `EN_REVISION`) por usuario (`429`), detección automática de duplicado en `<= 100 m` por actividad o nombre normalizado (`409`), y máximo `10` reportes de abuso cada `600` segundos (`429`, único por usuario y aviso).

#### 2. Rutas de moderación (`/api/admin/avisos-sitios`) — Solo `ADMIN`

| Método y ruta | Parámetros / Entrada | Respuesta éxito | Comportamiento y reglas |
|---|---|---|---|
| `GET /api/admin/avisos-sitios` | `estado`, `soloReportados` (`boolean`), `page`, `size`, `sort` | `200 OK` (`PaginaResponse<AvisoSitioAdminDTO>`) | Expone `autorUsername`, `notaAutor`, `moderadoPorUsername`, `comentarioModeracion`, `totalReportesAbuso`. |
| `GET /api/admin/avisos-sitios/{id}` | Path: `id` numérico | `200 OK` (`AvisoSitioAdminDTO`) | Incluye avisos rechazados y duplicados. |
| `PUT /api/admin/avisos-sitios/{id}/moderar` | `ModerarAvisoSitioDTO` JSON | `200 OK` (`AvisoSitioAdminDTO`) | Acciones: `EN_REVISION` (admite `notaOsmUrl`, sigue «Sin verificar»), `APROBAR` (exige `osmTipo`+`osmId` verificados en Overpass, pasa a `RESUELTO` y enlaza guardados en `mis_sitios_osm` sin sobrescribir conflictos), `RECHAZAR` (exige `comentarioModeracion`, retira de lista pública, conserva registro interno y marca guardados con `referenciaObsoleta = true`) y `MARCAR_DUPLICADO` (exige `avisoDuplicadoDeId` o `osmTipo`+`osmId`, pasa a `DUPLICADO` y fusiona guardados sin pérdida). |

**Contratos siguientes, pendientes de implementación y revisión antes de crear tablas:**

| Recurso | Entrada y salida previstas | Invariantes que deberán probarse |
|---|---|---|
| Mi sitio OSM | Entrada: `osmTipo`, `osmId`, estado personal y nota privada opcional. Salida: ID propio, referencia, estado, instantánea mínima y fecha de actualización. | Usuario obtenido de la sesión; unicidad `(usuario, osmTipo, osmId)` en base de datos; propiedad comprobada en servicio. La instantánea procede del servidor y se marca obsoleta si OSM no responde. |
| Aviso de sitio ausente | Entrada: nombre, actividad y punto confirmado. Salida pública: ID propio, estado `SIN_VERIFICAR` o `EN_REVISION`, sin identidad ni nota privada del autor. Administración: `RESUELTO` o `RECHAZADO` con trazabilidad. | No inventar un `osmId`, no crear automáticamente objetos o notas OSM, limitar abusos y duplicados; resolver sin perder guardados. |
| Actividad | Una entrada con modalidad, estado y referencias opcionales a rutina y sitio verificado; una visita sin rutina sigue siendo una actividad. | Guardar un sitio no crea actividad. Una sesión con rutina y sitio se cuenta una vez. Solo actividades completadas entran en estadísticas; reintentos y correcciones no duplican resultados. |
| Catálogo de actividades | Código estable de actividad y etiquetas visibles separadas de las etiquetas OSM concretas. | Mantener gimnasios, calistenia y piscinas; añadir ping-pong, pádel y tenis. Skate y escalada solo con resultados de la zona. No presentar tiendas o arcades como juegos de mesa. |

**Decisiones aún necesarias:** al resolver un aviso que el usuario y el objeto OSM ya tienen guardados, conservar ambos estados y notas hasta definir una combinación automática sin pérdida. Antes de escribir actividades nuevas, definir convivencia con `HistorialEntrenamientos` para que historial y estadísticas no sumen dos registros de una sesión. Los contratos de petición/respuesta y las migraciones de estas funciones se desarrollarán en sus bloques funcionales; esta primera entrega solo altera la identidad y la presentación de Explorar.

**Decisión de Manuel sobre el legado:** conservar las tablas actuales de centros y lugares base y de usuario en **modo lectura** mientras se inventarían datos, valoraciones y enlaces. No se migran ni borran en esta propuesta. La eventual migración de referencias OSM exige ensayo reversible, informe de excepciones y aprobación expresa. Las pantallas y rutas antiguas también permanecen temporalmente para enlaces existentes.

### Identificadores públicos

Manuel quiere estudiar **UUID** para enlaces públicos y futuros clientes sin exponer IDs internos consecutivos. El diseño deberá decidir si se añade un identificador público estable a entidades existentes o si se cambian claves internas; no se asume una migración global. Un UUID no concede permiso: cada lectura y escritura privada comprueba autorización en backend. Los detalles legados requieren resolver tipo de origen e ID antes de generar un enlace nuevo.

## 6. Límites y riesgos

- **Nominatim público:** máximo absoluto de 1 petición/s para toda la aplicación, identificación por `User-Agent` o `Referer`, atribución visible, caché y posibilidad de cambiar de proveedor. Sin autocompletado mientras se escribe ni consultas sistemáticas de POI. El proxy backend existente es el lugar para aplicar límites globales; confirmar su comportamiento al ampliar el flujo. [Política oficial](https://operations.osmfoundation.org/policies/nominatim/).
- **Overpass público:** usar consultas acotadas, caché, límites de frecuencia y degradación cuando falle; no depender de la instancia pública como backend sin revisar capacidad. La medición 8.M1 es una muestra de dos zonas y no garantiza cobertura ni disponibilidad en otras búsquedas. [Manual de Overpass](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html).
- **Datos OSM:** objetos incompletos, etiquetas inconsistentes, cambios o borrados. Mostrar fuente y atribución, revisar la licencia ODbL para los datos almacenados y manejar «sin resultados». No convertir tiendas de juegos en instalaciones deportivas sin validación.
- **Avisos OSM:** la publicación automática de objetos cartográficos no forma parte del flujo. La política de [ediciones automatizadas](https://wiki.openstreetmap.org/wiki/Mechanical_Edit_Policy) exige cautela y revisión; la [API de notas](https://wiki.openstreetmap.org/wiki/Api06) advierte contra la generación masiva por scripts o agentes. Un aviso visible en Digital-Fit sigue sin verificar aunque se haya enviado una nota a OSM. Controlar abusos, datos falsos, duplicados y exposición de datos personales.
- **Privacidad y seguridad social:** cuenta privada por defecto, preferencia general y decisión por contenido. Si el usuario activa compartir actividad con amigos, puede incluir estadísticas y sitio; cada entrada puede ocultarse. Perfil público configurable por campo; correo y datos de cuenta nunca públicos. Sugerencias por ubicación aproximada solo con consentimiento explícito, sin mostrar distancias. Los enlaces externos son accesibles a quien los posea y revocables; bloqueo impide búsqueda, contacto y acceso a contenido de amigos, y se revisan interacciones previas. Comprobar permisos de lectura y escritura en servidor, no solo guards.
- **Ubicación:** pedir permiso al pulsar «Ver sitios cercanos», ofrecer búsqueda manual y no registrar coordenadas precisas ni asociarlas a cuentas innecesariamente. Acotar su vida en cachés y logs. Evitar que los sitios habituales compartidos revelen rutinas de ubicación sin una elección informada.
- **Autenticación actual y futura:** el código actual usa sesión de servidor con cookie `HttpOnly`, `SameSite=Lax` y protección CSRF; no usa JWT/refresh tokens. Manuel quiere permanencia de sesión, listado y cierre por dispositivo, recuperación de contraseña, correo verificado y segundo factor obligatorio para todos, inicialmente app autenticadora y códigos de recuperación. Web y móvil propios están previstos; API de terceros solo ante una necesidad concreta, con permisos explícitos y revocables. **No se decide aquí cambiar a tokens:** comparar modelos y amenazas antes de alterar autenticación, cierre de sesión o CSRF. Ver [OWASP: sesiones](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) y [OWASP: autorización](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
- **Derechos sobre datos:** exportación, eliminación selectiva y borrado de cuenta. Para retos públicos, Manuel prefiere conservar resultados anónimos tras el borrado; antes de implementar hay que comprobar que los datos retenidos no permitan reidentificar a la persona y definir reglas de conservación y auditoría.
- **Disponibilidad y reservas:** OSM puede aportar horarios o un enlace, pero las plazas en tiempo real y reservas dentro de la app requieren un proveedor/integración verificable. Primera etapa: enlace al sistema oficial cuando exista; no prometer disponibilidad en vivo si no hay contrato de datos.
- **SEO y prerender:** [`app.routes.server.ts`](../Frontend/digital-fit-frontend/src/app/app.routes.server.ts) genera `/inicio`, `/login` y `/register`; [`sitemap.xml`](../Frontend/digital-fit-frontend/public/sitemap.xml) lista esas tres. Las nuevas vistas privadas no deben entrar en sitemap ni hacerse indexables. Revisar el comodín y los alias para no perjudicar las páginas públicas.
- **i18n:** las cuatro lenguas existentes son español, valenciano (`ca`), inglés y francés. Traducir nombres de navegación, estados, filtros y errores; conservar nombres propios OSM. Revisar foco, contraste, teclado y movimiento reducido en ambas disposiciones.
- **E2E:** existe la suite [`e2e/`](../e2e/) con rutas actuales; inventariar pruebas y enlaces antes de sustituir rutas, actualizar recorridos y comprobar alias mientras estén activos.
- **Publicación y revisión:** Manuel quiere una salida pública conjunta, precedida por pruebas con él y dos o tres personas nuevas, auditoría de código, pruebas de permisos, privacidad y recuperación, y una revisión externa si se organiza. La skill `codex-security:deep-security-scan` está disponible para una auditoría posterior; **no se ha ejecutado**. Ningún hallazgo se declara resuelto sin comprobar la corrección.
- **Límites conocidos del módulo de avisos (revisión de Codex, 2026-12-11):** (1) el máximo de avisos abiertos y la detección de duplicados cercanos comprueban y luego insertan sin bloqueo, así que dos altas simultáneas del mismo usuario pueden superar el tope por poco; el limitador por usuario lo acota y la instancia es única. (2) `V8` encadena `ON DELETE CASCADE` en los avisos del autor con `ON DELETE SET NULL` en `mis_sitios_osm.aviso_sitio_id` y un `CHECK` que exige otra referencia: borrar un usuario cuyo aviso guardó otra persona fallaría. Hoy no existe borrado de cuenta; debe resolverse en 8.S2 (por ejemplo anonimizando el autor en lugar de borrar el aviso). (3) Guardar un aviso mientras se modera puede quedar asociado a un aviso ya cerrado. Corregidos en el mismo cambio: refrescar relee el sitio tras la llamada externa para no pisar cambios del usuario, y el limitador purga claves inactivas.

### Nombres de los sitios e instalaciones propias (2026-12-23)

- Un elemento de OpenStreetMap sin `name` se muestra como su tipo («Zona de calistenia», «Pista de tenis»…) más el parque que lo contiene o la calle a menos de 60 m. Las calles se piden en una segunda consulta, solo para los sitios que se devuelven, y se guardan en memoria. Si falla, queda el tipo.
- `V10` añade instalaciones deportivas municipales de València como lugares públicos base. Es una copia fija: si el Ajuntament cambia sus datos, no se actualiza sola.

## 7. Plan propuesto y comprobación

La aprobación de esta arquitectura precede a cualquier implementación. Cada paso se divide en cambios pequeños y comprobables, aunque la publicación al público se haga al completar el rediseño. La lógica del mapa y del backend se explica a Manuel en modo guiado según `AGENTS.md`. Para trabajo complejo o repetitivo, Codex prepara un prompt cerrado y Manuel decide si lo pasa a Antigravity; el prompt debe fijar archivos, contrato, límites y verificaciones. «Responsable» indica coordinación, no permiso para ejecutar fases automáticamente. **La documentación se incorpora a PR funcionales; no se abren commits ni PR solo de documentación.**

| Paso | Responsable | Entrega | Criterio de comprobación |
|---|---|---|---|
| **8.M1** | Manuel decide; Antigravity apoya medición | Conteos por etiqueta en Valencia y Xàtiva, más revisión de muestras. | Medición, revisión y decisión de ampliación gradual completadas el 2026-11-29. |
| **8.1** | Manuel decide; Codex estructura | Aprobar mapa de rutas, recorridos, permisos y tres prototipos de navegación. | Tabla de 25 entradas y comodín revisados; elegir una navegación tras verla en móvil/escritorio y resolver colisiones de IDs. |
| **8.S1** | Manuel decide; Codex analiza; Antigravity si se encarga implementación | Modelo de amenazas y decisión sobre sesión actual, móvil, API externa e identificadores públicos. | Comparativa documentada; pruebas de revocación, CSRF y permisos definidas antes de modificar autenticación. |
| **8.2** | Claude (frontend), guiado o por encargo de Manuel | Navegación de cinco vistas, Dashboard breve, Perfil estructural y guía inicial opcional. | Escritorio/móvil, teclado, guards, enlaces directos y guía saltable/recuperable; rutas públicas intactas. |
| **8.M2** | Manuel + Antigravity (backend), en modo guiado | Contratos de sitio OSM, aviso sin verificar, «Mis sitios», actividad vinculada y catálogo de actividades. | DTOs, estados, ciclo de revisión, propiedad, node/way/relation, duplicados y no doble conteo definidos antes del código. |
| **8.M3** | Antigravity (backend), guiado con Manuel | Búsqueda por zona, filtros y caché Overpass; geocodificación con límite global. | Tests de etiquetas, límites, fallo externo y respuestas vacías; cumplimiento de políticas revisado. |
| **8.M4** | Antigravity (backend), guiado con Manuel | Guardar/listar/quitar «Mis sitios» y moderar avisos sin verificar. | Tests de propiedad, abuso, duplicados, resolución y referencia obsoleta; avisos no se confunden con objetos OSM. |
| **8.M5** | Claude (frontend), lógica de mapa guiada con Manuel | Explorar/Añadir, «Mis sitios», visitas y avisos conectados. | Permiso concedido/denegado, búsqueda manual, restauración de filtros y posición, aviso falso/duplicado, móvil y teclado. |
| **8.M6** | Manuel decide; Antigravity prepara | Inventario y archivo legible de centros/lugares actuales, con posible ensayo reversible de migración posterior. | Datos, valoraciones, IDs y enlaces conservados; ninguna eliminación o migración definitiva sin nueva decisión. |
| **8.3** | Claude (frontend), Antigravity para API; Manuel guía lógica | Entrenar, sesiones libres, categorías de actividad e historial común. | Continuar/incompleta/descartar, distintas actividades, correcciones y vínculo a sitio sin doble conteo probados. |
| **8.4** | Claude (frontend), Antigravity para API | Progreso: lista/calendario, estadísticas, metas y retos individuales/públicos. | Varias actividades por día, recálculo de metas, resultados declarados/calculados y clasificación opcional comprobados. |
| **8.S2** | Manuel decide; Antigravity para backend, Claude para interfaz | Seguridad de cuentas y datos: correo, recuperación, segundo factor, sesiones, exportación y borrado. | Pruebas de acceso, revocación, recuperación, bloqueo, privacidad por defecto y borrado sin reidentificación. |
| **8.5** | Claude (frontend), Manuel revisa | Diseño visual completo y temas claro/oscuro sobre recorridos estabilizados. | Móvil/escritorio, contraste, foco, movimiento reducido, cuatro idiomas y pruebas con dos o tres personas nuevas. |
| **8.6** | Claude (frontend), Antigravity para API; Manuel decide | Social al final: amigos, compartir, retos entre amigos y bloqueo. | Visibilidad por campo/contenido, enlaces revocables, ubicación opcional y permisos de bloqueo probados. |
| **8.S3** | Codex revisa; Manuel organiza revisión externa | Auditoría de seguridad y corrección de hallazgos verificables. | Escaneo de código/dependencias, pruebas de permisos y privacidad, regresión tras correcciones y revisión externa si se realiza. |
| **8.7** | Claude (frontend), Antigravity (backend), Manuel valida | Compatibilidad de rutas, SEO, E2E, documentación y publicación conjunta. | Build, tests pertinentes, sitemap/prerender, datos legados, enlaces entrantes y recorrido real verificados; aprobación de Manuel antes de publicar. |

Dependencias: 8.M1 alimenta 8.M2 y los filtros de 8.M3; 8.S1 precede a cualquier cambio de autenticación o de claves; 8.M2 precede a 8.M3/8.M4; 8.M3 y 8.M4 preceden a 8.M5. El archivo legado 8.M6 precede a retirar pantallas antiguas. 8.6 se inicia después de estabilizar estructura, funciones y diseño. 8.S3 y las pruebas de personas nuevas preceden a 8.7.

## 8. Decisiones pendientes de validación, sin reabrir el cuestionario

| Tema | Estado y siguiente comprobación |
|---|---|
| Cobertura OSM | 8.M1 completada: ampliación gradual, sin filtro de juegos de mesa. Implementación de filtros pendiente de 8.M2 y 8.M3. |
| Navegación | Manuel pidió comparar tres estructuras visuales; ninguna está elegida. |
| Avisos de sitios | Contrato cerrado e implementado en `8.M4` (`V8__avisos_sitios_sin_verificar.sql`, límites de abuso, reportes, duplicados y moderación). Pendiente integración visual en `8.M5` (Claude). |
| Identificadores | Diseñar UUID público o migración interna a partir de casos reales y compatibilidad con rutas legadas. |
| Autenticación | Estudiar si web/móvil necesitan sesiones, tokens o modelos distintos. No se presupone refresh token. |
| Retos y puntos | Concretar reglas al corregir actividades, anonimización al borrar cuenta y elegibilidad de clasificaciones. |
| Datos legados | Inventariar relaciones y mantener modo lectura; ninguna eliminación aprobada. |
| Auditoría externa | Manuel la desea antes de publicar; alcance y disponibilidad aún sin confirmar. |

**Punto de parada actual:** `8.M1`, `8.M3` (`/api/explorar`) y `8.M4` (`/api/mis-sitios`, `/api/avisos-sitios`, `/api/admin/avisos-sitios` y límites por usuario) completados en el backend. Queda libre el relevo **`8.M5`** en `docs/HANDOFF.md` para que Claude conecte Explorar, «Mis sitios» y los avisos «Sin verificar» en el frontend.
