import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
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
  styles: `
    h2 {
      margin: 18px 0 4px;
      font-size: 13px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--df-text-muted);
    }
    ol {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    a {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 0;
      border-bottom: 1px solid var(--df-border);
      color: inherit;
      text-decoration: none;
    }
    img {
      flex: none;
      border-radius: 6px;
      background: radial-gradient(light-dark(#fffaf0, #57503f), var(--df-surface) 80%);
      object-fit: contain;
    }
    .nombre {
      flex: 1;
      overflow-wrap: anywhere;
    }
    .dosis {
      color: var(--df-text-muted);
      white-space: nowrap;
    }
  `,
  template: `
    @if (filas().length) {
      <section>
        <h2 class="subtitulo">{{ titulo() }}</h2>
        <ol>
          @for (f of filas(); track $index) {
            <li>
              <a [routerLink]="f.enlace">
                @if (f.imagen) {
                  <img [src]="f.imagen" alt="" width="48" height="60" loading="lazy" />
                }
                <span class="nombre">{{ f.nombre }}</span>
                <span class="dosis">{{ f.series }} × {{ f.repeticiones }}</span>
              </a>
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

  protected readonly titulo = computed(() => TEXTOS_EJERCICIOS[this.i18n.idiomaActual()].titulo);
  protected readonly filas = computed(() => {
    const idioma = idiomaCatalogo(this.i18n.idiomaActual());
    const porId = new Map(this.indice().map((e) => [e.id, e]));
    const propios = new Map(this.propios().map((e) => [e.id, e]));
    return (this.ejercicios() ?? []).map((e) => {
      const esPropio = e.ejercicioId.startsWith(PREFIJO_PROPIO);
      const datos = esPropio ? propios.get(e.ejercicioId) : porId.get(e.ejercicioId);
      return {
        enlace: esPropio
          ? ['/ejercicios/propios', e.ejercicioId.slice(PREFIJO_PROPIO.length)]
          : ['/ejercicios', e.ejercicioId],
        nombre: datos?.n[idioma] ?? e.ejercicioId,
        imagen: esPropio
          ? (propios.get(e.ejercicioId)?.miniatura ?? null)
          : this.servicio.miniatura(e.ejercicioId),
        series: e.series,
        repeticiones: e.repeticiones,
      };
    });
  });
}
