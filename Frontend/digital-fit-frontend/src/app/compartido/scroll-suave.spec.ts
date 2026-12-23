import { usaSuPropiaRueda } from './scroll-suave';

describe('scroll suave', () => {
  it('deja la rueda al mapa y suaviza el resto', () => {
    const mapa = document.createElement('div');
    mapa.className = 'leaflet-container';

    expect(usaSuPropiaRueda(mapa)).toBe(true);
    expect(usaSuPropiaRueda(document.createElement('div'))).toBe(false);
  });
});
