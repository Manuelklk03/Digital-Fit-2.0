import { TEXTOS_TERMINOS } from '../../i18n/terminos';
import { Component, inject, ChangeDetectionStrategy, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MarcaComponent } from '../marca/marca';
import { I18nService } from '../../i18n/i18n.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { TEXTOS_PRIVACIDAD } from '../../i18n/privacidad';
import { AuthService } from '../../services/auth-service';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, MarcaComponent],
  templateUrl: './footer.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './footer.css',
})
export class Footer {
  protected readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  protected readonly usuario = toSignal(this.auth.usuario$, { initialValue: null });

  readonly tituloTerminos = computed(() => TEXTOS_TERMINOS[this.i18n.idiomaActual()].titulo);
  protected readonly enlacePrivacidad = computed(
    () => TEXTOS_PRIVACIDAD[this.i18n.idiomaActual()].enlace,
  );
  protected readonly anio = new Date().getFullYear();
  protected readonly urlCodigo = 'https://github.com/Manuelklk03/Digital-Fit-2.0';
  protected readonly urlLicenciaMapa = 'https://www.openstreetmap.org/copyright';
}
