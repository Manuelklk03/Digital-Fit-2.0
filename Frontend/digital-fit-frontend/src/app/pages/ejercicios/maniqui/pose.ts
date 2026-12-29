import { Euler, Quaternion, Vector3 } from 'three';
import { Postura } from '../../../models/ejercicio-propio';

export const ARTICULACIONES = [
  'raiz',
  'columna',
  'cuello',
  'hombroI',
  'codoI',
  'hombroD',
  'codoD',
  'caderaI',
  'rodillaI',
  'caderaD',
  'rodillaD',
] as const;
export type Articulacion = (typeof ARTICULACIONES)[number];

export type Vista = 'frente' | 'lado';

/** Desde el frente se gira sobre Z; desde el lado, sobre X. */
export const EJE: Record<Vista, Vector3> = {
  frente: new Vector3(0, 0, 1),
  lado: new Vector3(1, 0, 0),
};

const redondear = (n: number): number => Math.round(n * 10000) / 10000;

export function cuaternion(postura: Postura, articulacion: Articulacion): Quaternion {
  const g = postura.giros[articulacion];
  return g ? new Quaternion(g[0], g[1], g[2], g[3]).normalize() : new Quaternion();
}

/** Devuelve una copia de la postura con esa articulación cambiada. */
export function conGiro(postura: Postura, articulacion: Articulacion, q: Quaternion): Postura {
  const valores = q.normalize().toArray().map(redondear);
  return { altura: postura.altura, giros: { ...postura.giros, [articulacion]: valores } };
}

export function girar(
  postura: Postura,
  articulacion: Articulacion,
  grados: number,
  vista: Vista,
): Postura {
  const giro = new Quaternion().setFromAxisAngle(EJE[vista], (grados * Math.PI) / 180);
  return conGiro(postura, articulacion, giro.multiply(cuaternion(postura, articulacion)));
}

export function subir(postura: Postura, cuanto: number): Postura {
  const altura = redondear(Math.min(2.5, Math.max(0.1, postura.altura + cuanto)));
  return { altura, giros: postura.giros };
}

/** Postura intermedia: t va de 0 (a) a 1 (b). */
export function mezclar(a: Postura, b: Postura, t: number): Postura {
  let mezcla: Postura = { altura: redondear(a.altura + (b.altura - a.altura) * t), giros: {} };
  for (const art of ARTICULACIONES) {
    if (a.giros[art] || b.giros[art]) {
      mezcla = conGiro(mezcla, art, cuaternion(a, art).slerp(cuaternion(b, art), t));
    }
  }
  return mezcla;
}

/** Postura a partir de ángulos en grados (x, y, z), que es como se piensan. */
function postura(altura: number, angulos: Partial<Record<Articulacion, number[]>>): Postura {
  let resultado: Postura = { altura, giros: {} };
  for (const [art, [x, y, z]] of Object.entries(angulos) as [Articulacion, number[]][]) {
    const euler = new Euler((x * Math.PI) / 180, (y * Math.PI) / 180, (z * Math.PI) / 180);
    resultado = conGiro(resultado, art, new Quaternion().setFromEuler(euler));
  }
  return resultado;
}

const brazos = (angulos: number[]) => ({ hombroI: angulos, hombroD: angulos });

export const BASES = {
  depie: postura(0.95, { hombroI: [0, 0, 8], hombroD: [0, 0, -8] }),
  sentado: postura(0.55, {
    caderaI: [-90, 0, 0],
    caderaD: [-90, 0, 0],
    rodillaI: [90, 0, 0],
    rodillaD: [90, 0, 0],
  }),
  tumbado: postura(0.55, {
    raiz: [-90, 0, 0],
    caderaI: [-35, 0, 0],
    caderaD: [-35, 0, 0],
    rodillaI: [100, 0, 0],
    rodillaD: [100, 0, 0],
    ...brazos([-90, 0, 0]),
  }),
  plancha: postura(0.45, { raiz: [82, 0, 0], ...brazos([-82, 0, 0]) }),
  colgado: postura(1.15, { hombroI: [0, 0, 165], hombroD: [0, 0, -165] }),
} as const;
export type Base = keyof typeof BASES;
