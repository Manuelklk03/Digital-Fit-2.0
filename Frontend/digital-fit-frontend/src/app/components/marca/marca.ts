import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Marca de Digital-FIT: columna dórica (máscara sobre currentColor, así sigue al tema) y el nombre en
 * serif de capitales. Sustituye al PNG blanco, que no se veía sobre el papel del tema claro.
 */
@Component({
  selector: 'app-marca',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="marca-icono" aria-hidden="true"></span>
    <span class="marca-texto">Digital<span class="marca-guion">-</span>FIT</span>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        color: var(--df-text);
        line-height: 1;
      }
      .marca-icono {
        flex: 0 0 auto;
        width: 14px;
        height: 34px;
        background-color: var(--df-primary);
        -webkit-mask: url('/assets/griego/svg/columna-icono.svg') center / contain no-repeat;
        mask: url('/assets/griego/svg/columna-icono.svg') center / contain no-repeat;
      }
      .marca-texto {
        font-family: var(--df-font-display);
        font-size: 1.125rem;
        font-weight: 700;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        white-space: nowrap;
      }
      .marca-guion {
        color: var(--df-primary);
      }
    `,
  ],
})
export class MarcaComponent {}
