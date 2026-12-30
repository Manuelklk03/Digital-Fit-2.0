import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, combineLatest, map, of, startWith } from 'rxjs';
import { enfocarTrasRender } from '../../../compartido/estado';
import { ButtonComponent } from '../../../components/ui';
import { TEXTOS_EJERCICIOS, idiomaCatalogo } from '../../../i18n/ejercicios';
import { I18nService } from '../../../i18n/i18n.service';
import { PREFIJO_PROPIO } from '../../../models/ejercicio-propio';
import { EjercicioRutina } from '../../../models/entrenamiento';
import { EjerciciosService } from '../../../services/ejercicios.service';
import { EjerciciosPropiosService } from '../../../services/ejercicios-propios.service';

const MAXIMO = 30;
const POR_TANDA = 12;
const sinAcentos = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

interface Fila extends EjercicioRutina {
  clave: number;
}

/** Edita una copia de la rutina; quien lo usa decide qué hacer al guardar. */
@Component({
  selector: 'app-editor-ejercicios',
  imports: [ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './editor-ejercicios.html',
  styleUrl: './editor-ejercicios.css',
})
export class EditorEjerciciosComponent implements OnInit {
  private readonly i18n = inject(I18nService);
  private readonly biblioteca = inject(EjerciciosService);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  readonly inicial = input<EjercicioRutina[] | undefined>([]);
  readonly ocupado = input(false);
  readonly guardar = output<EjercicioRutina[]>();
  readonly cancelar = output<void>();

  /** Los propios van primero; ninguna de las dos listas espera a la otra. */
  private readonly indice = toSignal(
    combineLatest([
      inject(EjerciciosPropiosService).resumenes().pipe(startWith([])),
      this.biblioteca.indice().pipe(
        catchError(() => of([])),
        startWith([]),
      ),
    ]).pipe(map(([propios, biblioteca]) => [...propios, ...biblioteca])),
    { initialValue: [] },
  );
  private siguiente = 0;
  protected readonly filas = signal<Fila[]>([]);
  protected readonly busqueda = signal('');
  protected readonly musculo = signal('');
  protected readonly limite = signal(POR_TANDA);

  protected readonly t = computed(() => TEXTOS_EJERCICIOS[this.i18n.idiomaActual()]);
  private readonly nombres = computed(() => {
    const idioma = idiomaCatalogo(this.i18n.idiomaActual());
    return new Map(this.indice().map((e) => [e.id, e.n[idioma]]));
  });
  protected readonly musculos = computed(() =>
    Object.entries(this.t().musculos)
      .map(([valor, texto]) => ({ valor, texto }))
      .sort((a, b) => a.texto.localeCompare(b.texto)),
  );
  private readonly coincidencias = computed(() => {
    const buscado = sinAcentos(this.busqueda().trim());
    const musculo = this.musculo();
    const idioma = idiomaCatalogo(this.i18n.idiomaActual());
    return this.indice().filter(
      (e) =>
        (!musculo || e.m.includes(musculo)) &&
        (!buscado || sinAcentos(e.n[idioma]).includes(buscado)),
    );
  });
  protected readonly hayMas = computed(() => this.coincidencias().length > this.limite());
  protected readonly resultados = computed(() =>
    this.coincidencias()
      .slice(0, this.limite())
      .map((e) => ({ id: e.id, nombre: this.nombre(e.id), imagen: this.imagen(e.id) })),
  );
  protected readonly llena = computed(() => this.filas().length >= MAXIMO);
  protected readonly valida = computed(() =>
    this.filas().every(
      (f) =>
        Number.isInteger(f.series) &&
        f.series >= 1 &&
        f.series <= 20 &&
        f.repeticiones.trim() !== '' &&
        (f.descanso == null ||
          (Number.isInteger(f.descanso) && f.descanso >= 0 && f.descanso <= 600)),
    ),
  );

  ngOnInit(): void {
    this.filas.set((this.inicial() ?? []).map((e) => ({ ...e, clave: this.siguiente++ })));
  }

  protected nombre(id: string): string {
    return this.nombres().get(id) ?? id;
  }

  /** Los propios no tienen imagen. */
  protected imagen(id: string): string | null {
    return id.startsWith(PREFIJO_PROPIO) ? null : this.biblioteca.miniatura(id);
  }

  protected escribir(
    clave: number,
    campo: 'series' | 'repeticiones' | 'descanso',
    evento: Event,
  ): void {
    const texto = (evento.target as HTMLInputElement).value;
    let valor: string | number | null = texto;
    if (campo !== 'repeticiones') {
      valor = campo === 'descanso' && texto === '' ? null : Number(texto);
    }
    this.filas.update((filas) =>
      filas.map((f) => (f.clave === clave ? { ...f, [campo]: valor } : f)),
    );
  }

  protected mover(indice: number, paso: -1 | 1): void {
    const filas = [...this.filas()];
    const [fila] = filas.splice(indice, 1);
    filas.splice(indice + paso, 0, fila);
    this.filas.set(filas);
    // Al recolocar la fila el navegador suelta el foco: se le devuelve.
    enfocarTrasRender(
      this.injector,
      `[data-fila="${fila.clave}"] [data-paso="${paso}"]`,
      () => this.elemento.nativeElement,
    );
  }

  protected quitar(clave: number): void {
    this.filas.update((filas) => filas.filter((f) => f.clave !== clave));
  }

  protected anadir(ejercicioId: string): void {
    this.filas.update((filas) => [
      ...filas,
      { ejercicioId, series: 3, repeticiones: '10', descanso: 60, clave: this.siguiente++ },
    ]);
  }

  protected buscar(evento: Event): void {
    this.busqueda.set((evento.target as HTMLInputElement).value);
    this.limite.set(POR_TANDA);
  }

  protected elegirMusculo(musculo: string): void {
    this.musculo.set(this.musculo() === musculo ? '' : musculo);
    this.limite.set(POR_TANDA);
  }

  protected verMas(): void {
    this.limite.update((n) => n + POR_TANDA);
  }

  protected enviar(): void {
    this.guardar.emit(
      this.filas().map(({ ejercicioId, series, repeticiones, descanso }) => ({
        ejercicioId,
        series,
        repeticiones: repeticiones.trim(),
        descanso: descanso ?? null,
      })),
    );
  }
}
