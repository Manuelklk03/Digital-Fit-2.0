import type { Categoria, Nivel, TipoUbicacionHistorial } from '../models/entrenamiento';
import type { TipoLugar } from '../models/lugar';
import type { CategoriaValoracion, TipoValoracion } from '../models/progreso';

export type Idioma = 'es' | 'ca' | 'en' | 'fr';

export interface InfoIdioma {
  codigo: Idioma;
  etiqueta: string;
  abreviatura: string;
  bandera: string;
}

export const IDIOMAS_DISPONIBLES: readonly InfoIdioma[] = [
  { codigo: 'es', etiqueta: 'Español', abreviatura: 'ES', bandera: '🇪🇸' },
  { codigo: 'ca', etiqueta: 'Valencià', abreviatura: 'VA', bandera: '🦇' },
  { codigo: 'en', etiqueta: 'English', abreviatura: 'EN', bandera: '🇬🇧' },
  { codigo: 'fr', etiqueta: 'Français', abreviatura: 'FR', bandera: '🇫🇷' },
];

export interface DiccionarioTraduccion {
  nav: {
    inicio: string;
    dashboard: string;
    explorar: string;
    entrenar: string;
    misEntrenamientos: string;
    misCentros: string;
    misLugares: string;
    progreso: string;
    perfil: string;
    crearAdmin: string;
  };
  header: {
    menu: string;
    sesionNoIniciada: string;
    accedeParaContinuar: string;
    entrar: string;
    salir: string;
    cambiarIdioma: string;
    idiomaSeleccionado: string;
  };
  footer: {
    descripcion: string;
    navegacion: string;
    proyecto: string;
    codigoFuente: string;
    datosMapa: string;
    creditoProyecto: string;
  };
  seo: {
    inicio: { titulo: string; descripcion: string };
    login: { titulo: string; descripcion: string };
    registro: { titulo: string; descripcion: string };
  };
  migas: {
    etiqueta: string;
    inicio: string;
    entrenamientos: string;
    comunidad: string;
    historial: string;
    misEntrenamientos: string;
    centros: string;
    lugares: string;
    misCentros: string;
    misLugares: string;
    progreso: string;
    valoraciones: string;
    crearAdmin: string;
    detalle: string;
    login: string;
    registro: string;
    noEncontrado: string;
  };
  inicio: {
    badge: string;
    heroTitulo: string;
    heroSubtitulo: string;
    ctaEmpezar: string;
    ctaExplorar: string;
    metricasRutinas: string;
    metricasInstalaciones: string;
    metricasEnVivo: string;
    metricasCodigoLibre: string;
    seccionAsistenteTitulo: string;
    seccionAsistenteDesc: string;
    ejercicioActual: string;
    serie: string;
    peso: string;
    reps: string;
    completarSerie: string;
    descansoEnCurso: string;
    segundos: string;
    seccionRadarTitulo: string;
    seccionRadarDesc: string;
    distanciaHaversine: string;
    ctaVerMapa: string;
    seccionComunidadTitulo: string;
    seccionComunidadDesc: string;
    ctaUnirse: string;
    instalacionGimnasio: string;
    instalacionCalistenia: string;
    instalacionPiscina: string;
    instalacionPolideportivo: string;
    tarjeta1Titulo: string;
    tarjeta1Desc: string;
    tarjeta2Titulo: string;
    tarjeta2Desc: string;
    tarjeta3Titulo: string;
    tarjeta3Desc: string;
    ctaFinalTitulo: string;
    ctaFinalDesc: string;
  };
  comun: {
    cargando: string;
    error: string;
    volver: string;
    guardar: string;
    cancelar: string;
    errorNoEncontrado: string;
    errorSinPermiso: string;
    errorConexion: string;
    gratis: string;
    precioNoIndicado: string;
    precioMensualUnidad: string;
  };
  auth: {
    loginBadge: string;
    loginTitulo: string;
    loginSubtitulo: string;
    usuarioLabel: string;
    usuarioPlaceholder: string;
    contrasenaLabel: string;
    contrasenaPlaceholder: string;
    botonEntrar: string;
    botonEntrando: string;
    sinCuenta: string;
    enlaceRegistro: string;
    demoTitulo: string;
    demoUsuario: string;
    demoAdmin: string;
    demoClickLlenar: string;
    errorCamposObligatorios: string;
    errorCredenciales: string;
    errorDemasiadosIntentos: string;
    errorInesperado: string;
    errorSesion: string;
    exitoLogin: string;
    registroBadge: string;
    registroTitulo: string;
    registroSubtitulo: string;
    emailLabel: string;
    emailPlaceholder: string;
    botonRegistrar: string;
    botonRegistrando: string;
    conCuenta: string;
    enlaceLogin: string;
    errorEmailInvalido: string;
    errorContrasenaCorta: string;
    errorRegistro: string;
    exitoRegistro: string;
  };
  admin: {
    badge: string;
    titulo: string;
    subtitulo: string;
    formTitulo: string;
    crear: string;
    creando: string;
    exito: string;
    error: string;
    errorUsuario: string;
    emailPlaceholder: string;
    ayudaContrasena: string;
  };
  dashboard: {
    titulo: string;
    accionesTitulo: string;
    accionesNav: string;
    explorarTitulo: string;
    explorarDescripcion: string;
    progresoTitulo: string;
    progresoDescripcion: string;
    entrenamientosTitulo: string;
    entrenamientosDescripcion: string;
    actividadTitulo: string;
    actividadDescripcion: string;
    cargando: string;
    error: string;
    reintentar: string;
    vacio: string;
    entrenamientosCompletados: string;
    minutosEntrenados: string;
    verEstadisticas: string;
    continuarTitulo: string;
    continuarDescripcion: string;
    continuarNav: string;
    misEntrenamientos: string;
    historial: string;
  };
  guia: {
    titulo: string;
    descripcion: string;
    navegacion: string;
    explorar: string;
    rutina: string;
    progreso: string;
    omitir: string;
    mostrar: string;
    recuperable: string;
    perfilTitulo: string;
    perfilDescripcion: string;
    perfilBoton: string;
  };
  noEncontrado: {
    titulo: string;
    descripcion: string;
    volver: string;
  };
  vistas: {
    entrenar: {
      titulo: string;
      descripcion: string;
      navegacion: string;
      base: string;
      baseDescripcion: string;
      propios: string;
      propiosDescripcion: string;
      comunidad: string;
      comunidadDescripcion: string;
    };
    progreso: {
      titulo: string;
      descripcion: string;
      resumen: string;
      cargando: string;
      error: string;
      reintentar: string;
      vacio: string;
      sesiones: string;
      minutos: string;
      navegacion: string;
      historial: string;
      historialDescripcion: string;
      estadisticas: string;
      estadisticasDescripcion: string;
      valoraciones: string;
      valoracionesDescripcion: string;
    };
    perfil: {
      titulo: string;
      descripcion: string;
      cuenta: string;
      cargando: string;
      error: string;
      reintentar: string;
      usuario: string;
      correo: string;
      idioma: string;
    };
  };
  actividades: {
    todas: string;
    gimnasio: string;
    calistenia: string;
    polideportivo: string;
    piscina: string;
    pingPong: string;
    padel: string;
    tenis: string;
    skate: string;
    escalada: string;
    otro: string;
    filtroAria: string;
  };
  misSitios: {
    guardar: string;
    guardando: string;
    guardado: string;
    iniciaSesion: string;
    ok: string;
    yaGuardado: string;
    errorGenerico: string;
    errorLimite: string;
    errorOsm: string;
    errorNoExiste: string;
  };
  entrenamientos: DiccionarioEntrenamientos;
  lugares: DiccionarioLugares;
  progreso: DiccionarioProgreso;
}

