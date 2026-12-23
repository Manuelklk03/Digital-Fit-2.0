import { horarioLegible, nombresDeportes } from '../../compartido/datos-osm';
import { FichaDetalleComponent } from './ficha-detalle/ficha-detalle';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  Injector,
  OnDestroy,
  OnInit,
  ViewChild,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, Subscription } from 'rxjs';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { HeaderComponent } from '../../components/header/header';
import { Footer } from '../../components/footer/footer';
import {
  BadgeComponent,
  ButtonComponent,
  CardComponent,
  InputDirective,
  SkeletonComponent,
} from '../../components/ui';
import { I18nService } from '../../i18n/i18n.service';
import { AvisosZonaComponent } from './avisos-zona';
import { ExplorarEstadoService, VistaExplorar } from '../../services/explorar-estado';
import { GeocodificacionService } from '../../services/geocodificacion/geocodificacion-service';
import { ResultadoGeocodificacion } from '../../models/lugar';
import { PrivadosService } from '../../services/centros/privados-service';
import { PublicosService } from '../../services/publicos/publicos-service';
import { MisSitiosService } from '../../services/mis-sitios/mis-sitios-service';
import { AuthService } from '../../services/auth-service';
import { CrearMiSitio, TipoElementoOsm } from '../../models/mis-sitio';

export type CategoriaLugar =
  | 'GIMNASIO'
  | 'CALISTENIA'
  | 'POLIDEPORTIVO'
  | 'PISCINA'
  | 'PING_PONG'
  | 'PADEL'
  | 'TENIS'
  | 'SKATE'
  | 'ESCALADA'
  | 'OTRO';

const ACTIVIDADES_FIJAS: CategoriaLugar[] = [
  'GIMNASIO',
  'CALISTENIA',
  'POLIDEPORTIVO',
  'PISCINA',
  'PING_PONG',
  'PADEL',
  'TENIS',
  'SKATE',
  'ESCALADA',
];

/** Claves de `estadosExplorar` que explican por qué falló la búsqueda de sitios. */
export type ErrorBusqueda = 'errorProveedor' | 'errorLimite' | 'errorRed';
/** Claves de `estadosExplorar` que explican por qué no hay ubicación. */
export type ErrorUbicacion = 'ubicacionNoSoportada' | 'ubicacionDenegada' | 'ubicacionNoDisponible';

function errorDeEstado(estado: number): ErrorBusqueda {
  if (estado === 429) return 'errorLimite';
  if (estado === 0) return 'errorRed';
  return 'errorProveedor';
}

/** `LugarExploracionDTO` de `/api/explorar/lugares`. */
interface LugarExploracionDTO {
  id: number | null;
  osmId: number | null;
  osmTipo?: TipoElementoOsm | null;
  nombre: string;
  categoria: string | null;
  actividades?: string[] | null;
  tipoOrigen: 'LOCAL_PRIVADO' | 'LOCAL_PUBLICO' | 'OSM';
  direccion: string;
  latitud: number;
  longitud: number;
  telefono: string | null;
  horario: string | null;
  precioMensual: number | null;
  equipamiento: string | null;
  deportes?: string[] | null;
  distanciaKm: number | null;
}

/** El backend distingue los sitios propios de la app con el prefijo LOCAL_. */
const ORIGEN: Record<LugarExploracionDTO['tipoOrigen'], LugarDeportivo['tipoOrigen']> = {
  LOCAL_PRIVADO: 'PRIVADO',
  LOCAL_PUBLICO: 'PUBLICO',
  OSM: 'OSM',
};

export interface LugarDeportivo {
  id?: number;
  osmId?: number;
  osmTipo?: TipoElementoOsm;
  nombre: string;
  categoria: CategoriaLugar;
  actividades?: CategoriaLugar[];
  tipoOrigen: 'PRIVADO' | 'PUBLICO' | 'OSM';
  direccion: string;
  telefono?: string;
  latitud: number;
  longitud: number;
  precioMensual?: number;
  equipamiento?: string;
  deportes?: string[];
  horario?: string;
  distanciaKm?: number;
}

