/** Entrada del índice local: lo necesario para listar y filtrar. */
export interface EjercicioResumen {
  id: string;
  n: NombreEjercicio;
  /** Músculos principales. */
  m: string[];
  /** Material. */
  e: string[];
}

export interface NombreEjercicio {
  es: string;
  en: string;
  fr: string;
}

/** Ficha completa de open-exercises-3d, solo con los campos que se usan. */
export interface Ejercicio {
  id: string;
  name: Partial<Record<'es' | 'en' | 'fr', string>>;
  steps: Partial<Record<'es' | 'en' | 'fr', string[]>>;
  muscles: { primary: string[]; secondary: string[] };
  equipment: string[];
  similar: string[];
  images: { width: number; height: number; start: string; end?: string; animation?: string } | null;
}
