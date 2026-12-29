import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Postura } from '../../../models/ejercicio-propio';
import { Aspecto, Escena, crearEscena } from './escena';
import { Vista, mezclar } from './pose';

/** En los tests (sin WebGL) se sustituye por una escena falsa. */
export const CREAR_ESCENA = new InjectionToken('crear-escena', {
  providedIn: 'root',
  factory: () => crearEscena,
});

/** Un ciclo completo (ida y vuelta) del movimiento. */
const CICLO_MS = 2600;

@Component({
  selector: 'app-maniqui',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    canvas {
      display: block;
      width: 100%;
      aspect-ratio: 4 / 5;
      max-height: 70vh;
      border: 1px solid var(--df-border);
      border-radius: 10px;
      background: var(--df-surface);
    }
    canvas.editable {
      touch-action: none;
      cursor: var(--df-cursor-mover, grab);
    }
  `,
  template: `
    <canvas
      #lienzo
      [class.editable]="editable()"
      role="img"
      [attr.aria-label]="etiqueta()"
    ></canvas>
    @if (sinGraficos()) {
      <p role="alert">{{ avisoSinGraficos() }}</p>
    }
  `,
})
export class ManiquiComponent {
  private readonly crear = inject(CREAR_ESCENA);

  readonly inicial = input.required<Postura>();
  /** Con `fin` se anima entre las dos; sin él se ve la postura inicial. */
  readonly fin = input<Postura | null>(null);
  readonly musculo = input('');
  readonly material = input<string | null>(null);
  readonly vista = input<Vista>('frente');
  readonly editable = input(false);
  readonly etiqueta = input('');
  readonly avisoSinGraficos = input('');
  readonly cambio = output<Postura>();

  private readonly lienzo = viewChild.required<ElementRef<HTMLCanvasElement>>('lienzo');
  private readonly escena = signal<Escena | null>(null);
  protected readonly sinGraficos = signal(false);

  constructor() {
    afterNextRender(() => {
      try {
        this.escena.set(
          this.crear(
            this.lienzo().nativeElement,
            this.editable() ? (p: Postura) => this.cambio.emit(p) : undefined,
          ),
        );
      } catch {
        this.sinGraficos.set(true);
      }
    });
    effect((alLimpiar) => {
      const escena = this.escena();
      if (!escena) return;
      const [inicial, fin, vista] = [this.inicial(), this.fin(), this.vista()];
      const aspecto: Aspecto = { musculo: this.musculo(), material: this.material() };
      if (!fin) {
        escena.mostrar(inicial, aspecto, vista);
        return;
      }
      let cuadro = 0;
      const paso = (ahora: number) => {
        const t = (1 - Math.cos((ahora / CICLO_MS) * 2 * Math.PI)) / 2;
        escena.mostrar(mezclar(inicial, fin, t), { ...aspecto, animando: true }, vista);
        cuadro = requestAnimationFrame(paso);
      };
      cuadro = requestAnimationFrame(paso);
      alLimpiar(() => cancelAnimationFrame(cuadro));
    });
    inject(DestroyRef).onDestroy(() => this.escena()?.destruir());
  }

  miniatura(): string | null {
    return this.escena()?.miniatura() ?? null;
  }
}
