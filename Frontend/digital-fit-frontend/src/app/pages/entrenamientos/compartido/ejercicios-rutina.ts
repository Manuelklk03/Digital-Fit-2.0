import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';
import { TEXTOS_EJERCICIOS, idiomaCatalogo } from '../../../i18n/ejercicios';
import { I18nService } from '../../../i18n/i18n.service';
import { PREFIJO_PROPIO } from '../../../models/ejercicio-propio';
import { EjercicioRutina } from '../../../models/entrenamiento';
import { EjerciciosPropiosService } from '../../../services/ejercicios-propios.service';
import { EjerciciosService } from '../../../services/ejercicios.service';

/** Los ejercicios de una rutina, en orden, con enlace a la ficha de cada uno. */
@Component({
  selector: 'app-ejercicios-rutina',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './ejercicios-rutina.css',
  template: `
    @if (filas().length) {
      <section>
        <h2>{{ t().titulo }}</h2>
        <p class="resumen">
          {{ filas().length }} {{ t().encontrados }} · {{ t().estimado }}: ~{{ minutos() }} min
        </p>
        @if (musculos().length) {
          <h3>{{ t().trabajados }}</h3>
          <ul class="musculos">
            @for (m of musculos(); track m.nombre) {
              <li>
                <span>{{ m.nombre }}</span>
                <span class="barra" aria-hidden="true"><i [style.width.%]="m.parte"></i></span>
                <span>{{ m.series }} {{ t().series.toLowerCase() }}</span>
              </li>
            }
          </ul>
        }
        <ol class="lista">
          @for (f of filas(); track $index) {
            <li>
              <a [routerLink]="f.enlace">
                @if (f.imagen) {
                  <img [src]="f.imagen" alt="" width="132" height="163" loading="lazy" />
                }
                <span class="datos">
                  <span class="nombre">{{ f.nombre }}</span>
                  <span>{{ f.series }} × {{ f.repeticiones }}</span>
                  @if (f.descanso !== null) {
                    <span class="apagado">{{ t().descanso }}: {{ f.descanso }}</span>
                  }
                  <span class="apagado">{{ f.musculos }}</span>
                </span>
              </a>
              <details (toggle)="abrir(f.id, $event)">
                <summary>{{ t().pasos }}</summary>
                @if (pasos()[f.id]; as lista) {
                  <ol class="pasos">
                    @for (p of lista; track $index) {
                      <li>{{ p }}</li>
                    }
                  </ol>
                }
              </details>
            </li>
          }
        </ol>
      </section>
    }
  `,
})
export class EjerciciosRutinaComponent {
  private readonly i18n = inject(I18nService);
  private readonly servicio = inject(EjerciciosService);

  readonly ejercicios = input<EjercicioRutina[] | undefined>([]);

  /** Sin índice se muestra el identificador: la ficha sigue siendo accesible. */
  private readonly indice = toSignal(this.servicio.indice().pipe(catchError(() => of([]))), {
    initialValue: [],
  });

  private readonly servicioPropios = inject(EjerciciosPropiosService);
  /** Los propios solo se piden si la rutina lleva alguno. */
  private readonly propios = toSignal(
    toObservable(this.ejercicios).pipe(
      switchMap((lista) =>
        lista?.some((e) => e.ejercicioId.startsWith(PREFIJO_PROPIO))
          ? this.servicioPropios.resumenes()
          : of([]),
      ),
    ),
    { initialValue: [] },
  );

  protected readonly t = computed(() => TEXTOS_EJERCICIOS[this.i18n.idiomaActual()]);
  /** Pasos por identificador; se piden al desplegar cada ejercicio. */
  protected readonly pasos = signal<Record<string, string[]>>({});
  protected readonly filas = computed(() => {
    const idioma = idiomaCatalogo(this.i18n.idiomaActual());
    const porId = new Map(this.indice().map((e) => [e.id, e]));
    const propios = new Map(this.propios().map((e) => [e.id, e]));
    return (this.ejercicios() ?? []).map((e) => {
      const esPropio = e.ejercicioId.startsWith(PREFIJO_PROPIO);
      const datos = esPropio ? propios.get(e.ejercicioId) : porId.get(e.ejercicioId);
      const claves = datos?.m ?? [];
      return {
        id: e.ejercicioId,
        claves,
        musculos: claves.map((m) => this.t().musculos[m] ?? m).join(', '),
        descanso: e.descanso ?? null,
        enlace: esPropio
          ? ['/ejercicios/propios', e.ejercicioId.slice(PREFIJO_PROPIO.length)]
          : ['/ejercicios', e.ejercicioId],
        nombre: datos?.n[idioma] ?? e.ejercicioId,
        imagen: esPropio ? null : this.servicio.miniatura(e.ejercicioId),
        series: e.series,
        repeticiones: e.repeticiones,
      };
    });
  });

  /** Trabajo más descanso de cada serie: 40 s por serie salvo que las repeticiones sean segundos. */
  protected readonly minutos = computed(() => {
    const segundos = this.filas().reduce((total, f) => {
      const trabajo = /^\s*(\d+)\s*s\b/i.exec(f.repeticiones);
      return total + f.series * ((trabajo ? Number(trabajo[1]) : 40) + (f.descanso ?? 60));
    }, 0);
    return Math.max(1, Math.round(segundos / 60));
  });

  /** Series por músculo principal, de más a menos. */
  protected readonly musculos = computed(() => {
    const series = new Map<string, number>();
    for (const f of this.filas()) {
      for (const m of f.claves) series.set(m, (series.get(m) ?? 0) + f.series);
    }
    const mayor = Math.max(...series.values());
    return [...series]
      .sort((a, b) => b[1] - a[1])
      .map(([m, n]) => ({
        nombre: this.t().musculos[m] ?? m,
        series: n,
        parte: (n / mayor) * 100,
      }));
  });

  protected abrir(id: string, evento: Event): void {
    if (!(evento.target as HTMLDetailsElement).open || this.pasos()[id]) return;
    const guardar = (lista: string[]) => this.pasos.update((p) => ({ ...p, [id]: lista }));
    // Sin guardar el fallo: al volver a desplegar se reintenta.
    const fallo = () => (evento.target as HTMLDetailsElement).removeAttribute('open');
    if (id.startsWith(PREFIJO_PROPIO)) {
      this.servicioPropios.detalle(Number(id.slice(PREFIJO_PROPIO.length))).subscribe({
        next: (e) => guardar(e.pasos?.split('\n').filter((p) => p.trim()) ?? []),
        error: fallo,
      });
      return;
    }
    this.servicio.detalle(id).subscribe({
      next: (e) => guardar(e.steps[idiomaCatalogo(this.i18n.idiomaActual())] ?? []),
      error: fallo,
    });
  }
}
