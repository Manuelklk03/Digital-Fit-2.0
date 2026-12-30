import { AceptarTerminosComponent } from './components/aceptar-terminos/aceptar-terminos';
import { AvisoCookiesComponent } from './components/aviso-cookies/aviso-cookies';
import {
  Component,
  DestroyRef,
  afterNextRender,
  inject,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import {
  NavigationCancel,
  NavigationCancellationCode,
  NavigationEnd,
  NavigationError,
  Router,
  RouterOutlet,
} from '@angular/router';
import { filter, take } from 'rxjs';
import { RecorridoComponent } from './compartido/recorrido/recorrido';
import { activarScrollSuave } from './compartido/scroll-suave';
import { activarCursorRaton } from './compartido/cursor-raton';
import { SkeletonComponent } from './components/ui';
import { I18nService } from './i18n/i18n.service';
import { SeoService } from './services/seo';
import { TemaService } from './services/tema.service';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    SkeletonComponent,
    RecorridoComponent,
    AvisoCookiesComponent,
    AceptarTerminosComponent,
  ],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('digital-fit-frontend');
  protected readonly i18n = inject(I18nService);
  /**
   * Verdadero hasta que termina la primera navegación: los guards esperan a `/api/auth/me`, que tarda si el backend está dormido.
   * Si el HTML ya trae la página prerenderizada (/inicio, /login, /register), no se tapa con el esqueleto: desplazaría el contenido (CLS).
   */
  protected readonly primeraCarga = signal(
    !inject(DOCUMENT).querySelector('app-root')?.childElementCount,
  );

  constructor() {
    inject(SeoService); // empieza a aplicar título, descripción y robots por ruta
    inject(TemaService); // aplica el tema guardado (claro, oscuro o el del dispositivo)
    const doc = inject(DOCUMENT);
    const alDestruir = inject(DestroyRef);
    // Solo en el navegador.
    afterNextRender(() => {
      alDestruir.onDestroy(activarCursorRaton(doc));
      alDestruir.onDestroy(activarScrollSuave());
    });
    inject(Router)
      .events.pipe(
        filter(
          (e) =>
            e instanceof NavigationEnd ||
            e instanceof NavigationError ||
            (e instanceof NavigationCancel && !seguiraOtraNavegacion(e)),
        ),
        take(1),
      )
      .subscribe(() => this.primeraCarga.set(false));
  }
}

/**
 * Los guards (authGuard, userGuard...) redirigen con router.navigate() y devuelven false: la navegación se cancela
 * pero otra (al login o a /inicio) ya viene detrás. Hay que mantener el esqueleto hasta que esa termine.
 * shortcut: un guard futuro que devuelva false sin redirigir dejaría el esqueleto en pantalla; devolver un UrlTree lo evita.
 */
function seguiraOtraNavegacion(cancelacion: NavigationCancel): boolean {
  return [
    NavigationCancellationCode.GuardRejected,
    NavigationCancellationCode.SupersededByNewNavigation,
    NavigationCancellationCode.Redirect,
  ].includes(cancelacion.code as NavigationCancellationCode);
}
