import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  afterNextRender,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { I18nService } from '../i18n/i18n.service';
import { EntradaService } from './entrada.service';
import { DURACION_ENTRADA, EscenaEntrada } from './escena/tipos';

/** Desde este instante de la línea de tiempo el formulario de login aparece sobre la escena. */
const INSTANTE_REVELAR = 7;
/** Tiempo del fundido final de la capa antes de quitarla del DOM (coincide con la transición del CSS). */
const FUNDIDO_SALIDA_MS = 1000;

const lim = (x: number): number => Math.min(1, Math.max(0, x));
const suave = (x: number): number => x * x * (3 - 2 * x);

/**
 * Entrada cinemática al templo: la cámara recorre el camino, se abre la puerta y llega al interior donde está el login.
 * Se pinta sobre la página de login y se retira sola al terminar. Three.js y la escena se descargan en un chunk aparte
 * justo al mostrarla: quien no la ve (con sesión, ya vista, sin WebGL, movimiento reducido) no descarga nada de esto.
 */
@Component({
  selector: 'app-entrada-templo',
  templateUrl: './entrada-templo.html',
  styleUrl: './entrada-templo.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntradaTemploComponent implements OnDestroy {
  protected readonly i18n = inject(I18nService);
  private readonly entrada = inject(EntradaService);
  private readonly zona = inject(NgZone);

  private readonly lienzo = viewChild.required<ElementRef<HTMLCanvasElement>>('lienzo');
  private readonly titulo = viewChild.required<ElementRef<HTMLElement>>('titulo');
  private readonly destello = viewChild.required<ElementRef<HTMLElement>>('destello');
  private readonly progreso = viewChild.required<ElementRef<HTMLElement>>('progreso');

  /** El login ya puede mostrarse encima. `true` si el usuario saltó la entrada (para llevar el foco al formulario). */
  readonly revelar = output<boolean>();
  /** La capa terminó de desvanecerse y se puede quitar. */
  readonly terminada = output<void>();

  protected readonly listo = signal(false);
  protected readonly revelado = signal(false);
  protected readonly saliendo = signal(false);
  protected readonly sonando = signal(true);

  private escena: EscenaEntrada | null = null;
  private destruido = false;
  private saltado = false;
  private temporizadorSalida: ReturnType<typeof setTimeout> | null = null;

  private readonly alTeclado = (e: KeyboardEvent): void => {
    if (this.revelado()) {
      return;
    }
    const sobreControl = e.target instanceof Element && !!e.target.closest('a, button, input');
    if (e.key === 'Escape' || ((e.key === 'Enter' || e.key === ' ') && !sobreControl)) {
      e.preventDefault();
      this.saltar();
    }
  };

  constructor() {
    afterNextRender(() => {
      void this.arrancar();
    });
  }

  protected saltar(): void {
    if (this.revelado() || !this.escena) {
      return;
    }
    this.saltado = true;
    this.escena.saltar();
  }

  ngOnDestroy(): void {
    this.destruido = true;
    removeEventListener('keydown', this.alTeclado);
    if (this.temporizadorSalida) {
      clearTimeout(this.temporizadorSalida);
    }
    this.escena?.destruir();
    this.escena = null;
  }

  private async arrancar(): Promise<void> {
    try {
      // Chunk aparte: aquí es donde se descarga Three.js.
      const { crearEscena } = await import('./escena/crear-escena');
      if (this.destruido) {
        return;
      }
      const escena = await this.zona.runOutsideAngular(() =>
        crearEscena({
          lienzo: this.lienzo().nativeElement,
          rutaAssets: '/assets/entrada/',
          velocidad: 1,
          alFotograma: (t, fundido) => this.alFotograma(t, fundido),
          alTerminar: () => this.zona.run(() => this.retirar()),
          alCambiarSonido: (sonando) => this.zona.run(() => this.sonando.set(sonando)),
        }),
      );
      if (this.destruido) {
        escena.destruir();
        return;
      }
      this.escena = escena;
      this.entrada.marcarVista();
      this.listo.set(true);
      addEventListener('keydown', this.alTeclado);
    } catch {
      // Sin WebGL utilizable o recursos que no cargan: el login se ve igual, con su fondo estático.
      this.zona.run(() => this.retirar());
    }
  }

  /** Cada fotograma: título, destello blanco y barra se actualizan directamente en el DOM, sin pasar por la detección de cambios. */
  private alFotograma(t: number, fundido: number): void {
    const opacidadTitulo = suave(lim(t / 0.9)) * (1 - suave(lim((t - 3.4) / 0.9)));
    this.titulo().nativeElement.style.opacity = opacidadTitulo.toFixed(3);
    // Resplandor suave al cruzar la puerta, no un velo: la pantalla nunca se tapa y el interior se ve entrar. Se apaga antes del reveal.
    const luz = 0.3 * suave(lim((t - 5.3) / 0.8)) * (1 - suave(lim((t - 6.2) / 0.7)));
    this.destello().nativeElement.style.opacity = Math.max(luz, fundido).toFixed(3);
    this.progreso().nativeElement.style.width = `${Math.min(100, (t / DURACION_ENTRADA) * 100)}%`;

    if (t >= INSTANTE_REVELAR && !this.revelado()) {
      this.zona.run(() => {
        this.revelado.set(true);
        this.revelar.emit(this.saltado);
        // La capa empieza a desvanecerse ya, con la cámara aún entrando: el login emerge de la escena en lugar de esperar al final.
        this.retirar();
      });
    }
  }

  /** Fin de la entrada: se desvanece la capa, que deja ver el fondo estático idéntico al último fotograma, y se libera la GPU. */
  private retirar(): void {
    if (this.saliendo()) {
      return;
    }
    if (!this.revelado()) {
      this.revelado.set(true);
      this.revelar.emit(this.saltado);
    }
    this.saliendo.set(true);
    this.temporizadorSalida = setTimeout(() => this.terminada.emit(), FUNDIDO_SALIDA_MS);
  }
}
