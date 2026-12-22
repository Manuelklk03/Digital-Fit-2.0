import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BadgeComponent, BadgeVariant } from '../../../components/ui';
import { I18nService } from '../../../i18n/i18n.service';
import { Entrenamiento, Nivel, NIVELES } from '../../../models/entrenamiento';
import { IconoCategoriaComponent } from './icono-categoria';

export const VARIANTE_NIVEL: Record<Nivel, BadgeVariant> = {
  PRINCIPIANTE: 'accent',
  INTERMEDIO: 'neutral',
  AVANZADO: 'warning',
  EXPERTO: 'danger',
};

/** Tablilla de un entrenamiento: tipo, duración, nivel, título enlazado al detalle y acciones. */
@Component({
  selector: 'app-tarjeta-entrenamiento',
  imports: [RouterLink, BadgeComponent, IconoCategoriaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let t = i18n.t().entrenamientos;
    @let e = entrenamiento();
    <article class="tablilla">
      <header class="cabecera">
        <app-icono-categoria [categoria]="e.categoria" />
        <p class="duracion">
          <strong>{{ e.duracionEnMinutos }}</strong> {{ t.minutos }}
        </p>
      </header>
      <h3>
        <a [routerLink]="ruta()">{{ e.nombre }}</a>
      </h3>
      <div class="chips">
        <span df-badge badgeStyle="outline">{{ t.categorias[e.categoria] }}</span>
        <ng-content select="[chip]" />
      </div>
      <p class="nivel">
        <span class="barras" aria-hidden="true">
          @for (n of niveles; track n; let i = $index) {
            <span [class.llena]="i <= niveles.indexOf(e.nivel)"></span>
          }
        </span>
        {{ t.niveles[e.nivel] }}
      </p>
      <p class="descripcion">{{ e.descripcion || t.sinDescripcion }}</p>
      <ng-content select="[meta]" />
      <div class="acciones"><ng-content /></div>
    </article>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .tablilla {
        height: 100%;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 22px;
        background: var(--df-surface);
        border: 1px solid var(--df-border);
        border-radius: 6px;
        box-shadow:
          inset 0 0 0 4px var(--df-surface),
          inset 0 0 0 5px var(--df-border);
        transition:
          border-color var(--df-transition-fast),
          transform var(--df-transition-fast);
      }
      .tablilla:hover,
      .tablilla:focus-within {
        border-color: var(--df-primary);
        transform: translateY(-2px);
      }
      @media (prefers-reduced-motion: reduce) {
        .tablilla:hover,
        .tablilla:focus-within {
          transform: none;
        }
      }
      .cabecera {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .duracion {
        margin: 0;
        font-size: 12px;
        color: var(--df-text-muted);
      }
      .duracion strong {
        font-family: var(--df-font-display);
        font-size: 30px;
        color: var(--df-text);
      }
      h3 {
        margin: 0;
        font-family: var(--df-font-display);
        font-size: 18px;
        letter-spacing: 0.04em;
        line-height: 1.3;
      }
      h3 a {
        color: var(--df-text);
        text-decoration: none;
        border-radius: 4px;
      }
      h3 a:hover {
        text-decoration: underline;
        text-underline-offset: 3px;
      }
      h3 a:focus-visible {
        outline: 2px solid var(--df-border-focus);
        outline-offset: 2px;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .nivel {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0;
        font-size: 13px;
        font-weight: 600;
        color: var(--df-text-muted);
      }
      .barras {
        display: flex;
        align-items: flex-end;
        gap: 3px;
      }
      .barras span {
        width: 5px;
        height: 14px;
        border-radius: 2px;
        background: var(--df-surface-active);
      }
      .barras span.llena {
        background: var(--df-primary);
      }
      .descripcion {
        margin: 0;
        font-size: 14px;
        line-height: 1.5;
        color: var(--df-text-muted);
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .acciones {
        margin-top: auto;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        padding-top: 4px;
      }
    `,
  ],
})
export class TarjetaEntrenamientoComponent {
  readonly i18n = inject(I18nService);
  readonly entrenamiento = input.required<Entrenamiento>();
  readonly ruta = input.required<(string | number)[]>();
  readonly niveles = NIVELES;
}
