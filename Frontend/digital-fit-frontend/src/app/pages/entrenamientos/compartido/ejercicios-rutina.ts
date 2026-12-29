import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { TEXTOS_EJERCICIOS, idiomaCatalogo } from '../../../i18n/ejercicios';
import { I18nService } from '../../../i18n/i18n.service';
import { EjercicioRutina } from '../../../models/entrenamiento';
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
      background: #fff;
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
              <a [routerLink]="['/ejercicios', f.id]">
                <img [src]="f.imagen" alt="" width="48" height="60" loading="lazy" />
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

  protected readonly titulo = computed(() => TEXTOS_EJERCICIOS[this.i18n.idiomaActual()].titulo);
  protected readonly filas = computed(() => {
    const idioma = idiomaCatalogo(this.i18n.idiomaActual());
    const porId = new Map(this.indice().map((e) => [e.id, e]));
    return (this.ejercicios() ?? []).map((e) => ({
      id: e.ejercicioId,
      nombre: porId.get(e.ejercicioId)?.n[idioma] ?? e.ejercicioId,
      imagen: this.servicio.miniatura(e.ejercicioId),
      series: e.series,
      repeticiones: e.repeticiones,
    }));
  });
}
