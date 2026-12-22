/**
 * Contrato entre el componente Angular de la entrada (`entrada-templo`) y la escena 3D.
 * La escena vive en un chunk aparte (import dinámico): Three.js solo se descarga cuando la entrada se va a mostrar.
 */

/** Duración de la entrada en segundos a velocidad 1 (fachada, avance entre estatuas y puerta que se abre). */
export const DURACION_ENTRADA = 8;

export interface OpcionesEscena {
  lienzo: HTMLCanvasElement;
  /** Carpeta pública con los recursos de la escena, con barra final (por ejemplo `/assets/entrada/`). */
  rutaAssets: string;
  /** 1 = entrada completa. Valores mayores la aceleran (quien ya la vio). */
  velocidad: number;
  /** Se llama cada fotograma con el tiempo de la línea de tiempo (0 a DURACION_ENTRADA) y el fundido de salto (0 a 1). */
  alFotograma: (t: number, fundido: number) => void;
  /** La cámara llegó al final de la entrada. Se llama una sola vez por reproducción. */
  alTerminar: () => void;
  /** Cambia cuando el audio pasa a sonar o a quedar bloqueado por el navegador (hasta el primer gesto del usuario). */
  alCambiarSonido: (sonando: boolean) => void;
}

export interface EscenaEntrada {
  /** Fundido a negro y salto al último fotograma. */
  saltar(): void;
  /** Vuelve al principio (para «volver a ver la entrada»). */
  reiniciar(): void;
  /** Silencia o devuelve el sonido ambiente. Al terminar la entrada la escena queda de fondo y el ambiente sigue sonando. */
  fijarSonido(activo: boolean): void;
  /** Congela la escena en el instante `t` y dibuja un solo fotograma (capturas y pruebas visuales). */
  fijarTiempo(t: number): void;
  /** Detiene el bucle y libera renderer, geometrías, texturas, luces con sombra y audio. */
  destruir(): void;
}

/** Firma del módulo que se importa de forma dinámica. */
export type CrearEscena = (opciones: OpcionesEscena) => Promise<EscenaEntrada>;
