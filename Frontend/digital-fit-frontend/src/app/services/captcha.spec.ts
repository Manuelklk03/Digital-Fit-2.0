import { cerosIniciales, resolverReto } from './captcha';

describe('captcha', () => {
  it('cuenta los bits a cero del principio', () => {
    expect(cerosIniciales(new Uint8Array([0, 0, 16]))).toBe(19);
    expect(cerosIniciales(new Uint8Array([255]))).toBe(0);
  });

  it('devuelve reto, firma y un número que cumple', async () => {
    const respuesta = await resolverReto({ reto: '1.ab', firma: 'f', bits: 4 });
    const [reto, firma, n] = respuesta.split(':');
    expect([reto, firma]).toEqual(['1.ab', 'f']);
    const huella = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`1.ab:${n}`));
    expect(cerosIniciales(new Uint8Array(huella))).toBeGreaterThanOrEqual(4);
  });
});
