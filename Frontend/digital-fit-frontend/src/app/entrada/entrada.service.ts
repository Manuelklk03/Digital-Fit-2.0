import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

const CLAVE_VISTA = 'df_entrada_vista';

/**
 * Decide cuándo se muestra la entrada al templo: la 3D, o la ligera si el equipo no la dibuja con la tarjeta gráfica.
 *
 * Solo se ofrece en la pantalla de login, que ya está protegida por `publicGuard`: quien tiene sesión nunca llega aquí.
 * Se reproduce una vez por visita (marca en sessionStorage) y nunca con movimiento reducido.
 */
@Injectable({ providedIn: 'root' })
export class EntradaService {
  private readonly esNavegador = isPlatformBrowser(inject(PLATFORM_ID));
  private webgl: boolean | null = null;

  /** Verdadero mientras la entrada está en pantalla. */
  readonly activa = signal(false);

  /** Verdadero mientras está en pantalla la entrada sin 3D. */
  readonly ligera = signal(false);

  /** Cada visita nueva arranca la entrada; dentro de la misma, el login se ve directamente. */
  iniciarSiCorresponde(): void {
    if (!this.hayMovimiento() || this.yaVista()) {
      return;
    }
    if (this.hayWebgl()) {
      this.activa.set(true);
    } else {
      this.ligera.set(true);
      this.marcarVista();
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
    this.ligera.set(false);
  }

  /** Se llama en cuanto la entrada empieza a mostrarse: aunque la cierren a medias, no se vuelve a imponer. */
  marcarVista(): void {
    try {
      sessionStorage.setItem(CLAVE_VISTA, '1');
    } catch {
      // Almacenamiento bloqueado: la entrada se podrá ver otra vez, sin más consecuencias.
    }
  }

  /** Si se puede ofrecer la entrada 3D (y «volver a verla»). */
  puedeMostrar(): boolean {
    return this.hayMovimiento() && this.hayWebgl();
  }

  /** En el prerender y con «reducir movimiento» no hay ninguna entrada. */
  private hayMovimiento(): boolean {
    if (!this.esNavegador) {
      return false;
    }
    return !(
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  private yaVista(): boolean {
    try {
      return sessionStorage.getItem(CLAVE_VISTA) === '1';
    } catch {
      return false;
    }
  }

  private hayWebgl(): boolean {
    if (this.webgl === null) {
      try {
        const lienzo = document.createElement('canvas');
        // Con esta opción el navegador no da contexto si tendría que dibujar con el procesador.
        const opciones = { failIfMajorPerformanceCaveat: true };
        this.webgl = !!(
          lienzo.getContext('webgl2', opciones) ?? lienzo.getContext('webgl', opciones)
        );
      } catch {
        this.webgl = false;
      }
    }
    return this.webgl;
  }
}
