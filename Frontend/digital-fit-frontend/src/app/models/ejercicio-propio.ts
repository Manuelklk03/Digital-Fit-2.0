/** Giro de cada articulación (cuaternión x, y, z, w) y altura de la cadera sobre el suelo. */
export interface Postura {
  altura: number;
  giros: Record<string, number[]>;
}

export interface Posturas {
  inicial: Postura;
  fin: Postura;
}

export interface EjercicioPropio {
  id: number | null;
  nombre: string;
  musculo: string;
  material: string | null;
  pasos: string | null;
  posturas: Posturas;
  /** Imagen incrustada (data:) de la postura final. */
  miniatura: string | null;
}

/** Así apuntan las rutinas a un ejercicio propio. */
export const PREFIJO_PROPIO = 'propio-';
