import { horarioLegible, nombresDeportes } from './datos-osm';

describe('datos de OpenStreetMap', () => {
  it('traduce deportes y deja legibles los desconocidos', () => {
    expect(nombresDeportes(['swimming', 'multi'], 'es')).toBe('Natación, Varios deportes');
    expect(nombresDeportes(['water_polo'], 'en')).toBe('water polo');
    expect(nombresDeportes(undefined, 'es')).toBe('');
  });

  it('traduce los días, «cerrado» y 24/7', () => {
    expect(horarioLegible('Mo-Fr 07:00-23:00; Sa,Su off', 'es')).toBe(
      'Lun-Vie 07:00-23:00 · Sáb,Dom cerrado',
    );
    expect(horarioLegible('24/7', 'fr')).toBe('Ouvert 24 h/24');
    expect(horarioLegible('L-V 7:00-23:00', 'es')).toBe('L-V 7:00-23:00');
    expect(horarioLegible(undefined, 'es')).toBe('');
  });
});
