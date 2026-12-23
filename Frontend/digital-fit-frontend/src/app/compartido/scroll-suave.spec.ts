import { activarScrollSuave, usaSuPropiaRueda } from './scroll-suave';

describe('scroll suave', () => {
  it('deja la rueda al mapa y suaviza el resto', () => {
    const mapa = document.createElement('div');
    mapa.className = 'leaflet-container';

    expect(usaSuPropiaRueda(mapa)).toBe(true);
    expect(usaSuPropiaRueda(document.createElement('div'))).toBe(false);
  });

  it('no hace nada sin ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);

    expect(() => activarScrollSuave()()).not.toThrow();

    vi.unstubAllGlobals();
  });

  it('activa Lenis en la página y lo retira al destruir', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
        unobserve = vi.fn();
      },
    );
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    const desactivar = activarScrollSuave();
    expect(document.documentElement.classList.contains('lenis')).toBe(true);

    desactivar();
    expect(document.documentElement.classList.contains('lenis')).toBe(false);
    vi.unstubAllGlobals();
  });
});
