import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { EncabezadoPaginaComponent } from '../../compartido/encabezado-pagina';
import { Footer } from '../../components/footer/footer';
import { HeaderComponent } from '../../components/header/header';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../i18n/i18n.service';
import { EjercicioResumen } from '../../models/ejercicio';
import { EjerciciosService } from '../../services/ejercicios.service';
import { EjerciciosPropiosService } from '../../services/ejercicios-propios.service';
import { TEXTOS_PROPIOS } from '../../i18n/propios';
import { TEXTOS_EJERCICIOS, idiomaCatalogo } from '../../i18n/ejercicios';

const POR_TANDA = 24;
const sinAcentos = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

@Component({
  selector: 'app-ejercicios',
  imports: [HeaderComponent, Footer, EncabezadoPaginaComponent, RouterLink],
  templateUrl: './ejercicios.html',
  styleUrls: ['../../compartido/pagina.css', './ejercicios.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EjerciciosComponent {
  private readonly i18n = inject(I18nService);
  protected readonly servicio = inject(EjerciciosService);

  protected readonly t = computed(() => TEXTOS_EJERCICIOS[this.i18n.idiomaActual()]);
  protected readonly idioma = computed(() => idiomaCatalogo(this.i18n.idiomaActual()));

  protected readonly tm = computed(() => TEXTOS_PROPIOS[this.i18n.idiomaActual()]);
  /** Si fallan, la biblioteca se sigue viendo. */
  protected readonly propios = toSignal(
    inject(EjerciciosPropiosService)
      .listar()
      .pipe(catchError(() => of([]))),
    { initialValue: [] },
  );
  protected readonly todos = signal<EjercicioResumen[]>([]);
  protected readonly estado = signal<'cargando' | 'error' | 'listo'>('cargando');
  protected readonly filtro = this.servicio.filtro;
  protected readonly limite = this.servicio.limite;

  protected readonly filtrados = computed(() => {
    const { texto, musculo, material } = this.filtro();
    const buscado = sinAcentos(texto.trim());
    const idioma = this.idioma();
    return this.todos().filter(
      (e) =>
        (!musculo || e.m.includes(musculo)) &&
        (!material || e.e.includes(material)) &&
        (!buscado || sinAcentos(e.n[idioma]).includes(buscado)),
    );
  });
  protected readonly visibles = computed(() => this.filtrados().slice(0, this.limite()));

  protected readonly musculos = computed(() => this.opciones(this.t().musculos));
  protected readonly materiales = computed(() => this.opciones(this.t().materiales));

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.estado.set('cargando');
    this.servicio.indice().subscribe({
      next: (ejercicios) => {
        this.todos.set(ejercicios);
        this.estado.set('listo');
      },
      error: () => this.estado.set('error'),
    });
  }

  protected filtrar(campo: 'texto' | 'musculo' | 'material', evento: Event): void {
    const valor = (evento.target as HTMLInputElement | HTMLSelectElement).value;
    this.filtro.update((f) => ({ ...f, [campo]: valor }));
    this.limite.set(POR_TANDA);
  }

  protected limpiar(): void {
    this.filtro.set({ texto: '', musculo: '', material: '' });
    this.limite.set(POR_TANDA);
  }

  protected verMas(): void {
    this.limite.update((n) => n + POR_TANDA);
  }

  private opciones(etiquetas: Record<string, string>): { valor: string; texto: string }[] {
    return Object.entries(etiquetas)
      .map(([valor, texto]) => ({ valor, texto }))
      .sort((a, b) => a.texto.localeCompare(b.texto));
  }
}
