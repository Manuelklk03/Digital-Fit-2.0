import * as THREE from 'three';
import { crearTextura, rnd, type ContextoEscena } from './base';

interface Ave {
  grupo: THREE.Group;
  ala1: THREE.Mesh;
  ala2: THREE.Mesh;
  cx: number;
  cz: number;
  r: number;
  y: number;
  v: number;
  f: number;
  fr: number;
}

interface Mariposa {
  sprite: THREE.Sprite;
  cx: number;
  cz: number;
  f: number;
  sp: number;
}

interface HojaQueCae {
  x: number;
  y: number;
  z: number;
  v: number;
  ph: number;
  r: number;
}

export interface Vida {
  /** `T` = reloj de shaders (s); `dt` = segundos desde el fotograma anterior. */
  actualizar(T: number, dt: number): void;
}

const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();

/** Pájaros, mariposas, hojas que caen y polen. */
export function crearVida(ctx: ContextoEscena): Vida {
  const { scene } = ctx;

  const aves: Ave[] = [];
  {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([0, 0, 0.28, 1.1, 0, 0, 0, 0, -0.28]), 3),
    );
    const mat = new THREE.MeshBasicMaterial({ color: 0x2a2622, side: THREE.DoubleSide, fog: true });
    for (let i = 0; i < 14; i++) {
      const g = new THREE.Group();
      const a = new THREE.Mesh(geo, mat);
      const b = new THREE.Mesh(geo, mat);
      b.scale.x = -1;
      g.add(a, b);
      g.scale.setScalar(rnd(0.8, 1.3));
      aves.push({
        grupo: g,
        ala1: a,
        ala2: b,
        cx: rnd(-12, 12),
        cz: rnd(-30, 0),
        r: rnd(18, 55),
        y: rnd(16, 36),
        v: rnd(0.12, 0.26) * (Math.random() < 0.5 ? -1 : 1),
        f: rnd(0, 6),
        fr: rnd(7, 11),
      });
      scene.add(g);
    }
  }

  const alaTex = crearTextura(ctx, 64, 64, (x) => {
    x.fillStyle = '#f0a63a';
    x.beginPath();
    x.ellipse(20, 26, 16, 22, -0.4, 0, 6.283);
    x.fill();
    x.beginPath();
    x.ellipse(44, 26, 16, 22, 0.4, 0, 6.283);
    x.fill();
    x.fillStyle = '#2a1a0c';
    x.fillRect(31, 10, 3, 40);
  });
  const mariposas: Mariposa[] = [];
  const nMariposas = ctx.calidadBaja ? 0 : 9; // en una pantalla estrecha una mariposa cercana tapa media escena
  for (let i = 0; i < nMariposas; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: alaTex,
        transparent: true,
        depthWrite: false,
        color: i % 3 ? 0xffffff : 0xaed4ff,
      }),
    );
    s.scale.set(0.32, 0.32, 1);
    mariposas.push({ sprite: s, cx: rnd(-7, 7), cz: rnd(6, 45), f: rnd(0, 9), sp: rnd(0.4, 0.9) });
    scene.add(s);
  }

  const hojaCae = crearTextura(ctx, 32, 32, (x) => {
    x.fillStyle = '#fff';
    x.beginPath();
    x.ellipse(16, 16, 6, 13, 0.5, 0, 6.283);
    x.fill();
  });
  const NC = 70;
  const caen = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.22, 0.22),
    new THREE.MeshBasicMaterial({
      map: hojaCae,
      transparent: true,
      alphaTest: 0.3,
      side: THREE.DoubleSide,
    }),
    NC,
  );
  const caeD: HojaQueCae[] = [];
  for (let i = 0; i < NC; i++) {
    caeD.push({
      x: rnd(-14, 14),
      y: rnd(0, 14),
      z: rnd(-8, 55),
      v: rnd(0.25, 0.6),
      ph: rnd(0, 9),
      r: rnd(0, 6),
    });
    caen.setColorAt(i, new THREE.Color().setHSL(rnd(0.08, 0.2), 0.6, rnd(0.35, 0.55)));
  }
  caen.frustumCulled = false;
  scene.add(caen);

  const nP = 420;
  const pPos = new Float32Array(nP * 3);
  const gp = new THREE.BufferGeometry();
  for (let i = 0; i < nP; i++) {
    pPos[i * 3] = rnd(-18, 18);
    pPos[i * 3 + 1] = rnd(0.4, 9);
    pPos[i * 3 + 2] = rnd(-14, 60);
  }
  gp.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const polen = new THREE.Points(
    gp,
    new THREE.PointsMaterial({
      map: crearTextura(ctx, 64, 64, (x) => {
        const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgb(255 236 190 / 1)');
        g.addColorStop(1, 'rgb(255 236 190 / 0)');
        x.fillStyle = g;
        x.fillRect(0, 0, 64, 64);
      }),
      size: 0.09,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffe2ae,
    }),
  );
  polen.frustumCulled = false;
  scene.add(polen);

  return {
    actualizar(T, dt) {
      for (const d of aves) {
        const a = T * d.v + d.f;
        d.grupo.position.set(
          d.cx + Math.cos(a) * d.r,
          d.y + Math.sin(T * 0.3 + d.f) * 1.5,
          d.cz + Math.sin(a) * d.r,
        );
        d.grupo.rotation.y = -a + (d.v > 0 ? 0 : Math.PI) - Math.PI / 2;
        const w = Math.sin(T * d.fr + d.f) * 0.55;
        d.ala1.rotation.z = w;
        d.ala2.rotation.z = -w;
      }
      for (const d of mariposas) {
        const a = T * d.sp + d.f;
        d.sprite.position.set(
          d.cx + Math.sin(a * 1.3) * 3.5,
          1.1 + Math.sin(a * 2.1) * 0.5,
          d.cz + Math.cos(a) * 4,
        );
        d.sprite.scale.x = 0.12 + 0.22 * Math.abs(Math.sin(T * 14 + d.f));
      }
      for (let i = 0; i < NC; i++) {
        const d = caeD[i];
        d.y -= d.v * dt;
        if (d.y < 0) {
          d.y = rnd(9, 14);
          d.x = rnd(-14, 14);
          d.z = rnd(-8, 55);
        }
        _e.set(T * 2 + d.r, T * 1.4 + d.ph, 0);
        _q.setFromEuler(_e);
        _m.compose(
          _v.set(d.x + Math.sin(T * 0.8 + d.ph) * 1.6, d.y, d.z + Math.cos(T * 0.6 + d.ph) * 1.1),
          _q,
          _s.setScalar(1),
        );
        caen.setMatrixAt(i, _m);
      }
      caen.instanceMatrix.needsUpdate = true;
      const pp = pPos;
      for (let i = 0; i < nP; i++) {
        pp[i * 3 + 1] += Math.sin(T * 0.6 + i) * 0.0016 + 0.0012;
        pp[i * 3] += Math.sin(T * 0.3 + i * 1.7) * 0.0018;
        if (pp[i * 3 + 1] > 9.5) pp[i * 3 + 1] = 0.4;
      }
      gp.attributes['position'].needsUpdate = true;
    },
  };
}
