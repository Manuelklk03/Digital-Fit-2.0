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

type Clave =
  | 'titulo'
  | 'texto'
  | 'terminos'
  | 'privacidad'
  | 'aceptar'
  | 'rechazar'
  | 'rechazado'
  | 'volver'
  | 'borrar'
  | 'clave'
  | 'salir'
  | 'error';

const TEXTOS: Record<Idioma, Record<Clave, string>> = {
  es: {
    titulo: 'Acepta los términos',
    texto:
      'Para seguir usando Digital-FIT tienes que aceptar las normas. Quien insulte o acose puede ser bloqueado o eliminado.',
    terminos: 'Términos de uso',
    privacidad: 'Privacidad',
    aceptar: 'Acepto los términos',
    rechazar: 'No acepto',
    rechazado:
      'Sin aceptar los términos no puedes usar Digital-FIT. Puedes volver y marcarlo, cerrar sesión o borrar tu cuenta.',
    volver: 'Volver',
    borrar: 'Borrar mi cuenta',
    clave: 'Tu contraseña',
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
    rechazar: 'No accepte',
    rechazado:
      'Sense acceptar els termes no pots usar Digital-FIT. Pots tornar i marcar-ho, tancar la sessió o esborrar el compte.',
    volver: 'Tornar',
    borrar: 'Esborrar el meu compte',
    clave: 'La teua contrasenya',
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
    rechazar: 'I do not accept',
    rechazado:
      'You cannot use Digital-FIT without accepting the terms. Go back and accept, log out or delete your account.',
    volver: 'Go back',
    borrar: 'Delete my account',
    clave: 'Your password',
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
    rechazar: 'Je refuse',
    rechazado:
      'Sans accepter les conditions, vous ne pouvez pas utiliser Digital-FIT. Revenez les accepter, déconnectez-vous ou supprimez votre compte.',
    volver: 'Retour',
    borrar: 'Supprimer mon compte',
    clave: 'Votre mot de passe',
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
        <p>{{ rechazado() ? tx.rechazado : tx.texto }}</p>
        <p class="enlaces">
          <a routerLink="/terminos">{{ tx.terminos }}</a>
          <a routerLink="/privacidad">{{ tx.privacidad }}</a>
        </p>
        <output role="alert">{{ fallo() ? tx.error : '' }}</output>
        @if (rechazado()) {
          <div class="botones">
            <button df-button type="button" (click)="rechazado.set(false)">{{ tx.volver }}</button>
            <button df-button variant="ghost" type="button" (click)="salir()">
              {{ tx.salir }}
            </button>
          </div>
          <form class="botones" (submit)="borrar($event, clave.value)">
            <input
              #clave
              type="password"
              autocomplete="current-password"
              [attr.aria-label]="tx.clave"
              [placeholder]="tx.clave"
            />
            <button df-button variant="danger" type="submit">{{ tx.borrar }}</button>
          </form>
        } @else {
          <div class="botones">
            <button df-button type="button" (click)="aceptar()">{{ tx.aceptar }}</button>
            <button df-button variant="ghost" type="button" (click)="rechazado.set(true)">
              {{ tx.rechazar }}
            </button>
          </div>
        }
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
  protected readonly rechazado = signal(false);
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
      // Se recarga para que la página pida los datos que el servidor negaba.
      next: () => this.auth.me().subscribe(() => this.recargar()),
      error: () => this.fallo.set(true),
    });
  }

  protected recargar(): void {
    const url = this.router.url;
    this.router
      .navigateByUrl('/terminos', { skipLocationChange: true })
      .then(() => this.router.navigateByUrl(url));
  }

  protected borrar(evento: Event, password: string): void {
    evento.preventDefault();
    this.fallo.set(false);
    this.auth.borrarCuenta(password).subscribe({
      next: () => this.volverAlAcceso(),
      error: () => this.fallo.set(true),
    });
  }

  protected salir(): void {
    this.auth.logout().subscribe(() => this.volverAlAcceso());
  }

  /** La próxima cuenta que entre empieza por la pregunta, no por el rechazo. */
  private volverAlAcceso(): void {
    this.rechazado.set(false);
    this.fallo.set(false);
    this.router.navigate(['/login']);
  }
}
