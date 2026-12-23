import * as THREE from 'three';
import { crearTextura, enLago, pbr, rnd, viento, type ContextoEscena } from './base';

type Rama = [posicion: THREE.Vector3, direccion: THREE.Vector3, largo: number, radio: number];

/** Parámetros de una especie de árbol (generación recursiva de ramas). */
interface Especie {
  niveles: number;
  n0: number;
  abre: number;
  sube: number;
  red: number;
  tronco: number;
  radio: number;
  cartas: number;
  copa: number;
  tex: THREE.Texture;
  tintes: [number, number, number][];
  plano: boolean;
}

interface ArbolSembrado {
  x: number;
  z: number;
  s: number;
  lod: number;
}

const Y = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();
const _T = new THREE.Matrix4();

/** Genera las ramas (posición, dirección, largo, radio) y las puntas donde van las hojas. */
function genera(o: Especie, lod: number): { ramas: Rama[]; tips: THREE.Vector3[]; cartas: number } {
  const ramas: Rama[] = [];
  const tips: THREE.Vector3[] = [];
  const rama = (
    p: THREE.Vector3,
    dir: THREE.Vector3,
    len: number,
    r: number,
    nivel: number,
  ): void => {
    const fin = p.clone().addScaledVector(dir, len);
    ramas.push([p.clone(), dir.clone(), len, r]);
    if (nivel >= o.niveles) {
      tips.push(fin);
      return;
    }
    if (nivel >= o.niveles - 2) tips.push(p.clone().addScaledVector(dir, len * 0.6));
    const n = nivel === 0 ? o.n0 : 2 + (Math.random() < 0.45 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const d = dir.clone();
      const eje = new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize();
      const ang = nivel === 0 ? o.abre : 0.4 + Math.random() * 0.5;
      d.applyAxisAngle(eje, ang * (0.6 + Math.random() * 0.6));
      d.applyAxisAngle(Y, (i / n) * 6.283 + Math.random() * 0.8);
      d.y += o.sube;
      d.normalize();
      rama(
        fin.clone().addScaledVector(dir, -len * Math.random() * 0.2),
        d,
        len * (o.red + Math.random() * 0.1),
        r * (nivel === 0 ? 0.62 : 0.66),
        nivel + 1,
      );
    }
  };
  rama(
    new THREE.Vector3(),
    new THREE.Vector3((Math.random() - 0.5) * 0.25, 1, (Math.random() - 0.5) * 0.25).normalize(),
    o.tronco,
    o.radio,
    0,
  );
  return { ramas, tips, cartas: Math.max(4, Math.round(o.cartas * lod)) };
}

/**
 * Vegetación del escenario: árboles (roble, olivo, pino, ciprés, también el bosque lejano),
 * matorral, flores, rocas y hierba. Todo en `InstancedMesh`; el viento mueve hojas y hierba.
 */
