import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, combineLatest, forkJoin, map, of, startWith, switchMap, tap } from 'rxjs';
import { MotivoError, motivoError } from '../../compartido/estado';
import { Footer } from '../../components/footer/footer';
import { HeaderComponent } from '../../components/header/header';
import { TEXTOS_EJERCICIOS, idiomaCatalogo } from '../../i18n/ejercicios';
import { I18nService } from '../../i18n/i18n.service';
import { Ejercicio, EjercicioResumen } from '../../models/ejercicio';
import { EjerciciosService } from '../../services/ejercicios.service';

type Vista =
  | { estado: 'cargando' }
  | { estado: 'error'; motivo: MotivoError }
  | { estado: 'listo'; ejercicio: Ejercicio; indice: EjercicioResumen[] };

@Component({
  selector: 'app-ficha-ejercicio',
  imports: [RouterLink, HeaderComponent, Footer],
  templateUrl: './ficha.html',
  styleUrls: ['../../compartido/pagina.css', './ejercicios.css', './ficha.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FichaEjercicioComponent {
  private readonly i18n = inject(I18nService);
  private readonly ruta = inject(ActivatedRoute);
  protected readonly servicio = inject(EjerciciosService);

  protected readonly t = computed(() => TEXTOS_EJERCICIOS[this.i18n.idiomaActual()]);
  protected readonly idioma = computed(() => idiomaCatalogo(this.i18n.idiomaActual()));
  /** Con «reducir movimiento» se empieza en la imagen fija; el botón permite verla. */
  private readonly sinMovimiento =
    globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  protected readonly animar = signal(!this.sinMovimiento);
  private readonly intento = signal(0);

  /** switchMap: al saltar entre ejercicios parecidos, la respuesta anterior se descarta. */
  protected readonly vista = toSignal(
    combineLatest([this.ruta.paramMap, toObservable(this.intento)]).pipe(
      tap(() => this.animar.set(!this.sinMovimiento)),
      switchMap(([parametros]) =>
        forkJoin({
          ejercicio: this.servicio.detalle(parametros.get('id') ?? ''),
          // Sin índice la ficha se ve igual, solo faltan los parecidos.
          indice: this.servicio.indice().pipe(catchError(() => of([]))),
        }).pipe(
          map((datos): Vista => ({ estado: 'listo', ...datos })),
          catchError((error: unknown) =>
            of<Vista>({ estado: 'error', motivo: motivoError(error) }),
          ),
          startWith<Vista>({ estado: 'cargando' }),
        ),
      ),
    ),
    { initialValue: { estado: 'cargando' } as Vista },
  );

  protected readonly ficha = computed(() => {
    const vista = this.vista();
    if (vista.estado !== 'listo') return null;
    const { ejercicio, indice } = vista;
    const idioma = this.idioma();
    const t = this.t();
    const nombres = (claves: string[], etiquetas: Record<string, string>) =>
      claves.map((clave) => etiquetas[clave] ?? clave).join(', ');
    const porId = new Map(indice.map((e) => [e.id, e]));
    return {
      nombre: ejercicio.name[idioma] ?? ejercicio.name.en ?? ejercicio.id,
      pasos: ejercicio.steps[idioma] ?? ejercicio.steps.en ?? [],
      principales: nombres(ejercicio.muscles.primary, t.musculos),
      secundarios: nombres(ejercicio.muscles.secondary, t.musculos),
      material: nombres(ejercicio.equipment, t.materiales),
      imagenes: ejercicio.images,
      parecidos: ejercicio.similar.flatMap((id) => porId.get(id) ?? []).slice(0, 6),
    };
  });

  protected reintentar(): void {
    this.intento.update((n) => n + 1);
  }

  protected alternar(): void {
    this.animar.update((v) => !v);
  }
}
