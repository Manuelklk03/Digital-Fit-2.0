import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Categoria } from '../../../models/entrenamiento';

type Familia = 'fuerza' | 'cardio' | 'barra' | 'movilidad' | 'carrera' | 'combate' | 'equilibrio';

const FAMILIA: Record<Categoria, Familia> = {
  FUERZA_TREN_SUPERIOR: 'fuerza',
  FUERZA_TREN_INFERIOR: 'fuerza',
  FUERZA_CORE: 'fuerza',
  FUERZA_TOTAL: 'fuerza',
  CARDIO_SUAVE: 'cardio',
  CARDIO_INTENSO: 'cardio',
  HIIT: 'cardio',
  RESISTENCIA: 'cardio',
  CALISTENIA_BASICA: 'barra',
  CALISTENIA_AVANZADA: 'barra',
  CALISTENIA_FULL_BODY: 'barra',
  ENTRENAMIENTO_FUNCIONAL: 'fuerza',
  CIRCUITO_FUNCIONAL: 'cardio',
  MOVILIDAD: 'movilidad',
  FLEXIBILIDAD: 'movilidad',
  ESTIRAMIENTOS: 'movilidad',
  RUNNING: 'carrera',
  TRAIL_RUNNING: 'carrera',
  CICLISMO: 'carrera',
  BOXEO: 'combate',
  ARTES_MARCIALES: 'combate',
  CROSSFIT: 'fuerza',
  EQUILIBRIO: 'equilibrio',
  COORDINACION: 'equilibrio',
  RECUPERACION: 'movilidad',
};

const TRAZOS: Record<Familia, string> = {
  fuerza: 'M3 9v6M6 6v12M6 12h12M18 6v12M21 9v6',
  cardio: 'M3 12h4l3-7 4 14 3-7h4',
  barra: 'M3 5h18M7 5v5M17 5v5M9 14a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 17v4',
  movilidad: 'M12 4a2 2 0 1 0 0 4 2 2 0 1 0 0-4M4 20c4-1 6-4 8-8 2 4 4 7 8 8M5 11c4 2 10 2 14 0',
  carrera: 'M13 3a2 2 0 1 0 0 4 2 2 0 1 0 0-4M6 12l4-4 4 2 2 4h4M12 10l-2 6 4 3v3M10 16l-5 2',
  combate: 'M6 10V7a3 3 0 0 1 3-3h6a4 4 0 0 1 4 4v4a5 5 0 0 1-5 5H9l-4-4a2 2 0 0 1 1-3M8 17v4h8v-4',
  equilibrio: 'M12 3v17M7 20h10M4 8h16M4 8l-2 6h4zM20 8l-2 6h4z',
};

/** Símbolo decorativo de la familia a la que pertenece la categoría. */
@Component({
  selector: 'app-icono-categoria',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="trazo()" /></svg>`,
  styles: `
    :host {
      display: inline-grid;
      place-items: center;
      flex: none;
      width: 44px;
      height: 44px;
      border: 1px solid var(--df-border);
      border-radius: 50%;
      color: var(--df-primary);
    }
    svg {
      width: 24px;
      height: 24px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.7;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class IconoCategoriaComponent {
  readonly categoria = input.required<Categoria>();
  readonly trazo = computed(() => TRAZOS[FAMILIA[this.categoria()] ?? 'fuerza']);
}
