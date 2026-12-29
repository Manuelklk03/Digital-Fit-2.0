import { Vector3 } from 'three';
import { BASES, cuaternion, girar, mezclar, subir } from './pose';

describe('posturas del maniquí', () => {
  const abajo = () => new Vector3(0, -1, 0);

  it('sentado lleva el muslo hacia delante', () => {
    const muslo = abajo().applyQuaternion(cuaternion(BASES.sentado, 'caderaI'));
    expect(muslo.z).toBeCloseTo(1, 3);
  });

  it('colgado deja los brazos por encima de la cabeza', () => {
    expect(abajo().applyQuaternion(cuaternion(BASES.colgado, 'hombroI')).y).toBeGreaterThan(0.9);
  });

  it('girar cambia solo la articulación pedida', () => {
    const girada = girar(BASES.depie, 'codoI', 90, 'lado');
    expect(girada.giros['codoI']).toBeDefined();
    expect(girada.giros['hombroI']).toEqual(BASES.depie.giros['hombroI']);
  });

  it('la mitad del recorrido queda a medio camino', () => {
    const media = mezclar(BASES.depie, girar(BASES.depie, 'codoD', -90, 'lado'), 0.5);
    const antebrazo = abajo().applyQuaternion(cuaternion(media, 'codoD'));
    expect(antebrazo.z).toBeCloseTo(Math.SQRT1_2, 3);
  });

  it('la altura no se sale de los límites', () => {
    expect(subir(BASES.depie, 100).altura).toBe(2.5);
    expect(subir(BASES.depie, -100).altura).toBe(0.1);
  });
});
