import Lenis from 'lenis';

/** El mapa usa la rueda para acercar y alejar: Lenis no debe quedársela. */
export function usaSuPropiaRueda(nodo: HTMLElement): boolean {
  return !!nodo.classList?.contains('leaflet-container');
}

/**
 * Desplazamiento suave de la página. Lenis respeta «reducir movimiento» por sí mismo.
 * Devuelve la función que lo desactiva.
 */
export function activarScrollSuave(): () => void {
  if (typeof ResizeObserver === 'undefined') return () => undefined;
  const lenis = new Lenis({
    autoRaf: true,
    allowNestedScroll: true,
    stopInertiaOnNavigate: true,
    prevent: usaSuPropiaRueda,
  });
  return () => lenis.destroy();
}
