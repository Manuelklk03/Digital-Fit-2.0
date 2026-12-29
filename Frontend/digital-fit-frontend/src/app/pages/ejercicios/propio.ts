import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MotivoError, motivoError } from '../../compartido/estado';
import { Footer } from '../../components/footer/footer';
import { HeaderComponent } from '../../components/header/header';
import { TEXTOS_EJERCICIOS } from '../../i18n/ejercicios';
import { I18nService } from '../../i18n/i18n.service';
import { TEXTOS_MANIQUI } from '../../i18n/maniqui';
import { EjercicioPropio, Postura, Posturas } from '../../models/ejercicio-propio';
import { EjerciciosPropiosService } from '../../services/ejercicios-propios.service';
import { ManiquiComponent } from './maniqui/maniqui';
import { ARTICULACIONES, Articulacion, BASES, Base, Vista, girar, subir } from './maniqui/pose';

const PASO_GRADOS = 10;

/** Crear y editar un ejercicio propio: los datos y las dos posturas del maniquí. */
@Component({
  selector: 'app-ejercicio-propio',
  imports: [RouterLink, HeaderComponent, Footer, ManiquiComponent],
  templateUrl: './propio.html',
  styleUrls: ['../../compartido/pagina.css', './ejercicios.css', './propio.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EjercicioPropioComponent implements OnInit {
  private readonly i18n = inject(I18nService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly servicio = inject(EjerciciosPropiosService);
  private readonly maniqui = viewChild(ManiquiComponent);

  protected readonly t = computed(() => TEXTOS_MANIQUI[this.i18n.idiomaActual()]);
  private readonly comunes = computed(() => TEXTOS_EJERCICIOS[this.i18n.idiomaActual()]);
  protected readonly volver = computed(() => this.comunes().volver);
  protected readonly etiquetaMusculo = computed(() => this.comunes().musculo);
  protected readonly etiquetaMaterial = computed(() => this.comunes().material);
  protected readonly musculos = computed(() => Object.entries(this.comunes().musculos));
  protected readonly materiales = computed(() =>
    Object.entries(this.comunes().materiales).filter(([clave]) => clave !== 'bodyweight'),
  );

  protected readonly articulaciones = ARTICULACIONES;
  protected readonly bases = Object.keys(BASES) as Base[];
  protected readonly grados = PASO_GRADOS;

  protected readonly estado = signal<'cargando' | 'listo' | MotivoError>('cargando');
  protected readonly datos = signal({
    id: null as number | null,
    nombre: '',
    musculo: 'chest',
    material: '',
    pasos: '',
  });
  protected readonly posturas = signal<Posturas>({ inicial: BASES.depie, fin: BASES.depie });
  protected readonly editando = signal<keyof Posturas>('inicial');
  protected readonly vista = signal<Vista>('frente');
  protected readonly articulacion = signal<Articulacion>('hombroI');
  protected readonly animando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly aviso = signal<'guardado' | 'errorGuardar' | null>(null);

  protected readonly visible = computed(() =>
    this.animando() ? this.posturas().inicial : this.posturas()[this.editando()],
  );
  protected readonly destino = computed(() => (this.animando() ? this.posturas().fin : null));

  ngOnInit(): void {
    const id = this.ruta.snapshot.paramMap.get('id');
    if (id === null) {
      this.estado.set('listo');
      return;
    }
    this.servicio.detalle(Number(id)).subscribe({
      next: (e) => {
        this.cargar(e);
        this.estado.set('listo');
      },
      error: (error: unknown) => this.estado.set(motivoError(error)),
    });
  }

  protected escribir(campo: 'nombre' | 'musculo' | 'material' | 'pasos', evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    this.datos.update((d) => ({ ...d, [campo]: valor }));
    this.aviso.set(null);
  }

  protected cambiar(postura: Postura): void {
    this.posturas.update((p) => ({ ...p, [this.editando()]: postura }));
    this.aviso.set(null);
  }

  protected elegirArticulacion(evento: Event): void {
    this.articulacion.set((evento.target as HTMLSelectElement).value as Articulacion);
  }

  protected girar(sentido: 1 | -1): void {
    this.cambiar(girar(this.visible(), this.articulacion(), sentido * PASO_GRADOS, this.vista()));
  }

  protected subir(sentido: 1 | -1): void {
    this.cambiar(subir(this.visible(), sentido * 0.05));
  }

  /** La base sustituye la postura que se está editando; el desplegable vuelve a su rótulo. */
  protected partirDe(evento: Event): void {
    const lista = evento.target as HTMLSelectElement;
    this.cambiar(BASES[lista.value as Base]);
    lista.value = '';
  }

  protected copiar(): void {
    this.posturas.update((p) => ({ inicial: p.inicial, fin: p.inicial }));
    this.editando.set('fin');
  }

  protected guardar(): void {
    const { id, nombre, musculo, material, pasos } = this.datos();
    if (!nombre.trim()) return;
    this.guardando.set(true);
    this.aviso.set(null);
    this.servicio
      .guardar({
        id,
        nombre: nombre.trim(),
        musculo,
        material: material || null,
        pasos: pasos.trim() || null,
        posturas: this.posturas(),
        miniatura: this.maniqui()?.miniatura() ?? null,
      })
      .subscribe({
        next: (guardado) => {
          this.guardando.set(false);
          this.aviso.set('guardado');
          this.datos.update((d) => ({ ...d, id: guardado.id }));
          if (id === null) {
            void this.router.navigate(['/ejercicios/propios', guardado.id], { replaceUrl: true });
          }
        },
        error: () => {
          this.guardando.set(false);
          this.aviso.set('errorGuardar');
        },
      });
  }

  protected borrar(): void {
    const id = this.datos().id;
    if (id === null || !confirm(this.t().confirmarBorrar)) return;
    this.servicio.borrar(id).subscribe({
      next: () => void this.router.navigate(['/ejercicios']),
      error: () => this.aviso.set('errorGuardar'),
    });
  }

  private cargar(e: EjercicioPropio): void {
    this.datos.set({
      id: e.id,
      nombre: e.nombre,
      musculo: e.musculo,
      material: e.material ?? '',
      pasos: e.pasos ?? '',
    });
    this.posturas.set(e.posturas);
  }
}
