import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { I18nService } from '../../i18n/i18n.service';
import { Idioma } from '../../i18n/i18n.types';
import { AuthService } from '../../services/auth-service';
import { ButtonComponent } from '../ui';

const TEXTOS: Record<
  Idioma,
  Record<'titulo' | 'texto' | 'terminos' | 'privacidad' | 'aceptar' | 'salir' | 'error', string>
> = {
  es: {
    titulo: 'Acepta los términos',
    texto:
      'Para seguir usando Digital-FIT tienes que aceptar las normas. Quien insulte o acose puede ser bloqueado o eliminado.',
    terminos: 'Términos de uso',
    privacidad: 'Privacidad',
    aceptar: 'Acepto los términos',
    salir: 'Cerrar sesión',
    error: 'No se ha podido guardar. Inténtalo otra vez.',
  },
  ca: {
    titulo: 'Accepta els termes',
    texto:
      'Per a continuar usant Digital-FIT has d’acceptar les normes. Qui insulte o assetge pot ser bloquejat o eliminat.',
    terminos: 'Termes d’ús',
    privacidad: 'Privacitat',
    aceptar: 'Accepte els termes',
    salir: 'Tancar la sessió',
    error: 'No s’ha pogut guardar. Torna-ho a provar.',
  },
  en: {
    titulo: 'Accept the terms',
    texto:
      'To keep using Digital-FIT you have to accept the rules. Insulting or harassing others can get your account blocked or deleted.',
    terminos: 'Terms of use',
    privacidad: 'Privacy',
    aceptar: 'I accept the terms',
    salir: 'Log out',
    error: 'Could not save. Try again.',
  },
  fr: {
    titulo: 'Acceptez les conditions',
    texto:
      'Pour continuer à utiliser Digital-FIT, acceptez les règles. Insulter ou harceler peut entraîner le blocage ou la suppression du compte.',
    terminos: 'Conditions d’utilisation',
    privacidad: 'Confidentialité',
    aceptar: 'J’accepte les conditions',
    salir: 'Se déconnecter',
    error: 'Enregistrement impossible. Réessayez.',
  },
};

/** Pide los términos a las cuentas anteriores a ellos. No tapa las páginas donde se leen. */
@Component({
  selector: 'app-aceptar-terminos',
  imports: [RouterLink, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './aceptar-terminos.css',
  template: `
    @if (pendiente()) {
      @let tx = t();
      <dialog
        #dialogo
        aria-labelledby="titulo-aceptar"
        data-lenis-prevent
        (cancel)="$event.preventDefault()"
        (close)="abrir()"
      >
        <h2 id="titulo-aceptar">{{ tx.titulo }}</h2>
        <p>{{ tx.texto }}</p>
        <p class="enlaces">
          <a routerLink="/terminos">{{ tx.terminos }}</a>
          <a routerLink="/privacidad">{{ tx.privacidad }}</a>
        </p>
        <output role="alert">{{ fallo() ? tx.error : '' }}</output>
        <div class="botones">
          <button df-button type="button" (click)="aceptar()">{{ tx.aceptar }}</button>
          <button df-button variant="ghost" type="button" (click)="salir()">{{ tx.salir }}</button>
        </div>
      </dialog>
    }
  `,
})
export class AceptarTerminosComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly dialogo = viewChild<ElementRef<HTMLDialogElement>>('dialogo');
  private readonly usuario = toSignal(this.auth.usuario$);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: '' },
  );

  protected readonly t = computed(() => TEXTOS[this.i18n.idiomaActual()]);
  protected readonly fallo = signal(false);
  protected readonly pendiente = computed(
    () =>
      this.usuario()?.terminosAceptados === false && !/^\/(terminos|privacidad)/.test(this.url()),
  );

  constructor() {
    effect(() => this.abrir());
  }

  /** También la vuelve a abrir si el navegador la cierra con Escape. */
  protected abrir(): void {
    const d = this.dialogo()?.nativeElement;
    if (!d || d.open || !this.pendiente()) return;
    // jsdom no tiene showModal.
    if (d.showModal) d.showModal();
    else d.setAttribute('open', '');
  }

  protected aceptar(): void {
    this.fallo.set(false);
    this.auth.aceptarTerminos().subscribe({
      next: () => this.auth.me().subscribe(),
      error: () => this.fallo.set(true),
    });
  }

  protected salir(): void {
    this.auth.logout().subscribe(() => this.router.navigate(['/login']));
  }
}
