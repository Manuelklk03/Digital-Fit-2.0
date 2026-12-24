import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { EntradaService } from '../../entrada/entrada.service';
import { I18nService } from '../../i18n/i18n.service';
import { TEXTOS_PRIVACIDAD } from '../../i18n/privacidad';

const CLAVE = 'digitalfit_cookies';

/** Informa de las cookies necesarias. No bloquea la página porque no hay nada opcional que aceptar. */
@Component({
  selector: 'app-aviso-cookies',
  imports: [RouterLink],
  template: `
    @if (visible() && !entrada.activa()) {
      @let t = textos();
      <aside class="aviso-cookies" [attr.aria-label]="t.enlace">
        <p>
          {{ t.aviso }} <a routerLink="/privacidad">{{ t.mas }}</a>
        </p>
        <button type="button" (click)="aceptar()">{{ t.entendido }}</button>
      </aside>
    }
  `,
  styles: `
    .aviso-cookies {
      position: fixed;
      inset: auto var(--df-space-md) var(--df-space-md);
      z-index: 1100;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: var(--df-space-md);
      max-width: 44rem;
      margin-inline: auto;
      padding: var(--df-space-md);
      border: 1px solid var(--df-border);
      border-radius: var(--df-radius-lg);
      background: var(--df-surface);
      color: var(--df-text);
      box-shadow: 0 8px 24px var(--df-shadow-color);
    }

    p {
      flex: 1 1 16rem;
      margin: 0;
    }

    a {
      color: var(--df-primary);
    }

    button {
      min-height: 44px;
      padding: 0 var(--df-space-lg);
      border: 1px solid var(--df-primary);
      border-radius: var(--df-radius-lg);
      background: transparent;
      color: var(--df-text);
      font: inherit;
      cursor: var(--df-cursor-accion, pointer);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvisoCookiesComponent {
  private readonly i18n = inject(I18nService);
  /** El aviso espera a que termine la entrada 3D. */
  readonly entrada = inject(EntradaService);
  private readonly navegador = isPlatformBrowser(inject(PLATFORM_ID));
  readonly textos = computed(() => TEXTOS_PRIVACIDAD[this.i18n.idiomaActual()]);
  readonly visible = signal(this.navegador && !aceptado());

  aceptar(): void {
    this.visible.set(false);
    try {
      localStorage.setItem(CLAVE, '1');
    } catch {
      // Sin almacenamiento, el aviso volverá en la próxima visita.
    }
  }
}

function aceptado(): boolean {
  try {
    return localStorage.getItem(CLAVE) === '1';
  } catch {
    return false;
  }
}