/** Textos del recorrido de entrenamientos (catálogo, mis entrenamientos, comunidad, historial y detalles). */
export interface DiccionarioEntrenamientos {
  categorias: Record<Categoria, string>;
  niveles: Record<Nivel, string>;
  minutos: string;
  campoNombre: string;
  campoCategoria: string;
  campoNivel: string;
  campoDuracion: string;
  campoDescripcion: string;
  filtrarPor: string;
  filtroDuracionMax: string;
  valorFiltro: string;
  nombrePlaceholder: string;
  seleccionar: string;
  botonBuscar: string;
  botonLimpiar: string;
  anadirAMis: string;
  editar: string;
  borrar: string;
  nuevo: string;
  cerrarFormulario: string;
  crear: string;
  guardarCambios: string;
  cancelarEdicion: string;
  guardando: string;
  errorNombre: string;
  errorDescripcion: string;
  errorDuracion: string;
  total: string;
  cargandoListado: string;
  errorCarga: string;
  reintentar: string;
  vacioFiltro: string;
  paginacion: string;
  paginaAnterior: string;
  paginaSiguiente: string;
  pagina: string;
  de: string;
  confirmarBorrado: string;
  exitoAnadido: string;
  errorAnadir: string;
  exitoCreado: string;
  exitoActualizado: string;
  exitoBorrado: string;
  errorGuardar: string;
  errorBorrar: string;
  volverListado: string;
  sinDescripcion: string;
  catalogo: {
    badge: string;
    titulo: string;
    subtitulo: string;
    vacio: string;
    formCrear: string;
    formEditar: string;
  };
  mis: {
    badge: string;
    titulo: string;
    subtitulo: string;
    vacio: string;
    irCatalogo: string;
    formCrear: string;
    marcarRealizado: string;
    exitoRealizado: string;
    errorRealizado: string;
    verHistorial: string;
  };
  comunidad: {
    badge: string;
    titulo: string;
    subtitulo: string;
    vacio: string;
    formCrear: string;
    formEditar: string;
    publicar: string;
    tuyo: string;
    autor: string;
    publicado: string;
  };
  historial: {
    badge: string;
    titulo: string;
    subtitulo: string;
    vacio: string;
    formCrear: string;
    campoEntrenamiento: string;
    campoUbicacion: string;
    campoFecha: string;
    campoNotas: string;
    notasPlaceholder: string;
    seleccionaEntrenamiento: string;
    sinUbicacion: string;
    grupoBase: string;
    grupoMios: string;
    grupoLugaresBase: string;
    grupoMisLugares: string;
    grupoCentrosBase: string;
    grupoMisCentros: string;
    guardarRegistro: string;
    errorEntrenamiento: string;
    errorFecha: string;
    exitoRegistro: string;
    errorRegistro: string;
    exitoBorrado: string;
    errorBorrar: string;
    confirmarBorrado: string;
    tipoBase: string;
    tipoMio: string;
    tiposUbicacion: Record<TipoUbicacionHistorial, string>;
    sinNotas: string;
    tipoEntrenamiento: string;
    tipoUbicacion: string;
    tituloDetalle: string;
    buscarEtiqueta: string;
    buscarPlaceholder: string;
    vacioBusqueda: string;
  };
}

