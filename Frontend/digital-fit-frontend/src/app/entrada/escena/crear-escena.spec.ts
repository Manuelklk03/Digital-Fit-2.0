import { describe, expect, it } from 'vitest';
import { clamp, enLago, suave } from './base';
import { cresta, hashCelda, ruidoValor } from './cielo';
import { crearCurvasCamara } from './recorrido';

describe('utilidades de la escena (sin WebGL)', () => {
  it('clamp y suave dan los extremos esperados', () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-5, 0, 1)).toBe(0);
    expect(suave(0)).toBe(0);
    expect(suave(1)).toBe(1);
    expect(suave(0.5)).toBe(0.5);
  });

  it('enLago detecta el centro del lago y descarta puntos lejanos', () => {
    expect(enLago(50, -25, 10)).toBe(true);
    expect(enLago(0, 0, 10)).toBe(false);
  });

  it('el ruido es determinista y está acotado', () => {
    expect(hashCelda(3, 7)).toBe(hashCelda(3, 7));
    for (const [x, y] of [
      [0.2, 0.9],
      [13.7, -4.1],
      [-2.5, 8.8],
    ]) {
      const n = ruidoValor(x, y);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(1);
      expect(cresta(x, y)).toBeGreaterThanOrEqual(0);
    }
  });

  it('las curvas de cámara empiezan en lo alto del camino y acaban dentro del templo', () => {
    const { posicion, mira } = crearCurvasCamara();
    const ini = posicion.getPoint(0);
    const fin = posicion.getPoint(1);
    expect([ini.x, ini.y, ini.z]).toEqual([8, 13.5, 76]);
    expect(fin.z).toBeCloseTo(-5.6);
    const meta = mira.getPoint(1);
    expect(meta.z).toBeCloseTo(-14.6);
  });
});
