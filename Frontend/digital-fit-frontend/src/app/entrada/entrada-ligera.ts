import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18nService } from '../i18n/i18n.service';
import { EntradaService } from './entrada.service';

/**
 * Entrada para equipos sin aceleración gráfica, donde la escena 3D va a tirones: la imagen del templo y el rótulo,
 * solo con CSS. Es decorativa; cualquier tecla o toque la cierra.
 */
@Component({
  selector: 'app-entrada-ligera',
  templateUrl: './entrada-ligera.html',
  styleUrl: './entrada-ligera.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:keydown)': 'cerrar()' },
})
export class EntradaLigeraComponent {
  protected readonly i18n = inject(I18nService);
  private readonly entrada = inject(EntradaService);

  protected cerrar(): void {
    this.entrada.terminar();
  }

  /** Solo el fundido de la capa la retira, no las animaciones de sus hijos. */
  protected alAcabar(evento: Event): void {
    if (evento.target === evento.currentTarget) {
      this.cerrar();
    }
  }
}