/** Textos de una pantalla de centros o lugares (catálogo base o propios). */
export interface SeccionLugares {
  badge: string;
  titulo: string;
  subtitulo: string;
  vacio: string;
  formCrear: string;
  formEditar: string;
  anadirAMis: string;
  irCatalogo: string;
  detalle: string;
}

/** Textos del recorrido de lugares (centros privados, lugares públicos y selector de mapa). */
export interface DiccionarioLugares {
  tipos: Record<TipoLugar, string>;
  campoNombre: string;
  campoDireccion: string;
  campoTelefono: string;
  campoHorario: string;
  campoPrecio: string;
  campoTipo: string;
  campoDescripcion: string;
  campoUbicacion: string;
  filtroPrecioMax: string;
  nombrePlaceholder: string;
  direccionPlaceholder: string;
  precioPlaceholder: string;
  porMes: string;
  noDisponible: string;
  sinPrecio: string;
  sinDescripcion: string;
  sinUbicacion: string;
  errorNombre: string;
  errorDireccion: string;
  errorPrecio: string;
  errorDescripcion: string;
  errorUbicacion: string;
  ayudaUbicacion: string;
  autocompletando: string;
  autocompletadoOk: string;
  autocompletadoSinDatos: string;
  autocompletadoError: string;
  confirmarBorrado: string;
  exitoAnadido: string;
  errorAnadir: string;
  exitoCreado: string;
  exitoActualizado: string;
  exitoBorrado: string;
  errorGuardar: string;
  errorBorrar: string;
  volverListado: string;
  vacioFiltro: string;
  guardar: string;
  mapa: {
    region: string;
    regionVista: string;
    buscarEtiqueta: string;
    buscarPlaceholder: string;
    buscar: string;
    buscando: string;
    volverValencia: string;
    irMarcador: string;
    escribeDireccion: string;
    fueraDeZona: string;
    noEncontrado: string;
    cerrarMensaje: string;
  };
  centrosBase: SeccionLugares;
  lugaresBase: SeccionLugares;
  misCentros: SeccionLugares;
  misLugares: SeccionLugares;
}

/** Textos del recorrido de progreso (estadísticas y valoraciones). */
export interface DiccionarioProgreso {
  tiposValoracion: Record<TipoValoracion, string>;
  categorias: Record<CategoriaValoracion, string>;
  estadisticas: {
    badge: string;
    titulo: string;
    subtitulo: string;
    entrenamientos: string;
    minutos: string;
    promedio: string;
    centros: string;
    lugares: string;
    masRealizado: string;
    minutosAbrev: string;
    sinDatos: string;
    vacio: string;
    irHistorial: string;
    irValoraciones: string;
    errorCarga: string;
  };
  valoraciones: {
    badge: string;
    titulo: string;
    subtitulo: string;
    nueva: string;
    formCrear: string;
    formEditar: string;
    campoCategoria: string;
    campoContenido: string;
    seleccionaContenido: string;
    campoPuntuacion: string;
    campoComentario: string;
    comentarioPlaceholder: string;
    deCinco: string;
    puntuaciones: [string, string, string, string, string];
    errorContenido: string;
    errorComentario: string;
    errorOpciones: string;
    guardar: string;
    exitoGuardada: string;
    errorGuardar: string;
    confirmarBorrado: string;
    exitoBorrada: string;
    errorBorrar: string;
    mias: string;
    comunidad: string;
    vacioMias: string;
    vacioComunidad: string;
    todas: string;
    filtrarCategoria: string;
    sinNombre: string;
    autor: string;
    tuya: string;
  };
}
