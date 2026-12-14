import { Injectable } from '@angular/core';

/** Qué parte de Explorar se ve en móvil; en escritorio siempre se ven las dos. */
export type VistaExplorar = 'lista' | 'mapa';

/** Lo que Explorar recuerda al salir y volver durante la misma sesión del navegador. */
export interface EstadoExplorar {
  categoria: string;
  radioKm: number;
  texto: string;
  /** Zona de la última búsqueda en el backend; `null` si aún no se ha buscado. */
  zona: { lat: number; lon: number } | null;
  /** Centro y zoom del mapa; `null` si nunca se abrió. */
  mapa: { lat: number; lon: number; zoom: number } | null;
  vista: VistaExplorar;
  /** Desplazamiento vertical de la lista de resultados, en píxeles. */
  scrollLista: number;
}

/** shortcut: vive en memoria; se pierde al recargar la página. Pasar a sessionStorage si hiciera falta. */
@Injectable({ providedIn: 'root' })
export class ExplorarEstadoService {
  estado: EstadoExplorar = {
    categoria: 'TODOS',
    radioKm: 5,
    texto: '',
    zona: null,
    mapa: null,
    vista: 'lista',
    scrollLista: 0,
  };
}
