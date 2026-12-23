import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  OnInit,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, Observable, of, catchError } from 'rxjs';
import { HeaderComponent } from '../../../components/header/header';
import { Footer } from '../../../components/footer/footer';
import {
  AlertComponent,
  BadgeComponent,
  ButtonComponent,
  CardComponent,
  InputDirective,
} from '../../../components/ui';
import { I18nService } from '../../../i18n/i18n.service';
import {
  CrearHistorial,
  Entrenamiento,
  fechaLegible,
  HistorialEntrenamiento,
} from '../../../models/entrenamiento';
import { HistorialEntrenamientosService } from '../../../services/entrenamientos/historial-entrenamientos';
import { EntrenamientosService } from '../../../services/entrenamientos/entrenamientos-service';
import { MisEntrenamientosService } from '../../../services/entrenamientos/mis-entrenamientos-service';
import { PrivadosService } from '../../../services/centros/privados-service';
import { PublicosService } from '../../../services/publicos/publicos-service';
import { MisSitiosService } from '../../../services/mis-sitios/mis-sitios-service';
import {
  Aviso,
  ejecutarAccion,
  enfocarTrasRender,
  ListadoPaginado,
} from '../../../compartido/estado';
import { EncabezadoPaginaComponent } from '../../../compartido/encabezado-pagina';
import { EstadoListadoComponent } from '../../../compartido/estado-listado';

/** Lo mínimo que el formulario necesita de un centro o lugar (sus modelos se tipan en el recorrido de lugares). */
interface OpcionUbicacion {
  id: number;
  nombre: string;
}

interface Opciones {
  base: Entrenamiento[];
  mios: Entrenamiento[];
  sitios: OpcionLugar[];
  catalogo: OpcionLugar[];
}

interface OpcionLugar {
  clave: string;
  nombre: string;
}

/** Clave del select a campo del cuerpo `CrearHistorial`. */
const CAMPO_POR_PREFIJO = {
  BASE: 'entrenamientoBaseId',
  MIS: 'entrenamientoUsuarioId',
  LPB: 'lugarPublicoBaseId',
  CPB: 'centroPrivadoBaseId',
  SITIO: 'misSitioId',
} as const;

