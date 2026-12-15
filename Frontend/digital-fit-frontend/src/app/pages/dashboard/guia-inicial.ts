import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../i18n/i18n.service';

/** `comprobando` y `error` existen para no pintar «Pendiente» cuando todavía no se sabe. */
export type EstadoPaso = 'comprobando' | 'error' | 'pendiente' | 'hecho';

export interface PasoGuia {
  id: string;
  ruta: string;
  titulo: string;
  detalle: string;
  estado: EstadoPaso;
}

/** Cuánto dura la marca de «recién completado» (coincide con la animación del CSS). */
const DURACION_RECIEN_MS = 900;

/**
 * Guía de primeros pasos del Dashboard. Solo pinta: los datos que dicen si un paso está hecho
 * llegan ya resueltos desde el Dashboard, y las acciones salen como eventos.
 */
@Component({
  selector: 'app-guia-inicial',
  imports: [RouterLink],
  templateUrl: './guia-inicial.html',
  styleUrl: './guia-inicial.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuiaInicialComponent {
  readonly i18n = inject(I18nService);
  private readonly destroyRef = inject(DestroyRef);

  readonly pasos = input.required<PasoGuia[]>();
  readonly visible = input.required<boolean>();
  readonly alternar = output<void>();
  /** Id del paso cuya comprobación se quiere repetir. */
  readonly reintentar = output<string>();

  readonly hechos = computed(() => this.pasos().filter((p) => p.estado === 'hecho').length);
  readonly completa = computed(() => this.hechos() === this.pasos().length);
  readonly comprobando = computed(() => this.pasos().some((p) => p.estado === 'comprobando'));

  /** El primer paso sin hacer, solo si todos los anteriores ya se saben: no se señala a ciegas. */
  readonly siguiente = computed(() => {
    for (const paso of this.pasos()) {
      if (paso.estado === 'hecho') continue;
      return paso.estado === 'pendiente' ? paso.id : null;
    }
    return null;
  });

  readonly textoAvance = computed(() => {
    const g = this.i18n.t().guia;
    if (this.comprobando()) return g.comprobando;
    return g.avance
      .replace('{hechos}', String(this.hechos()))
      .replace('{total}', String(this.pasos().length));
  });

  /**
   * Pasos que se acaban de completar con la pantalla abierta. Se compara con el último estado
   * estable (no «comprobando»): así no animan los que ya estaban hechos y solo llegan después de
   * la carga, y sí el que pasa de «pendiente» o «error» a «hecho» (por ejemplo, tras reintentar).
   */
  readonly recien = signal<ReadonlySet<string>>(new Set());
  private estables = new Map<string, EstadoPaso>();
  private temporizadores = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    effect(() => {
      const nuevos = this.pasos().filter((p) => {
        const antes = this.estables.get(p.id);
        return p.estado === 'hecho' && (antes === 'pendiente' || antes === 'error');
      });
      for (const p of this.pasos()) {
        if (p.estado !== 'comprobando') this.estables.set(p.id, p.estado);
      }
      if (nuevos.length === 0) return;

      this.recien.update((actual) => new Set([...actual, ...nuevos.map((p) => p.id)]));
      const temporizador = setTimeout(() => {
        this.temporizadores.delete(temporizador);
        this.recien.update((actual) => {
          const resto = new Set(actual);
          nuevos.forEach((p) => resto.delete(p.id));
          return resto;
        });
      }, DURACION_RECIEN_MS);
      this.temporizadores.add(temporizador);
    });
    this.destroyRef.onDestroy(() => this.temporizadores.forEach(clearTimeout));
  }

  /** Texto del botón de la cabecera: ocultar al terminar, omitir mientras tanto. */
  readonly textoBoton = computed(() => {
    const g = this.i18n.t().guia;
    if (!this.visible()) return g.mostrar;
    return this.completa() ? g.ocultar : g.omitir;
  });
}
