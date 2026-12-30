export interface EjercicioPropio {
  id: number | null;
  nombre: string;
  musculo: string;
  material: string | null;
  pasos: string | null;
}

/** Así apuntan las rutinas a un ejercicio propio. */
export const PREFIJO_PROPIO = 'propio-';
