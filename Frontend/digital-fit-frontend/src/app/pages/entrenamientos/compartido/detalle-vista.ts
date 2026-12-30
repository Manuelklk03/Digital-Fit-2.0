import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BadgeComponent, ButtonComponent, CardComponent } from '../../../components/ui';
import { MigasComponent } from '../../../components/migas/migas';
import { I18nService } from '../../../i18n/i18n.service';
import { Entrenamiento } from '../../../models/entrenamiento';
import { EstadoCarga, MotivoError } from '../../../compartido/estado';
import { ErrorDetalleComponent } from '../../../compartido/error-detalle';
import { VARIANTE_NIVEL } from './tarjeta-entrenamiento';
import { IconoCategoriaComponent } from './icono-categoria';

/**
 * Vista común del detalle de un entrenamiento (base, propio o de comunidad): volver, estados de carga
 * y error y ficha. Slots: `app-alert`, `[chip]` y las acciones; `datosExtra` añade filas a la ficha (contenido por defecto).
 */
@Component({
  selector: 'app-detalle-vista',
  imports: [
    RouterLink,
    BadgeComponent,
    ButtonComponent,
    CardComponent,
    ErrorDetalleComponent,
    MigasComponent,
    IconoCategoriaComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../../../compartido/pagina.css',
  styles: `
    .detalle {
      padding: 8px;
    }
    .cabecera-detalle {
      display: flex;
      align-items: center;
      gap: 14px;
      font-family: var(--df-font-display);
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    @media (max-width: 420px) {
      .cabecera-detalle {
        gap: 10px;
        font-size: 1.3rem;
        letter-spacing: 0.01em;
      }
    }
    .datos {
      padding-block: 14px;
      border-block: 3px double var(--df-border);
    }
    .detalle .acciones {
      position: sticky;
      bottom: 0;
      padding-block: 12px;
      background: var(--df-surface);
      border-top: 1px solid var(--df-border);
    }
    .detalle .acciones:empty {
      display: none;
    }
  `,
  template: `
    @let t = i18n.t().entrenamientos;
    <app-migas />
    <a df-button variant="ghost" size="sm" class="volver" [routerLink]="volver()"
      ><span aria-hidden="true">←</span> {{ t.volverListado }}</a
    >
    <ng-content select="app-alert" />

    @switch (estado()) {
      @case ('cargando') {
        <div role="status">
          <span class="sr-only">{{ i18n.t().comun.cargando }}</span>
          <div class="esqueleto" aria-hidden="true"></div>
        </div>
      }
      @case ('error') {
        <app-error-detalle [motivo]="motivoError()" (reintentar)="reintentar.emit()" />
      }
      @default {
        @if (entrenamiento(); as e) {
          <app-card>
            <article class="detalle">
              <div class="chips">
                <span df-badge variant="primary" [dot]="true">{{ badge() }}</span>
                <span df-badge badgeStyle="outline">{{ t.categorias[e.categoria] }}</span>
                <span df-badge [variant]="varianteNivel[e.nivel]">{{ t.niveles[e.nivel] }}</span>
                <ng-content select="[chip]" />
              </div>
              <h1 class="cabecera-detalle">
                <app-icono-categoria [categoria]="e.categoria" />{{ e.nombre }}
              </h1>
              <dl class="datos">
                <div class="dato">
                  <dt>{{ t.campoDuracion }}</dt>
                  <dd class="num">{{ e.duracionEnMinutos }} {{ t.minutos }}</dd>
                </div>
                @for (d of datosExtra(); track d.etiqueta) {
                  <div class="dato">
                    <dt>{{ d.etiqueta }}</dt>
                    <dd>{{ d.valor }}</dd>
                  </div>
                }
              </dl>
              <section>
                <h2 class="subtitulo">{{ t.campoDescripcion }}</h2>
                <p class="texto-largo">{{ e.descripcion || t.sinDescripcion }}</p>
              </section>
              <ng-content select="app-ejercicios-rutina, app-editor-ejercicios" />
              <div class="acciones"><ng-content /></div>
            </article>
          </app-card>
        }
      }
    }
  `,
  host: { style: 'display: contents' },
})
export class DetalleVistaComponent {
  readonly i18n = inject(I18nService);
  readonly estado = input.required<EstadoCarga>();
  readonly motivoError = input<MotivoError>('conexion');
  readonly entrenamiento = input.required<Entrenamiento | null>();
  readonly badge = input.required<string>();
  readonly volver = input.required<string>();
  readonly datosExtra = input<{ etiqueta: string; valor: string }[]>([]);
  readonly reintentar = output<void>();
  readonly varianteNivel = VARIANTE_NIVEL;
}