@Component({
  selector: 'app-historial-entrenamientos',
  imports: [
    FormsModule,
    RouterLink,
    HeaderComponent,
    Footer,
    AlertComponent,
    BadgeComponent,
    ButtonComponent,
    CardComponent,
    InputDirective,
    EncabezadoPaginaComponent,
    EstadoListadoComponent,
  ],
  templateUrl: './historial-entrenamientos.html',
  styleUrls: ['../../../compartido/pagina.css', './historial-entrenamientos.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistorialEntrenamientosComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly route = inject(ActivatedRoute);
  private readonly historialService = inject(HistorialEntrenamientosService);
  private readonly entrenamientosService = inject(EntrenamientosService);
  private readonly misEntrenamientosService = inject(MisEntrenamientosService);
  private readonly privadosService = inject(PrivadosService);
  private readonly publicosService = inject(PublicosService);
  private readonly misSitiosService = inject(MisSitiosService);

  private busquedaAplicada = '';
  readonly listado = new ListadoPaginado<HistorialEntrenamiento>((page) =>
    this.historialService.getPaginaHistorial(page, this.busquedaAplicada),
  );
  readonly hayBusqueda = signal(false);
  /** Las sesiones de la página, agrupadas por mes (el backend ya las ordena por fecha). */
  readonly meses = computed(() => {
    const idioma = this.i18n.idiomaActual();
    const grupos: { mes: string; registros: HistorialEntrenamiento[] }[] = [];
    for (const r of this.listado.items()) {
      const d = new Date(r.fecha.replace(' ', 'T'));
      const mes = Number.isNaN(d.getTime())
        ? r.fecha
        : d.toLocaleDateString(idioma, { month: 'long', year: 'numeric' });
      const ultimo = grupos.at(-1);
      if (ultimo?.mes === mes) {
        ultimo.registros.push(r);
      } else {
        grupos.push({ mes, registros: [r] });
      }
    }
    return grupos;
  });
  busqueda = '';
  readonly aviso = new Aviso();
  readonly opciones = signal<Opciones | null>(null);
  readonly errorOpciones = signal(false);
  readonly formAbierto = signal(false);
  readonly guardando = signal(false);
  readonly ocupado = signal<number | null>(null);
  readonly errores = signal<('entrenamiento' | 'fecha' | 'duracion')[]>([]);

  entrenamientoSeleccionado = '';
  ubicacionSeleccionada = '';
  filtroLugar = '';
  fecha = '';
  duracionEnMinutos = 30;
  notas = '';

  ngOnInit(): void {
    this.listado.cargar();
    // «Registrar un entreno» de Entrenar llega con ?nuevo=1 y abre el formulario directamente.
    if (this.route.snapshot.queryParamMap.has('nuevo')) {
      this.abrirFormulario();
    }
  }

  buscar(): void {
    this.busquedaAplicada = this.busqueda.trim();
    this.hayBusqueda.set(this.busquedaAplicada !== '');
    this.listado.cargar(0);
  }

  limpiarBusqueda(): void {
    this.busqueda = '';
    this.buscar();
  }

  abrirFormulario(): void {
    this.formAbierto.set(true);
    enfocarTrasRender(this.injector, '#titulo-registro');
    if (this.opciones() && !this.errorOpciones()) {
      return;
    }
    this.cargarOpciones();
  }

  /** Una lista que falle queda vacía y se avisa con opción de reintentar; el resto del formulario sigue siendo útil. */
  cargarOpciones(): void {
    this.opciones.set(null);
    let fallo = false;
    const vacio = <T>(o: Observable<T[]>) =>
      o.pipe(
        catchError(() => {
          fallo = true;
          return of([] as T[]);
        }),
      );
    forkJoin({
      base: vacio(this.entrenamientosService.getEntrenamientos()),
      mios: vacio(this.misEntrenamientosService.getMisEntrenamientos()),
      lugares: vacio<OpcionUbicacion>(this.publicosService.getLugaresPublicos()),
      centros: vacio<OpcionUbicacion>(this.privadosService.getCentrosPrivados()),
      guardados: vacio(this.misSitiosService.todos()),
    }).subscribe(({ base, mios, lugares, centros, guardados }) => {
      const catalogo = [
        ...lugares.map((l) => ({ clave: `LPB-${l.id}`, nombre: l.nombre })),
        ...centros.map((c) => ({ clave: `CPB-${c.id}`, nombre: c.nombre })),
      ].sort((x, y) => x.nombre.localeCompare(y.nombre));
      const sitios = guardados.map((s) => ({ clave: `SITIO-${s.id}`, nombre: s.nombre }));
      const o: Opciones = { base, mios, sitios, catalogo };
      this.errorOpciones.set(fallo);
      this.opciones.set(o);
      this.preseleccionar(o);
    });
  }

  /** Filtra por nombre sin perder el sitio ya elegido. */
  filtrarLugares(lugares: OpcionLugar[]): OpcionLugar[] {
    const texto = this.filtroLugar.trim().toLocaleLowerCase();
    return lugares.filter(
      (l) => l.clave === this.ubicacionSeleccionada || l.nombre.toLocaleLowerCase().includes(texto),
    );
  }

  /** «Repetir» de Entrenar trae el nombre y el tipo de la rutina; el historial no guarda su id. */
  private preseleccionar(opciones: Opciones): void {
    const parametros = this.route.snapshot.queryParamMap;
    const nombre = parametros.get('repetir');
    if (!nombre || this.entrenamientoSeleccionado) return;
    const mia = parametros.get('tipo') === 'MI_ENTRENAMIENTO';
    const rutina = (mia ? opciones.mios : opciones.base).find((r) => r.nombre === nombre);
    if (rutina) this.entrenamientoSeleccionado = `${mia ? 'MIS' : 'BASE'}-${rutina.id}`;
  }

  cerrarFormulario(): void {
    this.formAbierto.set(false);
    this.errores.set([]);
    enfocarTrasRender(this.injector, '#boton-nuevo');
  }

  crearRegistro(): void {
    const t = this.i18n.t().entrenamientos;
    const duracion = Number(this.duracionEnMinutos);
    const errores: ('entrenamiento' | 'fecha' | 'duracion')[] = [];
    if (!this.entrenamientoSeleccionado) errores.push('entrenamiento');
    if (!this.fecha) errores.push('fecha');
    if (!Number.isInteger(duracion) || duracion < 1) errores.push('duracion');
    this.errores.set(errores);
    if (errores.length > 0) {
      enfocarTrasRender(this.injector, '[aria-invalid="true"]', () => this.host.nativeElement);
      return;
    }

    const registro: CrearHistorial = {
      entrenamientoBaseId: null,
      entrenamientoUsuarioId: null,
      lugarPublicoBaseId: null,
      lugarPublicoUsuarioId: null,
      centroPrivadoBaseId: null,
      centroPrivadoUsuarioId: null,
      misSitioId: null,
      fecha: `${this.fecha.replace('T', ' ')}:00`,
      duracionEnMinutos: duracion,
      notas: this.notas.trim(),
    };
    for (const clave of [this.entrenamientoSeleccionado, this.ubicacionSeleccionada]) {
      const [prefijo, id] = clave.split('-');
      const campo = CAMPO_POR_PREFIJO[prefijo as keyof typeof CAMPO_POR_PREFIJO];
      if (campo) {
        registro[campo] = Number(id);
      }
    }

    this.guardando.set(true);
    ejecutarAccion(this.historialService.crearRegistro(registro), {
      aviso: this.aviso,
      exito: t.historial.exitoRegistro,
      error: t.historial.errorRegistro,
      alTerminar: () => this.guardando.set(false),
      alExito: () => {
        this.limpiarFormulario();
        this.cerrarFormulario();
        this.listado.cargar(0);
      },
    });
  }

  borrarRegistro(registro: HistorialEntrenamiento): void {
    const t = this.i18n.t().entrenamientos.historial;
    if (!confirm(t.confirmarBorrado)) {
      return;
    }
    this.ocupado.set(registro.id);
    ejecutarAccion(this.historialService.borrarRegistro(registro.id), {
      aviso: this.aviso,
      exito: t.exitoBorrado,
      error: t.errorBorrar,
      alTerminar: () => this.ocupado.set(null),
      alExito: () => this.listado.recargar(),
    });
  }

  fechaRegistro(registro: HistorialEntrenamiento): string {
    return fechaLegible(registro.fecha, this.i18n.idiomaActual());
  }

  tipoEntrenamiento(registro: HistorialEntrenamiento): string {
    const t = this.i18n.t().entrenamientos.historial;
    return registro.tipoEntrenamiento === 'ENTRENAMIENTO_BASE' ? t.tipoBase : t.tipoMio;
  }

  private limpiarFormulario(): void {
    this.entrenamientoSeleccionado = '';
    this.ubicacionSeleccionada = '';
    this.fecha = '';
    this.duracionEnMinutos = 30;
    this.notas = '';
  }
}
