import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';

export type PreferenciaTema = 'sistema' | 'claro' | 'oscuro';

export const PREFERENCIAS_TEMA: readonly PreferenciaTema[] = ['sistema', 'claro', 'oscuro'];
const CLAVE = 'digitalfit_tema';

/**
 * Tema de la interfaz. «sistema» sigue al dispositivo (no pone nada en <html>); «claro» y «oscuro»
 * ponen `data-tema`, que `styles.css` traduce a `color-scheme`. El script de index.html aplica la
 * misma preferencia antes del primer pintado para que no haya destello.
 */
@Injectable({ providedIn: 'root' })
export class TemaService {
  private readonly documento = inject(DOCUMENT);
  private readonly esNavegador = isPlatformBrowser(inject(PLATFORM_ID));
  readonly preferencia = signal<PreferenciaTema>(this.leer());

  constructor() {
    this.aplicar(this.preferencia());
  }

  elegir(preferencia: PreferenciaTema): void {
    this.preferencia.set(preferencia);
    this.aplicar(preferencia);
    if (!this.esNavegador) return;
    try {
      if (preferencia === 'sistema') localStorage.removeItem(CLAVE);
      else localStorage.setItem(CLAVE, preferencia);
    } catch {
      // Sin almacenamiento, la elección dura mientras la pestaña siga abierta.
    }
  }

  private leer(): PreferenciaTema {
    if (!this.esNavegador) return 'sistema';
    try {
      const guardada = localStorage.getItem(CLAVE);
      return guardada === 'claro' || guardada === 'oscuro' ? guardada : 'sistema';
    } catch {
      return 'sistema';
    }
  }

  private aplicar(preferencia: PreferenciaTema): void {
    if (!this.esNavegador) return;
    const raiz = this.documento.documentElement;
    if (preferencia === 'sistema') raiz.removeAttribute('data-tema');
    else raiz.setAttribute('data-tema', preferencia);
  }
}
