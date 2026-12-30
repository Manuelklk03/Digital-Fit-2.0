export interface MensajeChat {
  id: number;
  autorId: number;
  autor: string;
  texto: string;
  /** ISO 8601. */
  fecha: string;
  mio: boolean;
  /** Ya lo he denunciado. */
  denunciado: boolean;
  /** Solo para administradores. */
  denuncias: number | null;
}