export function crearVegetacion(ctx: ContextoEscena): void {
  const { scene, calidad: Q } = ctx;
  const T = (w: number, h: number, f: (x: CanvasRenderingContext2D) => void): THREE.CanvasTexture =>
    crearTextura(ctx, w, h, f);

  /* ---- árboles: ramas y hojas de cada especie en dos InstancedMesh ---- */
  const mCorteza = pbr(ctx, 'corteza', 1, 2, { rough: 1, normal: 1.6, env: 0.25 });
  const olivoTex = T(256, 256, (x) => {
    x.lineCap = 'round';
    x.strokeStyle = '#5d4a35';
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(128, 254);
    x.quadraticCurveTo(122, 130, 134, 10);
    x.stroke();
    for (let i = 0; i < 64; i++) {
      const y = 18 + Math.random() * 226;
      const lado = i % 2 ? 1 : -1;
      const a = -Math.PI / 2 + lado * (0.7 + Math.random() * 0.7);
      const L = 34 + Math.random() * 34;
      const bx = 128 + Math.sin(y / 40) * 3;
      x.save();
      x.translate(bx, y);
      x.rotate(a + Math.PI / 2);
      const g = 0.48 + Math.random() * 0.4;
      x.fillStyle = `rgb(${Math.trunc(g * 92)} ${Math.trunc(g * 128)} ${Math.trunc(g * 84)})`;
      x.beginPath();
      x.ellipse(0, -L / 2, 5.2, L / 2, 0, 0, 6.283);
      x.fill();
      x.restore();
    }
  });
  const pinoTex = T(256, 256, (x) => {
    x.lineCap = 'round';
    x.strokeStyle = '#5a4631';
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(128, 252);
    x.lineTo(128, 18);
    x.stroke();
    for (let i = 0; i < 150; i++) {
      const y = 26 + Math.random() * 220;
      const lado = Math.random() < 0.5 ? -1 : 1;
      const len = 26 + Math.random() * (78 * (1 - y / 330) + 26);
      const ang = -Math.PI / 2 + lado * (0.45 + Math.random() * 0.75);
      const g = 0.42 + Math.random() * 0.5;
      x.strokeStyle = `rgb(${Math.trunc(g * 74)} ${Math.trunc(g * 158)} ${Math.trunc(g * 58)})`;
      x.lineWidth = 1.5 + Math.random() * 1.7;
      x.beginPath();
      x.moveTo(128, y);
      x.quadraticCurveTo(
        128 + Math.cos(ang) * len * 0.5,
        y + Math.sin(ang) * len * 0.5 + 7,
        128 + Math.cos(ang) * len,
        y + Math.sin(ang) * len,
      );
      x.stroke();
    }
  });
  const robleTex = T(256, 256, (x) => {
    for (let i = 0; i < 90; i++) {
      const px = 20 + Math.random() * 216;
      const py = 20 + Math.random() * 216;
      const a = Math.random() * 6.28;
      const L = 22 + Math.random() * 20;
      const g = 0.5 + Math.random() * 0.5;
      x.save();
      x.translate(px, py);
      x.rotate(a);
      x.fillStyle = `rgb(${Math.trunc(g * 98)} ${Math.trunc(g * 142)} ${Math.trunc(g * 58)})`;
      x.beginPath();
      x.ellipse(0, 0, L * 0.45, L * 0.8, 0, 0, 6.283);
      x.fill();
      x.strokeStyle = 'rgb(30 50 20 / .5)';
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(0, -L * 0.7);
      x.lineTo(0, L * 0.7);
      x.stroke();
      x.restore();
    }
  });
  const mHoja = (tx: THREE.Texture): THREE.MeshStandardMaterial =>
    viento(
      ctx,
      new THREE.MeshStandardMaterial({
        map: tx,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
        roughness: 0.8,
      }),
      0.07,
      false,
    );
  const ESP: Record<'roble' | 'olivo' | 'pino' | 'cipres', Especie> = {
    roble: {
      niveles: 4,
      n0: 4,
      abre: 0.95,
      sube: 0.14,
      red: 0.72,
      tronco: 2.4,
      radio: 0.36,
      cartas: 13,
      copa: 1.5,
      tex: robleTex,
      tintes: [
        [0.95, 1, 0.85],
        [1, 0.9, 0.5],
        [0.85, 1, 0.8],
        [1, 0.78, 0.42],
      ],
      plano: false,
    },
    olivo: {
      niveles: 4,
      n0: 3,
      abre: 0.9,
      sube: 0.18,
      red: 0.7,
      tronco: 2.0,
      radio: 0.32,
      cartas: 14,
      copa: 1.15,
      tex: olivoTex,
      tintes: [
        [0.9, 1, 0.9],
        [0.95, 1, 0.8],
      ],
      plano: false,
    },
    pino: {
      niveles: 3,
      n0: 6,
      abre: 1.15,
      sube: 0.5,
      red: 0.62,
      tronco: 7.5,
      radio: 0.34,
      cartas: 22,
      copa: 1.9,
      tex: pinoTex,
      tintes: [
        [0.95, 1, 0.8],
        [0.85, 1, 0.85],
      ],
      plano: true,
    },
    cipres: {
      niveles: 3,
      n0: 5,
      abre: 0.35,
      sube: 1.1,
      red: 0.7,
      tronco: 9,
      radio: 0.3,
      cartas: 18,
      copa: 0.95,
      tex: pinoTex,
      tintes: [[0.7, 0.95, 0.7]],
      plano: true,
    },
  };
  const geoRama = new THREE.CylinderGeometry(0.6, 1, 1, 6, 1, true).translate(0, 0.5, 0);
  const geoRamaLejos = new THREE.CylinderGeometry(0.6, 1, 1, 3, 1, true).translate(0, 0.5, 0);
  const planoHoja = new THREE.PlaneGeometry(1.25, 1.25);

  const bosque = (o: Especie, lista: ArbolSembrado[]): void => {
    const rm: number[] = [];
    const rl: number[] = [];
    const hm: number[] = [];
    const hc: number[] = [];
    let nr = 0;
    let nl = 0;
    let nh = 0;
    for (const it of lista) {
      const lej = it.lod <= 0.3;
      const t = genera(o, it.lod);
      const tint = o.tintes[Math.floor(Math.random() * o.tintes.length)];
      _q.setFromAxisAngle(Y, Math.random() * 6.283);
      _T.compose(_v.set(it.x, 0.45, it.z), _q, _s.setScalar(it.s));
      /* árboles lejanos: sin ramas finas y con prismas de 3 caras (a esa distancia no se distinguen) */
      for (const [p, d, len, r] of t.ramas) {
        if (lej && r < o.radio * 0.3) continue;
        _q.setFromUnitVectors(Y, d);
        _m.compose(p, _q, _s.set(r, len, r));
        _m.premultiply(_T);
        if (lej) {
          rl.push(..._m.elements);
          nl++;
        } else {
          rm.push(..._m.elements);
          nr++;
        }
      }
      for (const tp of t.tips) {
        for (let j = 0; j < t.cartas; j++) {
          _v.set(
            (Math.random() - 0.5) * 2,
            (Math.random() - 0.5) * (o.plano ? 0.7 : 2),
            (Math.random() - 0.5) * 2,
          )
            .normalize()
            .multiplyScalar(Math.random() * o.copa)
            .add(tp);
          _e.set(Math.random() * 6.283, Math.random() * 6.283, Math.random() * 6.283);
          _q.setFromEuler(_e);
          const s = 0.75 + Math.random() * 0.8;
          _m.compose(_v, _q, _s.setScalar(s));
          _m.premultiply(_T);
          hm.push(..._m.elements);
          const c = 0.7 + Math.random() * 0.45;
          hc.push(tint[0] * c, tint[1] * c, tint[2] * c);
          nh++;
        }
      }
    }
    const im = new THREE.InstancedMesh(geoRama, mCorteza, nr);
    (im.instanceMatrix.array as Float32Array).set(rm);
    im.frustumCulled = false;
    scene.add(im);
    if (nl) {
      const il = new THREE.InstancedMesh(geoRamaLejos, mCorteza, nl);
      (il.instanceMatrix.array as Float32Array).set(rl);
      il.frustumCulled = false;
      scene.add(il);
    }
    const ih = new THREE.InstancedMesh(planoHoja, mHoja(o.tex), nh);
    (ih.instanceMatrix.array as Float32Array).set(hm);
    ih.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(hc), 3);
    ih.frustumCulled = false;
    scene.add(ih);
  };

  /* ---- reparto de árboles: evita el templo, el camino, el lago y a los demás árboles ---- */
  const puntos: [number, number][] = [];
  const libre = (x: number, z: number, min: number): boolean => {
    if (Math.abs(x) < 12 && z < 7 && z > -22) return false;
    if (Math.abs(x) < 5.4 && z >= 0) return false;
    if (z > 50 && Math.abs(x) < 17) return false;
    if (enLago(x, z, 30)) return false;
    for (const p of puntos) if (Math.hypot(p[0] - x, p[1] - z) < min) return false;
    return true;
  };
  const sembrar = (
    n: number,
    fx: () => [number, number],
    esp: { min?: number },
    sc: () => number,
    lodFn: (x: number, z: number) => number,
  ): ArbolSembrado[] => {
    const lista: ArbolSembrado[] = [];
    let intentos = 0;
    while (lista.length < n && intentos++ < n * 40) {
      const [x, z] = fx();
      if (!libre(x, z, esp.min || 5)) continue;
      puntos.push([x, z]);
      lista.push({ x, z, s: sc(), lod: lodFn(x, z) });
    }
    return lista;
  };
  const lodD = (x: number, z: number): number => {
    const d = Math.hypot(x, z - 25);
    return d > 110 ? 0.3 : d > 55 ? 0.45 : d > 30 ? 0.7 : 1;
  };
  const avenida = (): [number, number] => {
    const l = Math.random() < 0.5 ? -1 : 1;
    return [l * rnd(10, 30), rnd(7, 80)];
  };
  const anillo = (): [number, number] => {
    const a = Math.random() * 6.283;
    const r = rnd(22, 200);
    return [Math.cos(a) * r, Math.sin(a) * r * 0.9 - 8];
  };
  bosque(
    ESP.roble,
    sembrar(44, avenida, { min: 6.5 }, () => rnd(0.6, 0.9), lodD),
  );
  bosque(
    ESP.olivo,
    sembrar(
      30,
      () => {
        const l = Math.random() < 0.5 ? -1 : 1;
        return [l * rnd(9, 18), rnd(6, 70)];
      },
      { min: 5 },
      () => rnd(0.6, 0.9),
      lodD,
    ),
  );
  bosque(
    ESP.pino,
    sembrar(80, anillo, { min: 6 }, () => rnd(0.75, 1.2), lodD),
  );
  bosque(
    ESP.cipres,
    sembrar(
      20,
      () => {
        const l = Math.random() < 0.5 ? -1 : 1;
        return [l * rnd(9, 12), rnd(10, 78)];
      },
      { min: 7 },
      () => rnd(0.7, 1),
      lodD,
    ),
  );
  /* bosque lejano: los mismos árboles reales (tronco, ramas y hojas) con muy pocas hojas por rama; la niebla los integra con el fondo */
  const lejano = (): [number, number] => {
    const a = Math.random() * 6.283;
    const r = rnd(95, 235);
    return [Math.cos(a) * r, Math.sin(a) * r * 0.95 - 8];
  };
  const lodL = (): number => 0.15;
  bosque(
    ESP.pino,
    sembrar(Math.round(190 * Q), lejano, { min: 7 }, () => rnd(0.9, 1.5), lodL),
  );
  bosque(
    ESP.roble,
    sembrar(Math.round(70 * Q), lejano, { min: 9 }, () => rnd(0.9, 1.4), lodL),
  );
  bosque(
    ESP.olivo,
    sembrar(Math.round(45 * Q), lejano, { min: 8 }, () => rnd(0.9, 1.4), lodL),
  );

  /* ---- matorral: bolas de hoja a media altura ---- */
  const texMata = robleTex.clone();
  texMata.wrapS = texMata.wrapT = THREE.RepeatWrapping;
  texMata.repeat.set(3, 3);
  texMata.needsUpdate = true;
  const mMata = viento(
    ctx,
    new THREE.MeshStandardMaterial({
      map: texMata,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 0.9,
    }),
    0.04,
    false,
  );
  const NB = 280;
  const matas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), mMata, NB);
  for (let i = 0, k = 0; k < NB && i < NB * 30; i++) {
    const l = Math.random() < 0.5 ? -1 : 1;
    const x = Math.random() < 0.7 ? l * rnd(4.2, 18) : rnd(-40, 40);
    const z = Math.random() < 0.8 ? rnd(6, 80) : rnd(-30, 6);
    if (Math.abs(x) < 3.4 && z > 0) continue;
    if (Math.abs(x) < 13 && z < 7 && z > -22) continue;
    if (enLago(x, z, 27)) continue;
    if (z > 38 && Math.abs(x) < 9) continue;
    const s = rnd(0.35, 0.85);
    _q.setFromAxisAngle(Y, Math.random() * 6.283);
    _m.compose(_v.set(x, s * 0.45, z), _q, _s.set(s * 1.2, s * 0.8, s * 1.2));
    matas.setMatrixAt(k, _m);
    const g = 0.55 + Math.random() * 0.5;
    matas.setColorAt(k, new THREE.Color(g * 0.9, g, g * 0.7));
    k++;
  }
  matas.receiveShadow = true;
  scene.add(matas);

  /* ---- flores ---- */
  const florTex = T(64, 64, (x) => {
    x.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566;
      x.beginPath();
      x.ellipse(32 + Math.cos(a) * 13, 32 + Math.sin(a) * 13, 9, 6, a, 0, 6.283);
      x.fill();
    }
    x.fillStyle = '#f4c542';
    x.beginPath();
    x.arc(32, 32, 7, 0, 6.283);
    x.fill();
  });
  const NF = Math.round(1500 * Q);
  const flores = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.34, 0.34),
    viento(
      ctx,
      new THREE.MeshStandardMaterial({
        map: florTex,
        alphaTest: 0.4,
        side: THREE.DoubleSide,
        roughness: 0.9,
      }),
      0.05,
      false,
    ),
    NF,
  );
  const paleta = [
    [1, 1, 1],
    [1, 0.86, 0.3],
    [0.9, 0.45, 0.65],
    [0.62, 0.5, 0.95],
    [1, 0.5, 0.35],
  ];
  for (let k = 0, i = 0; k < NF && i < NF * 20; i++) {
    const x = rnd(-46, 46);
    const z = rnd(-24, 90);
    if (Math.abs(x) < 3.2 && z > 0) continue;
    if (Math.abs(x) < 13 && z < 7 && z > -22) continue;
    if (enLago(x, z, 27)) continue;
    if (Math.random() < Math.min(0.8, Math.abs(x) / 25)) continue;
    _e.set(-1.2 + Math.random() * 0.4, Math.random() * 6.283, 0);
    _q.setFromEuler(_e);
    _m.compose(_v.set(x, rnd(0.25, 0.55), z), _q, _s.setScalar(rnd(0.8, 1.4)));
    flores.setMatrixAt(k, _m);
    const c = paleta[Math.floor(Math.random() * paleta.length)];
    flores.setColorAt(k, new THREE.Color(c[0], c[1], c[2]));
    k++;
  }
  scene.add(flores);

  /* ---- rocas ---- */
  const NR = 70;
  const rocas = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ color: 0x9a9183, roughness: 0.95, flatShading: true }),
    NR,
  );
  for (let k = 0, i = 0; k < NR && i < NR * 20; i++) {
    const x = rnd(-50, 50);
    const z = rnd(-30, 90);
    if (Math.abs(x) < 3.6 && z > 0) continue;
    if (Math.abs(x) < 13 && z < 7 && z > -22) continue;
    if (enLago(x, z, 27)) continue;
    const s = rnd(0.3, 1.2);
    _e.set(Math.random(), Math.random() * 6, Math.random());
    _q.setFromEuler(_e);
    _m.compose(_v.set(x, s * 0.25, z), _q, _s.set(s * 1.4, s * 0.8, s));
    rocas.setMatrixAt(k, _m);
    const g = 0.7 + Math.random() * 0.4;
    rocas.setColorAt(k, new THREE.Color(g, g * 0.97, g * 0.9));
    k++;
  }
  rocas.castShadow = false;
  rocas.receiveShadow = true;
  scene.add(rocas);

  /* ---- hierba ---- */
  const hierbaTex = T(128, 128, (x) => {
    x.lineCap = 'round';
    for (let i = 0; i < 48; i++) {
      const bx = 8 + Math.random() * 112;
      const alt = 36 + Math.random() * 84;
      const ang = (Math.random() - 0.5) * 0.8;
      const g = 0.5 + Math.random() * 0.5;
      x.strokeStyle = `rgb(${Math.trunc(g * 112)} ${Math.trunc(g * 128)} ${Math.trunc(g * 62)})`;
      x.lineWidth = 1.5 + Math.random() * 1.8;
      x.beginPath();
      x.moveTo(bx, 128);
      x.quadraticCurveTo(bx + ang * alt * 0.5, 128 - alt * 0.6, bx + ang * alt, 128 - alt);
      x.stroke();
    }
  });
  const NH = Math.round(6500 * Q);
  const hierba = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1.5, 1.1).translate(0, 0.55, 0),
    viento(
      ctx,
      new THREE.MeshStandardMaterial({
        map: hierbaTex,
        alphaTest: 0.4,
        side: THREE.DoubleSide,
        roughness: 1,
      }),
      0.16,
      true,
    ),
    NH,
  );
  for (let h = 0; h < NH; ) {
    const x = (Math.random() - 0.5) * 150;
    const z = rnd(-40, 130);
    if (Math.abs(x) < 2.9 && z > 0) continue;
    /* estilóbato (±7,4), escalinata (hasta ±9,5 y z 6,7) y muros: la hierba ya no los atraviesa */
    if (Math.abs(x) < 10.8 && z < 8 && z > -17) continue;
    if (Math.hypot(x, z) > 140 || enLago(x, z, 25)) continue;
    const s = 0.8 + Math.random() * 1.3;
    _q.setFromAxisAngle(Y, Math.random() * 3.1416);
    _m.compose(_v.set(x, 0, z), _q, _s.setScalar(s));
    hierba.setMatrixAt(h, _m);
    const t = 0.66 + 0.22 * Math.sin(x * 0.06 + z * 0.04) + Math.random() * 0.14;
    hierba.setColorAt(h, new THREE.Color(t * 1.04, t, t * 0.78));
    h++;
  }
  hierba.receiveShadow = true;
  scene.add(hierba);
}
