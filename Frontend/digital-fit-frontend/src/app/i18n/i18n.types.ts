import type { Categoria, Nivel, TipoUbicacionHistorial } from '../models/entrenamiento';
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
    misSitios: string;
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
    cambiarTema: string;
    temaSistema: string;
    temaClaro: string;
    temaOscuro: string;
    idiomaSeleccionado: string;
  };
  footer: {
    descripcion: string;
    navegacion: string;
    proyecto: string;
    codigoFuente: string;
    datosMapa: string;
  };
  seo: {
    inicio: { titulo: string; descripcion: string };
    login: { titulo: string; descripcion: string };
    registro: { titulo: string; descripcion: string };
    privacidad: { titulo: string; descripcion: string };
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
    misSitios: string;
    progreso: string;
    valoraciones: string;
    crearAdmin: string;
    detalle: string;
    login: string;
    registro: string;
    noEncontrado: string;
  };
  inicio: {
    buscarSitio: string;
    enlaceEntrenos: string;
    enlaceMapa: string;
    enlaceProgreso: string;
    pregunta: string;
    titulo: string;
    subtitulo: string;
    crear: string;
    entrar: string;
    saludo: string;
    miEspacio: string;
    entrenosTitulo: string;
    entrenosTexto: string;
    mapaTitulo: string;
    mapaTexto: string;
    progresoTitulo: string;
    progresoTexto: string;
    finalTitulo: string;
    finalTexto: string;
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
    mostrarContrasena: string;
    ocultarContrasena: string;
    bloqMayus: string;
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
    errorUsuarioInvalido: string;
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
    saludoManana: string;
    saludoTarde: string;
    saludoNoche: string;
    subtituloSaludo: string;
    accionPrimerEntreno: string;
    accionPrimerSitio: string;
    accionEntrenar: string;
    sitiosGuardados: string;
    ultimosEntrenosTitulo: string;
    ultimosEntrenosVacio: string;
    verHistorial: string;
    ultimosSitiosTitulo: string;
    ultimosSitiosVacio: string;
    verMisSitios: string;
    minutosAbreviado: string;
    errorLista: string;
    cargandoLista: string;
    explorarTitulo: string;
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
    quincenaTitulo: string;
    quincenaResumen: string;
    quincenaSinEntreno: string;
    quincenaRegistrar: string;
    quincenaDia: string;
    rangoDias: string;
    rangoGrupo: string;
    quincenaMedia: string;
  };
  recorrido: {
    saltar: string;
    atras: string;
    siguiente: string;
    terminar: string;
    paso: string;
    perfilTitulo: string;
    perfilDescripcion: string;
    perfilBoton: string;
    ejemplo: string;
    pasos: Record<
      | 'bienvenida'
      | 'hoy'
      | 'sitio'
      | 'guardar'
      | 'rutinas'
      | 'registro'
      | 'progreso'
      | 'perfil'
      | 'portada'
      | 'asistente'
      | 'mapa'
      | 'cuenta',
      { titulo: string; texto: string; como: string[] }
    >;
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
      registrar: string;
      verHistorial: string;
      rutinasTitulo: string;
      ultimoTitulo: string;
      repetir: string;
      ultimoVacio: string;
      ultimoCargando: string;
      ultimoError: string;
      reintentar: string;
      minutosAbreviado: string;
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
      registrar: string;
      verHistorial: string;
      promedio: string;
      masRealizado: string;
      minutosAbreviado: string;
      graficoTitulo: string;
      graficoDescripcion: string;
      graficoCargando: string;
      graficoError: string;
      graficoVacio: string;
      masDetalle: string;
    };
    perfil: {
      titulo: string;
      descripcion: string;
      estatua: string;
      estatuaEl: string;
      estatuaElla: string;
      estatuaFuerza: string;
      estatuaJabalina: string;
      comoTeVen: string;
      nombreVisible: string;
      nombreVisibleAyuda: string;
      guardar: string;
      perfilGuardado: string;
      errorGuardar: string;
      cambiarClave: string;
      claveActual: string;
      claveNueva: string;
      claveCorta: string;
      claveCambiada: string;
      borrarCuenta: string;
      borrarAviso: string;
      confirmarBorrado: string;
      cuentaBorrada: string;
      totales: string;
      cuenta: string;
      cargando: string;
      error: string;
      reintentar: string;
      usuario: string;
      correo: string;
      idioma: string;
      apariencia: string;
      aparienciaDescripcion: string;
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
  fichaSitio: {
    direccion: string;
    telefono: string;
    horario: string;
    precio: string;
    equipamiento: string;
    noIndicado: string;
    comoLlegar: string;
    calculando: string;
    sinUbicacion: string;
    sinRuta: string;
    quitarRuta: string;
    abrirGoogle: string;
    modos: { foot: string; bike: string; car: string };
  };
  vistaExplorar: {
    aria: string;
    lista: string;
    mapa: string;
    verEnMapa: string;
    buscarZona: string;
    ocultarLista: string;
    verLista: string;
    cerrarFicha: string;
  };
  estadosExplorar: {
    buscando: string;
    sinResultadosTitulo: string;
    sinResultadosTexto: string;
    errorTitulo: string;
    errorProveedor: string;
    errorLimite: string;
    errorRed: string;
    reintentar: string;
    ubicacionNoSoportada: string;
    ubicacionDenegada: string;
    ubicacionNoDisponible: string;
  };
  direccionExplorar: {
    etiqueta: string;
    placeholder: string;
    buscar: string;
    buscando: string;
    sinResultados: string;
    error: string;
    corto: string;
    resultadosAria: string;
  };
  avisosZona: {
    titulo: string;
    descripcion: string;
    cargando: string;
    vacio: string;
    error: string;
    reintentar: string;
    guardar: string;
    guardado: string;
    anadir: string;
    formTitulo: string;
    nombre: string;
    actividad: string;
    direccion: string;
    nota: string;
    ayudaUbicacion: string;
    enviar: string;
    cancelar: string;
    okCrear: string;
    okGuardar: string;
    errorDuplicado: string;
    errorLimite: string;
    errorGenerico: string;
    distancia: string;
    reportar: string;
    motivoReporte: string;
    enviarReporte: string;
    okReporte: string;
    errorYaReportado: string;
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

    vista: {
      badge: string;
      titulo: string;
      subtitulo: string;
      vacio: string;
      vacioFiltro: string;
      filtroAria: string;
      filtroTodos: string;
      favorito: string;
      habitual: string;
      pendiente: string;
      estadoEtiqueta: string;
      notaEtiqueta: string;
      guardarNota: string;
      refrescar: string;
      borrar: string;
      confirmarBorrar: string;
      obsoleto: string;
      sinVerificar: string;
      actualizadoEl: string;
      verMisSitios: string;
      total: string;
      okEstado: string;
      okNota: string;
      okRefrescar: string;
      okBorrar: string;
      error: string;
      irAExplorar: string;
    };
  };
  entrenamientos: DiccionarioEntrenamientos;
  progreso: DiccionarioProgreso;
  entrada: {
    region: string;
    lema: string;
    saltar: string;
    cargando: string;
    avisoSonido: string;
    volverAVer: string;
    sonidoAmbiente: string;
  };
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
  todosNiveles: string;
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
    grupoMisSitios: string;
    grupoCatalogo: string;
    buscarLugar: string;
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
    ritmoTitulo: string;
    repiteTitulo: string;
    dondeTitulo: string;
    muestra: string;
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
