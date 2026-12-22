import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

const CLAVE_VISTA = 'df_entrada_vista';

/**
 * Decide cuándo se muestra la entrada 3D al templo.
 *
 * Solo se ofrece en la pantalla de login, que ya está protegida por `publicGuard`: quien tiene sesión nunca llega aquí.
 * Se reproduce una sola vez por dispositivo (marca en localStorage) y nunca con movimiento reducido o sin WebGL.
 */
@Injectable({ providedIn: 'root' })
export class EntradaService {
  private readonly esNavegador = isPlatformBrowser(inject(PLATFORM_ID));
  private webgl: boolean | null = null;

  /** Verdadero mientras la entrada está en pantalla. */
  readonly activa = signal(false);

  /** Primera visita: la entrada arranca sola. En las siguientes, el login se ve directamente. */
  iniciarSiCorresponde(): void {
    if (this.puedeMostrar() && !this.yaVista()) {
      this.activa.set(true);
    }
  }

  /** «Volver a ver la entrada»: se repite a petición, aunque ya se haya visto. */
  reproducirDeNuevo(): void {
    if (this.puedeMostrar()) {
      this.activa.set(true);
    }
  }

  terminar(): void {
    this.activa.set(false);
  }

  /** Se llama en cuanto la entrada empieza a mostrarse: aunque la cierren a medias, no se vuelve a imponer. */
  marcarVista(): void {
    try {
      localStorage.setItem(CLAVE_VISTA, '1');
    } catch {
      // Almacenamiento bloqueado: la entrada se podrá ver otra vez, sin más consecuencias.
    }
  }

  /** Sin WebGL o con «reducir movimiento» no hay entrada: el login se ve igual con el fondo estático. */
  puedeMostrar(): boolean {
    if (!this.esNavegador) {
      return false;
    }
    if (
      typeof matchMedia === 'function' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return false;
    }
    return this.hayWebgl();
  }

  private yaVista(): boolean {
    try {
      return localStorage.getItem(CLAVE_VISTA) === '1';
    } catch {
      return false;
    }
  }

  private hayWebgl(): boolean {
    if (this.webgl === null) {
      try {
        const lienzo = document.createElement('canvas');
        this.webgl = !!(lienzo.getContext('webgl2') ?? lienzo.getContext('webgl'));
      } catch {
        this.webgl = false;
      }
    }
    return this.webgl;
  }
}