@Component({
  selector: 'app-explorar',
  imports: [
    FichaDetalleComponent,
    FormsModule,
    NgTemplateOutlet,
    AvisosZonaComponent,
    RouterLink,
    HeaderComponent,
    Footer,
    ButtonComponent,
    BadgeComponent,
    CardComponent,
    InputDirective,
    SkeletonComponent,
  ],
  templateUrl: './explorar.html',
  styleUrl: './explorar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExplorarComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('mapContainer') mapContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('listaTarjetas') listaTarjetas?: ElementRef<HTMLElement>;

  protected readonly i18n = inject(I18nService);
  private readonly privadosService = inject(PrivadosService);
  private readonly publicosService = inject(PublicosService);
  private readonly http = inject(HttpClient);
  private readonly misSitiosService = inject(MisSitiosService);
  private readonly authService = inject(AuthService);
  private readonly recuerdo = inject(ExplorarEstadoService);
  private readonly injector = inject(Injector);
  private readonly geocodificacion = inject(GeocodificacionService);

  private map?: L.Map;
  private markersLayer?: L.LayerGroup;
  private capaRuta?: L.Polyline;
  private userMarker?: L.Marker;

  // Ubicación inicial por defecto (Valencia centro)
  readonly centroValencia: [number, number] = [39.4699, -0.3763];

  // Estado reactivo
  /** Última zona pedida al backend (no la del valor inicial): es la que se recuerda. */
  private zonaBuscada: { lat: number; lon: number } | null = null;
  private peticionBusqueda?: Subscription;
  /** Zona que se está viendo: de ahí salen los avisos «Sin verificar». */
  readonly zonaBusqueda = signal({ lat: this.centroValencia[0], lon: this.centroValencia[1] });
  readonly lugares = signal<LugarDeportivo[]>([]);
  readonly categoriaFiltro = signal<CategoriaLugar | 'TODOS'>(
    this.recuerdo.estado.categoria as CategoriaLugar | 'TODOS',
  );
  readonly textoBusqueda = signal(this.recuerdo.estado.texto);
  readonly radioFiltroKm = signal<number>(this.recuerdo.estado.radioKm);
  readonly ubicacionUsuario = signal<{ lat: number; lng: number } | null>(null);
  readonly lugarSeleccionado = signal<LugarDeportivo | null>(null);
  /** En móvil se ve una sola parte; en escritorio el CSS enseña las dos y oculta el selector. */
  readonly vista = signal<VistaExplorar>(this.recuerdo.estado.vista);
  /** En escritorio la lista flota sobre el mapa y se puede apartar. */
  readonly listaPlegada = signal(false);
  /** Desplazamiento de la lista que aún hay que devolver cuando la lista vuelva a pintarse. */
  private scrollPendiente = this.recuerdo.estado.scrollLista;
  readonly claveSeleccionada = computed(() => {
    const seleccionado = this.lugarSeleccionado();
    return seleccionado ? this.claveLugar(seleccionado) : null;
  });
  readonly direccionTexto = signal('');
  readonly buscandoDireccion = signal(false);
  readonly resultadosDireccion = signal<ResultadoGeocodificacion[]>([]);
  readonly mensajeDireccion = signal<string | null>(null);
  readonly cargando = signal(true);
  readonly geolocalizando = signal(false);
  readonly mostrarBotonZona = signal(false);
  /** Hay una búsqueda en curso en el backend (distinta de la carga inicial). */
  readonly buscando = signal(false);
  readonly errorBusqueda = signal<ErrorBusqueda | null>(null);
  readonly errorUbicacion = signal<ErrorUbicacion | null>(null);
  readonly mensajeErrorBusqueda = computed(() => {
    const clave = this.errorBusqueda();
    return clave ? this.i18n.t().estadosExplorar[clave] : null;
  });
  readonly mensajeErrorUbicacion = computed(() => {
    const clave = this.errorUbicacion();
    return clave ? this.i18n.t().estadosExplorar[clave] : null;
  });

  // «Mis sitios»: solo con sesión; los guardados se indexan por la misma clave que las tarjetas
  readonly sesionIniciada = toSignal(this.authService.usuario$.pipe(map((u) => u !== null)), {
    initialValue: false,
  });
  readonly guardados = signal<ReadonlySet<string>>(new Set());
  readonly guardando = signal<string | null>(null);
  readonly avisoGuardado = signal<{ texto: string; error: boolean } | null>(null);

  // Filtro y ordenación reactiva por distancia
  readonly lugaresFiltrados = computed(() => {
    const list = this.lugares();
    const cat = this.categoriaFiltro();
    const query = this.textoBusqueda().toLowerCase().trim();
    const radio = this.radioFiltroKm();

    return list
      .filter((lugar) => {
        const coincideCat =
          cat === 'TODOS' || lugar.categoria === cat || !!lugar.actividades?.includes(cat);
        const coincideQuery =
          !query ||
          lugar.nombre.toLowerCase().includes(query) ||
          lugar.direccion.toLowerCase().includes(query);
        const coincideRadio = lugar.distanciaKm === undefined || lugar.distanciaKm <= radio;

        return coincideCat && coincideQuery && coincideRadio;
      })
      .sort((a, b) => {
        if (a.distanciaKm !== undefined && b.distanciaKm !== undefined) {
          return a.distanciaKm - b.distanciaKm;
        }
        return 0;
      });
  });

  readonly actividadesVisibles = ACTIVIDADES_FIJAS;

  queHay(lugar: LugarDeportivo): string {
    return [nombresDeportes(lugar.deportes, this.i18n.idiomaActual()), lugar.equipamiento]
      .filter(Boolean)
      .join(' · ');
  }

  horario(lugar: LugarDeportivo): string {
    return horarioLegible(lugar.horario, this.i18n.idiomaActual());
  }

  etiquetaActividad(cat: CategoriaLugar | 'TODOS'): string {
    const t = this.i18n.t().actividades;
    const etiquetas: Record<CategoriaLugar | 'TODOS', string> = {
      TODOS: t.todas,
      GIMNASIO: t.gimnasio,
      CALISTENIA: t.calistenia,
      POLIDEPORTIVO: t.polideportivo,
      PISCINA: t.piscina,
      PING_PONG: t.pingPong,
      PADEL: t.padel,
      TENIS: t.tenis,
      SKATE: t.skate,
      ESCALADA: t.escalada,
      OTRO: t.otro,
    };
    return etiquetas[cat];
  }

  claveLugar(lugar: LugarDeportivo): string {
    if (lugar.tipoOrigen === 'OSM' && lugar.osmTipo && lugar.osmId) {
      return `OSM:${lugar.osmTipo}:${lugar.osmId}`;
    }
    if (lugar.tipoOrigen !== 'OSM' && lugar.id !== undefined) {
      return `${lugar.tipoOrigen}:${lugar.id}`;
    }
    return `${lugar.tipoOrigen}:${lugar.osmId ?? 'SIN_ID'}:${lugar.latitud}:${lugar.longitud}:${lugar.nombre}`;
  }

  constructor() {
    // La ruta es del sitio abierto: al cerrar la ficha o elegir otro se borra.
    effect(() => {
      this.lugarSeleccionado();
      this.dibujarRuta(null);
    });
    effect(() => {
      if (this.sesionIniciada()) {
        this.cargarGuardados();
      } else {
        this.guardados.set(new Set());
      }
    });
  }

  puedeGuardar(lugar: LugarDeportivo): boolean {
    return lugar.tipoOrigen === 'OSM' ? !!lugar.osmTipo && !!lugar.osmId : lugar.id !== undefined;
  }

  private referencia(lugar: LugarDeportivo): CrearMiSitio {
    const estado = 'FAVORITO';
    if (lugar.tipoOrigen === 'PRIVADO') return { centroId: lugar.id, estado };
    if (lugar.tipoOrigen === 'PUBLICO') return { lugarId: lugar.id, estado };
    return { osmTipo: lugar.osmTipo!, osmId: lugar.osmId!, estado };
  }

  estaGuardado(lugar: LugarDeportivo): boolean {
    return this.guardados().has(this.claveLugar(lugar));
  }

  cargarGuardados(): void {
    // shortcut: solo los 100 primeros guardados marcan «Guardado»; paginar si un usuario guarda más
    this.misSitiosService.todos().subscribe({
      next: (sitios) =>
        this.guardados.set(
          new Set(
            sitios
              .filter((s) => s.tipoReferencia !== 'AVISO_SIN_VERIFICAR')
              .map((s) =>
                s.centroId
                  ? `PRIVADO:${s.centroId}`
                  : s.lugarId
                    ? `PUBLICO:${s.lugarId}`
                    : `OSM:${s.osmTipo}:${s.osmId}`,
              ),
          ),
        ),
      error: () => this.guardados.set(new Set()),
    });
  }

  guardarLugar(lugar: LugarDeportivo): void {
    if (!this.puedeGuardar(lugar) || this.guardando() !== null) {
      return;
    }
    const clave = this.claveLugar(lugar);
    const textos = this.i18n.t().misSitios;
    this.guardando.set(clave);
    this.avisoGuardado.set(null);

    this.misSitiosService.guardar(this.referencia(lugar)).subscribe({
      next: () => {
        this.marcarGuardado(clave);
        this.avisoGuardado.set({ texto: textos.ok, error: false });
      },
      error: (err: HttpErrorResponse) => {
        if (err.status === 409) {
          this.marcarGuardado(clave);
          this.avisoGuardado.set({ texto: textos.yaGuardado, error: false });
          return;
        }
        const porEstado: Record<number, string> = {
          429: textos.errorLimite,
          503: textos.errorOsm,
          404: textos.errorNoExiste,
        };
        const texto = porEstado[err.status] ?? textos.errorGenerico;
        this.avisoGuardado.set({ texto, error: true });
        this.guardando.set(null);
      },
    });
  }

  private marcarGuardado(clave: string): void {
    this.guardados.update((actuales) => new Set(actuales).add(clave));
    this.guardando.set(null);
  }

  ngOnInit(): void {
    this.cargarDatosIniciales();
  }

  ngAfterViewInit(): void {
    this.inicializarMapa();
  }

  /** Vuelve a pedir los sitios de la última zona buscada, si la había. */
  private restaurarZona(): void {
    // Sin zona anterior se busca en el centro de València: sin esto el mapa solo tendría los sitios propios.
    const zona = this.recuerdo.estado.zona ?? {
      lat: this.centroValencia[0],
      lon: this.centroValencia[1],
    };
    this.buscarLugaresEnBackend(zona.lat, zona.lon, this.radioFiltroKm(), this.categoriaFiltro());
  }

  /** Cambia entre Lista y Mapa (en móvil). Al enseñar el mapa hay que avisar a Leaflet de su tamaño. */
  cambiarVista(vista: VistaExplorar): void {
    if (vista === this.vista()) return;
    // Un elemento oculto pierde su desplazamiento: se guarda antes de esconder la lista.
    const lista = this.listaTarjetas?.nativeElement;
    if (vista === 'mapa' && lista && lista.clientHeight > 0) this.scrollPendiente = lista.scrollTop;
    this.vista.set(vista);
    if (vista === 'mapa') {
      afterNextRender(() => this.map?.invalidateSize(), { injector: this.injector });
    } else {
      this.programarRestauracionScroll();
    }
  }

  /** «Ver en mapa» desde una tarjeta: pasa a la vista Mapa y centra el sitio. */
  verEnMapa(lugar: LugarDeportivo): void {
    this.cambiarVista('mapa');
    afterNextRender(() => this.seleccionarLugar(lugar), { injector: this.injector });
  }

  cerrarFicha(): void {
    this.lugarSeleccionado.set(null);
  }

  /** Mismo punto de corte que el CSS (840 px). `matchMedia` no existe en algunos entornos de test. */
  protected esVistaMovil(): boolean {
    return (
      typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 840px)').matches
    );
  }

  /** Dibuja el camino hasta el sitio, o lo borra con `null`, dejando hueco a la ficha y al panel. */
  dibujarRuta(puntos: [number, number][] | null): void {
    this.capaRuta?.remove();
    this.capaRuta = undefined;
    if (!puntos || !this.map) return;
    this.capaRuta = L.polyline(puntos, { color: '#38bdf8', weight: 6 }).addTo(this.map);
    const movil = this.esVistaMovil();
    const alto = this.map.getSize().y;
    this.map.fitBounds(this.capaRuta.getBounds(), {
      paddingTopLeft: movil ? [30, 60] : [400, 230],
      paddingBottomRight: movil ? [30, Math.round(alto * 0.6)] : [380, 40],
    });
  }

  /** Escape cierra la ficha del mapa desde cualquier punto de la página. */
  @HostListener('document:keydown.escape')
  protected cerrarFichaConEscape(): void {
    if (this.lugarSeleccionado() && (this.vista() === 'mapa' || !this.esVistaMovil())) {
      this.cerrarFicha();
    }
  }

  private programarRestauracionScroll(): void {
    if (this.scrollPendiente > 0) {
      afterNextRender(() => this.restaurarScroll(), { injector: this.injector });
    }
  }

  /** Devuelve la lista al punto donde se dejó; si está oculta, espera a que se vea. */
  restaurarScroll(): void {
    const lista = this.listaTarjetas?.nativeElement;
    if (!lista || this.scrollPendiente <= 0 || lista.clientHeight === 0) return;
    lista.scrollTop = this.scrollPendiente;
    this.scrollPendiente = 0;
  }

  ngOnDestroy(): void {
    const lista = this.listaTarjetas?.nativeElement;
    this.recuerdo.estado = {
      vista: this.vista(),
      // Si la lista está oculta (vista Mapa en móvil) su scrollTop no vale: se conserva el guardado.
      scrollLista: lista && lista.clientHeight > 0 ? lista.scrollTop : this.scrollPendiente,
      categoria: this.categoriaFiltro(),
      radioKm: this.radioFiltroKm(),
      texto: this.textoBusqueda(),
      zona: this.zonaBuscada ? { ...this.zonaBuscada } : null,
      mapa: this.map
        ? {
            lat: this.map.getCenter().lat,
            lon: this.map.getCenter().lng,
            zoom: this.map.getZoom(),
          }
        : this.recuerdo.estado.mapa,
    };
    if (this.map) {
      try {
        this.map.remove();
      } catch {
        // En tests o reciclado de vistas el contenedor puede desmontarse antes
      }
      this.map = undefined;
    }
  }

  cargarDatosIniciales(): void {
    this.cargando.set(true);
    this.errorBusqueda.set(null);

    // Carga combinada de centros privados y lugares públicos
    let privadosCargados = false;
    let publicosCargados = false;
    let fallidos = 0;
    let ultimoEstadoFallido = 0;
    const combinados: LugarDeportivo[] = [];

    const finalizarSiTerminado = () => {
      if (privadosCargados && publicosCargados) {
        // Sin datos propios no se inventa nada: si fallaron las dos consultas es un error, no una zona vacía
        if (combinados.length === 0 && fallidos === 2) {
          this.errorBusqueda.set(errorDeEstado(ultimoEstadoFallido));
        }
        this.lugares.set(combinados);
        this.cargando.set(false);
        this.actualizarMarcadoresEnMapa();
        this.restaurarZona();
      }
    };

    this.privadosService.getCentrosPrivados().subscribe({
      next: (privados) => {
        if (Array.isArray(privados)) {
          privados.forEach((c) => {
            // Sin coordenadas no se puede situar en el mapa.
            if (c.latitud == null || c.longitud == null) return;
            combinados.push({
              id: c.id,
              nombre: c.nombre,
              categoria: 'GIMNASIO',
              tipoOrigen: 'PRIVADO',
              direccion: c.direccion,
              latitud: c.latitud,
              longitud: c.longitud,
              precioMensual: c.precioMensual ?? undefined,
              horario: c.horario ?? undefined,
              telefono: c.telefono ?? undefined,
            });
          });
        }
        privadosCargados = true;
        finalizarSiTerminado();
      },
      error: (err: HttpErrorResponse) => {
        fallidos++;
        ultimoEstadoFallido = err.status;
        privadosCargados = true;
        finalizarSiTerminado();
      },
    });

    this.publicosService.getLugaresPublicos().subscribe({
      next: (publicos) => {
        if (Array.isArray(publicos)) {
          publicos.forEach((p) => {
            if (p.latitud == null || p.longitud == null) return;
            const cat = this.mapearTipoPublico(p.tipo);
            combinados.push({
              id: p.id,
              nombre: p.nombre,
              categoria: cat,
              tipoOrigen: 'PUBLICO',
              direccion: p.direccion,
              latitud: p.latitud,
              longitud: p.longitud,
              telefono: p.telefono ?? undefined,
              horario: p.horario ?? undefined,
            });
          });
        }
        publicosCargados = true;
        finalizarSiTerminado();
      },
      error: (err: HttpErrorResponse) => {
        fallidos++;
        ultimoEstadoFallido = err.status;
        publicosCargados = true;
        finalizarSiTerminado();
      },
    });
  }

  inicializarMapa(): void {
    if (!this.mapContainer?.nativeElement || this.map) return;

    delete (this.mapContainer.nativeElement as unknown as { _leaflet_id?: unknown })._leaflet_id;

    this.map = L.map(this.mapContainer.nativeElement, {
      center: this.recuerdo.estado.mapa
        ? [this.recuerdo.estado.mapa.lat, this.recuerdo.estado.mapa.lon]
        : this.centroValencia,
      zoom: this.recuerdo.estado.mapa?.zoom ?? 13,
      zoomControl: true,
    });

    // Teselas estándar de OpenStreetMap: sin clave, con la atribución que exige su política de uso.
    // En el tema oscuro, styles.css las invierte con un filtro CSS (el mapa no tiene un estilo oscuro).
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(this.map);

    this.markersLayer = L.layerGroup().addTo(this.map);

    // Evento de arrastre o zoom: muestra el botón «Buscar en esta zona»
    this.map.on('moveend', () => {
      this.mostrarBotonZona.set(true);
    });

    this.actualizarMarcadoresEnMapa();
  }

  actualizarMarcadoresEnMapa(): void {
    if (!this.map || !this.markersLayer) return;

    this.markersLayer.clearLayers();
    const lista = this.lugaresFiltrados();

    lista.forEach((lugar) => {
      const iconoClase = this.obtenerClaseIcono(lugar.categoria);
      const icon = L.divIcon({
        className: 'df-map-marker',
        html: `<div class="marker-pin ${iconoClase}"><span>${this.obtenerSimboloCategoria(lugar.categoria)}</span></div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32],
      });

      const marker = L.marker([lugar.latitud, lugar.longitud], { icon });

      marker.on('click', () => this.lugarSeleccionado.set(lugar));

      this.markersLayer?.addLayer(marker);
    });
  }

  seleccionarLugar(lugar: LugarDeportivo): void {
    this.lugarSeleccionado.set(lugar);
    if (this.map) {
      this.map.flyTo([lugar.latitud, lugar.longitud], 16, {
        duration: 1.2,
      });
    }
  }

  usarMiUbicacion(): void {
    if (!navigator.geolocation) {
      this.errorUbicacion.set('ubicacionNoSoportada');
      return;
    }

    this.geolocalizando.set(true);
    this.errorUbicacion.set(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        this.ubicacionUsuario.set({ lat, lng });
        this.geolocalizando.set(false);

        // Recalcular distancias a todos los lugares
        this.recalcularDistancias(lat, lng);

        // Centrar mapa y situar marcador de usuario
        if (this.map) {
          this.map.flyTo([lat, lng], 14);

          if (this.userMarker) {
            this.userMarker.setLatLng([lat, lng]);
          } else {
            const userIcon = L.divIcon({
              className: 'df-user-marker',
              html: '<div class="user-location-pulse"></div>',
              iconSize: [20, 20],
              iconAnchor: [10, 10],
            });
            this.userMarker = L.marker([lat, lng], { icon: userIcon }).addTo(this.map);
          }
        }
      },
      (err: GeolocationPositionError) => {
        this.geolocalizando.set(false);
        // code 1 = el usuario (o el navegador) ha denegado el permiso; 2 y 3 = sin señal o tiempo agotado
        this.errorUbicacion.set(err?.code === 1 ? 'ubicacionDenegada' : 'ubicacionNoDisponible');
      },
      { timeout: 8000, enableHighAccuracy: true },
    );
  }

  buscarDireccion(): void {
    const t = this.i18n.t().direccionExplorar;
    const texto = this.direccionTexto().trim();
    this.resultadosDireccion.set([]);
    if (texto.length < 3) {
      this.mensajeDireccion.set(t.corto);
      return;
    }
    this.buscandoDireccion.set(true);
    this.mensajeDireccion.set(null);
    this.geocodificacion.buscar(texto).subscribe({
      next: (resultados) => {
        const validos = (resultados ?? []).filter(
          (r) => Number.isFinite(r.latitud) && Number.isFinite(r.longitud),
        );
        this.buscandoDireccion.set(false);
        this.resultadosDireccion.set(validos);
        this.mensajeDireccion.set(validos.length === 0 ? t.sinResultados : null);
      },
      error: () => {
        this.buscandoDireccion.set(false);
        this.mensajeDireccion.set(t.error);
      },
    });
  }

  elegirDireccion(resultado: ResultadoGeocodificacion): void {
    this.resultadosDireccion.set([]);
    this.irAZona(resultado.latitud, resultado.longitud);
  }

  /** Centra el mapa en un punto y trae los sitios y avisos de esa zona. */
  irAZona(lat: number, lon: number): void {
    this.map?.flyTo([lat, lon], 14);
    this.recalcularDistancias(lat, lon);
    this.buscarLugaresEnBackend(lat, lon, this.radioFiltroKm(), this.categoriaFiltro());
    this.mostrarBotonZona.set(false);
  }

  buscarEnEstaZona(): void {
    if (!this.map) return;
    // Una búsqueda nueva empieza arriba: ya no se devuelve la lista al punto de la visita anterior.
    this.scrollPendiente = 0;
    const center = this.map.getCenter();
    this.recalcularDistancias(center.lat, center.lng);
    this.buscarLugaresEnBackend(
      center.lat,
      center.lng,
      this.radioFiltroKm(),
      this.categoriaFiltro(),
    );
    this.mostrarBotonZona.set(false);
  }

  buscarLugaresEnBackend(lat: number, lon: number, radioKm: number, categoria?: string): void {
    this.zonaBusqueda.set({ lat, lon });
    this.zonaBuscada = { lat, lon };
    this.buscando.set(true);
    this.errorBusqueda.set(null);
    let params = new HttpParams()
      .set('lat', lat.toString())
      .set('lon', lon.toString())
      .set('radioKm', radioKm.toString());

    if (categoria && categoria !== 'TODOS') {
      params = params.set('actividad', categoria);
    }

    // Si se cambia de filtro antes de que responda la anterior, esa respuesta ya no vale.
    this.peticionBusqueda?.unsubscribe();
    this.peticionBusqueda = this.http
      .get<LugarExploracionDTO[]>('/api/explorar/lugares', { params })
      .subscribe({
        next: (res) => {
          // Una zona sin resultados vacía la lista: no se deja la de la zona anterior como si fuera esta.
          const nuevos: LugarDeportivo[] = (Array.isArray(res) ? res : []).map((r) => ({
            id: r.id ?? undefined,
            osmId: r.osmId ?? undefined,
            osmTipo: r.osmTipo ?? undefined,
            nombre: r.nombre,
            categoria: (r.categoria as CategoriaLugar | null) ?? 'OTRO',
            actividades: (r.actividades as CategoriaLugar[] | null | undefined) ?? undefined,
            tipoOrigen: ORIGEN[r.tipoOrigen] ?? 'OSM',
            direccion: r.direccion,
            latitud: r.latitud,
            longitud: r.longitud,
            telefono: r.telefono ?? undefined,
            precioMensual: r.precioMensual ?? undefined,
            equipamiento: r.equipamiento || undefined,
            deportes: r.deportes ?? undefined,
            horario: r.horario ?? undefined,
            distanciaKm: r.distanciaKm ?? undefined,
          }));
          this.lugares.set(nuevos);
          this.buscando.set(false);
          this.actualizarMarcadoresEnMapa();
          this.programarRestauracionScroll();
        },
        error: (err: HttpErrorResponse) => {
          // Un fallo no es «cero resultados»: se vacía la lista antigua (ya no es de esta zona) y se explica.
          this.lugares.set([]);
          this.scrollPendiente = 0;
          this.buscando.set(false);
          this.errorBusqueda.set(errorDeEstado(err.status));
          this.actualizarMarcadoresEnMapa();
        },
      });
  }

  /** Repite la última búsqueda; si aún no hubo ninguna, vuelve a la carga inicial. */
  reintentarBusqueda(): void {
    const zona = this.zonaBuscada;
    if (!zona) {
      this.cargarDatosIniciales();
      return;
    }
    this.buscarLugaresEnBackend(zona.lat, zona.lon, this.radioFiltroKm(), this.categoriaFiltro());
  }

  cambiarCategoria(cat: CategoriaLugar | 'TODOS'): void {
    this.categoriaFiltro.set(cat);
    this.repetirBusqueda();
  }

  cambiarRadio(radioKm: number): void {
    this.radioFiltroKm.set(radioKm);
    this.repetirBusqueda();
  }

  /** El servidor recorta los resultados según filtro y radio: cambiarlos exige volver a preguntar. */
  private repetirBusqueda(): void {
    const zona = this.zonaBuscada;
    if (!zona) {
      this.actualizarMarcadoresEnMapa();
      return;
    }
    this.buscarLugaresEnBackend(zona.lat, zona.lon, this.radioFiltroKm(), this.categoriaFiltro());
  }

  recalcularDistancias(origenLat: number, origenLng: number): void {
    this.lugares.update((list) =>
      list.map((l) => ({
        ...l,
        distanciaKm: this.calcularDistanciaKm(origenLat, origenLng, l.latitud, l.longitud),
      })),
    );
    this.actualizarMarcadoresEnMapa();
  }

  // Fórmula de Haversine para cálculo de distancia geodésica en kilómetros
  calcularDistanciaKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Radio de la Tierra en km
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) *
        Math.cos(this.deg2rad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }

  private mapearTipoPublico(tipo?: string): CategoriaLugar {
    if (!tipo) return 'OTRO';
    const t = tipo.toUpperCase();
    if (t.includes('CALISTENIA') || t.includes('PARQUE')) return 'CALISTENIA';
    if (t.includes('POLIDEPORTIVO') || t.includes('CAMPO')) return 'POLIDEPORTIVO';
    if (t.includes('PISCINA')) return 'PISCINA';
    return 'OTRO';
  }

  obtenerClaseIcono(cat: CategoriaLugar): string {
    switch (cat) {
      case 'GIMNASIO':
        return 'pin-gimnasio';
      case 'CALISTENIA':
        return 'pin-calistenia';
      case 'POLIDEPORTIVO':
        return 'pin-polideportivo';
      case 'PISCINA':
        return 'pin-piscina';
      default:
        return 'pin-neutral';
    }
  }

  /** Icono del marcador: SVG fijo, sin datos externos. */
  obtenerSimboloCategoria(cat: CategoriaLugar): string {
    const trazos: Partial<Record<CategoriaLugar, string>> = {
      GIMNASIO: '<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>',
      CALISTENIA: '<path d="M3 4h18M7 4v17M17 4v17M7 9h10"/>',
      POLIDEPORTIVO: '<path d="M3 9l9-5 9 5M5 10v9M10 10v9M14 10v9M19 10v9M3 20h18"/>',
      PISCINA: '<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 16c3-3 6 3 9 0s6 3 9 0"/>',
    };
    const trazo = trazos[cat] ?? '<circle cx="12" cy="12" r="5"/>';
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${trazo}</svg>`;
  }
}
