import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { catchError, EMPTY, filter, map, of, switchMap } from 'rxjs';
import { I18nService } from '../../i18n/i18n.service';
import { AuthService } from '../../services/auth-service';
import { PASOS, RecorridoService } from '../../services/recorrido.service';

interface Foco {
  top: number;
  left: number;
  width: number;
  height: number;
}

const MARGEN = 8;
/** Cada cuánto se busca y se vuelve a medir el objetivo: aguanta cargas y animaciones. */
const LATIDO_MS = 200;

/** Ilumina una parte real de la página y la explica; no bloquea los clics de debajo. */
@Component({
  selector: 'app-recorrido',
  templateUrl: './recorrido.html',
  styleUrl: './recorrido.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'recorrido.terminar()' },
})
export class RecorridoComponent {
  readonly i18n = inject(I18nService);
  readonly recorrido = inject(RecorridoService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly documento = inject(DOCUMENT);
  private readonly esNavegador = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly titulo = viewChild<ElementRef<HTMLElement>>('titulo');

  readonly foco = signal<Foco | null>(null);
  /** El bocadillo va abajo salvo que lo iluminado esté ahí. */
  readonly arriba = signal(false);
  private desplazado = false;
  private abierto = false;

  constructor() {
    if (!this.esNavegador) return;

    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        map((e) => (e as NavigationEnd).urlAfterRedirects.split(/[?#]/)[0]),
        // Cada navegación cancela la consulta de sesión anterior: no puede reabrirlo tarde.
        switchMap((ruta) => {
          this.seguir(ruta);
          if (ruta !== '/dashboard' && ruta !== '/inicio' && ruta !== '/') return EMPTY;
          return this.auth.me().pipe(
            catchError(() => of(null)),
            map((usuario) => ({ ruta, usuario })),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe(({ ruta, usuario }) => {
        if (ruta === '/dashboard') {
          if (usuario?.rol === 'USER') this.recorrido.iniciarSiEsNuevo(usuario.username);
        } else if (!usuario) {
          this.recorrido.iniciarSiEsNuevo(null);
        }
      });

    // Al cambiar de paso se va a su pantalla y se enfoca el bocadillo.
    effect(() => {
      const paso = this.recorrido.paso();
      untracked(() => {
        this.foco.set(null);
        this.desplazado = false;
        if (!paso) {
          if (this.abierto) this.devolverFoco();
          this.abierto = false;
          return;
        }
        this.abierto = true;
        if (this.router.url.split(/[?#]/)[0] !== paso.ruta) {
          void this.router.navigate([paso.ruta], { queryParams: paso.consulta });
        }
        setTimeout(() => this.titulo()?.nativeElement.focus({ preventScroll: true }));
      });
    });

    const latido = setInterval(() => this.medir(), LATIDO_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(latido));
  }

  /** Si la persona se va por su cuenta: a la pantalla de otro paso, se sigue; a cualquier otra, se cierra. */
  private seguir(ruta: string): void {
    const paso = this.recorrido.paso();
    if (!paso || paso.ruta === ruta) return;
    if (ruta === '/login' || ruta === '/register') return this.recorrido.abandonar();
    const otro = PASOS[this.recorrido.tipo()!].findIndex((p) => p.ruta === ruta);
    if (otro >= 0) this.recorrido.ir(otro);
    else this.recorrido.terminar();
  }

  private devolverFoco(): void {
    const principal = this.documento.querySelector<HTMLElement>('main');
    principal?.setAttribute('tabindex', '-1');
    principal?.focus({ preventScroll: true });
  }

  /** El último paso cierra el recorrido y devuelve al inicio: «Hoy» con cuenta, la portada sin ella. */
  avanzar(): void {
    if (this.recorrido.indice() + 1 < this.recorrido.total()) return this.recorrido.siguiente();
    const inicio = this.recorrido.tipo() === 'usuario' ? '/dashboard' : '/inicio';
    this.recorrido.terminar();
    void this.router
      .navigate([inicio])
      .then(() => this.documento.defaultView?.scrollTo?.({ top: 0 }));
  }

  medir(): void {
    const paso = this.recorrido.paso();
    const objetivo = paso && this.documento.querySelector<HTMLElement>(paso.objetivo);
    const caja = objetivo?.getBoundingClientRect();
    if (!objetivo || !caja || (!caja.width && !caja.height)) {
      this.foco.set(null);
      return;
    }
    const alto = this.documento.defaultView!.innerHeight;
    if (!this.desplazado) {
      this.desplazado = true;
      // Solo se desplaza si no se ve ya.
      if (caja.top < 0 || caja.top > alto * 0.5) {
        objetivo.scrollIntoView?.({ block: caja.height > alto * 0.6 ? 'start' : 'center' });
      }
      return;
    }
    const nuevo = {
      top: caja.top - MARGEN,
      left: caja.left - MARGEN,
      width: caja.width + MARGEN * 2,
      // Nunca tapa toda la pantalla: el bocadillo necesita sitio.
      height: Math.min(caja.height + MARGEN * 2, alto * 0.6),
    };
    const previo = this.foco();
    if (
      previo &&
      previo.top === nuevo.top &&
      previo.left === nuevo.left &&
      previo.width === nuevo.width &&
      previo.height === nuevo.height
    ) {
      return;
    }
    this.foco.set(nuevo);
    this.arriba.set(nuevo.top + nuevo.height / 2 > alto / 2);
  }

  textoPaso(): string {
    return this.i18n
      .t()
      .recorrido.paso.replace('{n}', String(this.recorrido.indice() + 1))
      .replace('{total}', String(this.recorrido.total()));
  }
}
