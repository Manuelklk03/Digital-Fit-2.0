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
const lim = (x: number): number => Math.min(1, Math.max(0, x));
const suave = (x: number): number => x * x * (3 - 2 * x);

/**
 * Entrada cinemática al templo: la cámara recorre el camino, se abre la puerta y llega al interior donde está el login.
 * Se pinta sobre la página de login. Al cruzar la puerta pasa a ser el fondo del propio login (la escena queda quieta en su
 * último fotograma y el ambiente sigue sonando), así que no hay imagen estática que la sustituya. Solo se quita si no puede
 * mostrarse (sin WebGL). Three.js y la escena se descargan en un chunk aparte justo al mostrarla: quien no la ve (con sesión,
 * ya vista, sin WebGL, movimiento reducido) no descarga nada de esto.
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
  /** La entrada no puede mostrarse (sin WebGL o recursos que no cargan): hay que quitar la capa y dejar el fondo estático. */
  readonly terminada = output<void>();

  protected readonly listo = signal(false);
  protected readonly revelado = signal(false);
  protected readonly sonando = signal(true);

  private escena: EscenaEntrada | null = null;
  private destruido = false;
  private saltado = false;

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

  /** Silencia o devuelve el sonido ambiente del fondo (el botón vive en la barra del login). */
  fijarSonido(activo: boolean): void {
    this.escena?.fijarSonido(activo);
  }

  ngOnDestroy(): void {
    this.destruido = true;
    removeEventListener('keydown', this.alTeclado);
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
          alTerminar: () => this.zona.run(() => this.revelarYa()),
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
      this.zona.run(() => {
        this.revelarYa();
        this.terminada.emit();
      });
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

    // Con la cámara aún entrando, el login emerge de la escena: la capa pasa a fondo y la placa aparece con un fundido.
    if (t >= INSTANTE_REVELAR) {
      this.zona.run(() => this.revelarYa());
    }
  }

  /** El login ya puede mostrarse. Se avisa una sola vez, también si la escena termina antes de lo esperado o falla. */
  private revelarYa(): void {
    if (this.revelado()) {
      return;
    }
    this.revelado.set(true);
    this.revelar.emit(this.saltado);
  }
}
