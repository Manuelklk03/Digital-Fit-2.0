/** Distancia al punto de partida por debajo de la cual no se desplaza. */
const ZONA_QUIETA = 10;
/** Donde la rueda pulsada ya tiene otro uso (abrir enlaces, el mapa, pegar en un campo). */
const SIN_DESPLAZAMIENTO = 'a[href], input, textarea, [contenteditable="true"], .leaflet-container';

/**
 * Cursores de la rueda pulsada y del clic derecho. El desplazamiento con la rueda se hace aquí porque
 * el del navegador pinta su propio icono, que CSS no puede cambiar. Devuelve la función que lo retira.
 */
export function activarCursorRaton(doc: Document): () => void {
  const win = doc.defaultView!;
  const raiz = doc.documentElement;
  const corte = new AbortController();
  const opciones = { capture: true, signal: corte.signal };
  let caja: Element | null = null;
  let origen = 0;
  let y = 0;
  let movido = false;
  let fotograma = 0;
  let tragarClic = false;

  const parar = (): void => {
    win.cancelAnimationFrame(fotograma);
    caja = null;
    delete raiz.dataset['desplazando'];
  };

  const paso = (): void => {
    if (!caja) return;
    const lejos = Math.abs(y - origen) - ZONA_QUIETA;
    if (lejos > 0) {
      // al menos 1 px: las fracciones se pierden al asignar scrollTop
      caja.scrollTop += Math.sign(y - origen) * Math.ceil(lejos * 0.15);
    }
    raiz.dataset['desplazando'] = lejos > 0 ? (y > origen ? 'abajo' : 'arriba') : '';
    fotograma = win.requestAnimationFrame(paso);
  };

  doc.addEventListener(
    'mousedown',
    (e: MouseEvent) => {
      tragarClic = false;
      if (caja) {
        // el clic que detiene el desplazamiento no debe pulsar lo que haya debajo
        e.preventDefault();
        tragarClic = e.button === 0;
        parar();
        return;
      }
      if (e.button === 2) raiz.dataset['menu'] = '';
      const destino = e.target as Element;
      if (e.button !== 1 || destino.closest(SIN_DESPLAZAMIENTO)) return;
      const nueva = cajaDesplazable(destino, doc);
      if (!nueva) return;
      e.preventDefault();
      caja = nueva;
      origen = y = e.clientY;
      movido = false;
      paso();
    },
    opciones,
  );
  doc.addEventListener(
    'mousemove',
    (e: MouseEvent) => {
      y = e.clientY;
      if (Math.abs(y - origen) > ZONA_QUIETA) movido = true;
    },
    opciones,
  );
  doc.addEventListener(
    'mouseup',
    (e: MouseEvent) => {
      if (e.button === 2) delete raiz.dataset['menu'];
      // mantener pulsada y mover: al soltar se para. Un toque sin mover lo deja activado.
      if (e.button === 1 && movido) parar();
    },
    opciones,
  );
  doc.addEventListener(
    'click',
    (e: MouseEvent) => {
      if (!tragarClic) return;
      tragarClic = false;
      e.preventDefault();
      e.stopPropagation();
    },
    opciones,
  );
  doc.addEventListener('keydown', (e: KeyboardEvent) => e.key === 'Escape' && parar(), opciones);
  doc.addEventListener('wheel', parar, { ...opciones, passive: true });
  win.addEventListener(
    'blur',
    () => {
      parar();
      delete raiz.dataset['menu'];
    },
    { signal: corte.signal },
  );

  return () => {
    parar();
    delete raiz.dataset['menu'];
    corte.abort();
  };
}

/** La caja con desplazamiento propio que contiene el elemento o, si no hay, la página. */
function cajaDesplazable(desde: Element, doc: Document): Element | null {
  const desborda = (e: Element): boolean => e.scrollHeight > e.clientHeight;
  for (let e: Element | null = desde; e && e !== doc.body; e = e.parentElement) {
    if (desborda(e) && /auto|scroll/.test(doc.defaultView!.getComputedStyle(e).overflowY)) return e;
  }
  const pagina = doc.scrollingElement ?? doc.documentElement;
  return desborda(pagina) ? pagina : null;
}
