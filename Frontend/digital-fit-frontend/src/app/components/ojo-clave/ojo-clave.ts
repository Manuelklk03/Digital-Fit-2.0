import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { I18nService } from '../../i18n/i18n.service';

/** Botón para ver u ocultar una contraseña. Va dentro de una caja con `position: relative`, junto a su único campo. */
@Component({
  selector: 'app-ojo-clave',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      [attr.aria-label]="
        visible() ? i18n.t().auth.ocultarContrasena : i18n.t().auth.mostrarContrasena
      "
      [attr.aria-pressed]="visible()"
      (click)="alternar()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
        @if (visible()) {
          <path d="M4 4l16 16" />
        }
      </svg>
    </button>
  `,
  styles: `
    :host {
      position: absolute;
      right: 2px;
      top: 50%;
      transform: translateY(-50%);
    }
    button {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      padding: 0;
      background: none;
      border: 0;
      border-radius: 4px;
      color: var(--df-ojo-color, var(--df-text-muted));
      cursor: var(--df-cursor-accion, pointer);
    }
    button:focus-visible {
      outline: 2px solid currentColor;
      outline-offset: -2px;
    }
    svg {
      width: 20px;
      height: 20px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.6;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class OjoClaveComponent {
  protected readonly i18n = inject(I18nService);
  private readonly yo = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly visible = signal(false);

  protected alternar(): void {
    this.visible.update((v) => !v);
    const campo = this.yo.nativeElement.parentElement?.querySelector('input');
    if (campo) campo.type = this.visible() ? 'text' : 'password';
  }
}
