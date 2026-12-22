import * as THREE from 'three';
import { crearTextura, pbr, type ContextoEscena } from './base';

/** Hoja de la puerta: gira sobre sus goznes (`lado` = -1 izquierda, 1 derecha). */
export interface HojaPuerta {
  g: THREE.Group;
  lado: number;
}

export interface LlamaBrasero {
  sprite: THREE.Sprite;
  /** Fase aleatoria para que las cuatro llamas no parpadeen al unísono. */
  fase: number;
}

export interface Templo {
  hojas: HojaPuerta[];
  luzPuerta: THREE.PointLight;
  llamas: LlamaBrasero[];
  lucesBrasero: THREE.PointLight[];
  /** Mármol compartido con los plintos de las estatuas. */
  mPiedra: THREE.MeshStandardMaterial;
}

/** Medidas del templo (frente en z=0, fondo en z=-14,6; la puerta se abre al fondo luminoso). */
const YB = 0.6;
const H = 5.6;
const YT = YB + H + 0.4;
const WH = 6.8;
const DH = 5.0;
const DW = 1.6;

/** Caja con UV en proporción a su tamaño (`tile` metros por repetición) para que la textura no se estire. */
function caja(w: number, h: number, d: number, tile = 3): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes['uv'];
  const dims = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, (uv.getX(k) * dims[f][0]) / tile, (uv.getY(k) * dims[f][1]) / tile);
    }
  }
  return g;
}

/** Fuste dórico: 20 acanaladuras, éntasis y estrechamiento hacia arriba. */
function geometriaFuste(): THREE.CylinderGeometry {
  const rb = 0.6;
  const rt = 0.47;
  const g = new THREE.CylinderGeometry(rt, rb, H, 96, 16, true);
  const p = g.attributes['position'];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const ang = Math.atan2(z, x);
    const t = y / H + 0.5;
    const r0 = rt + (rb - rt) * (1 - t);
    const bulto = 1 + 0.022 * Math.sin(t * Math.PI);
    const flauta = 1 - 0.085 * Math.pow(1 - Math.abs(Math.cos(ang * 10)), 1.35);
    const r = r0 * bulto * flauta;
    p.setXYZ(i, Math.cos(ang) * r, y, Math.sin(ang) * r);
  }
  g.computeVertexNormals();
  const uv = g.attributes['uv'];
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 2);
  return g;
}

/** Crea el templo completo: fachada, cella con la puerta, interior iluminado y braseros. */
export function crearTemplo(ctx: ContextoEscena): Templo {
  const { scene } = ctx;
  const mPiedra = pbr(ctx, 'mb', 1, 1, { rough: 0.85 });
  const mColumna = pbr(ctx, 'mb', 2.4, 1.4, { rough: 0.8, normal: 1.5 });
  const mSuelo = pbr(ctx, 'mb', 1, 1, { color: 0xd9d2c2, rough: 0.72, env: 0.6, normal: 1 });
  const mMuro = pbr(ctx, 'mb', 1, 1, { color: 0xe9e2d4, rough: 0.92, normal: 1.8 });
  const mFriso = new THREE.MeshStandardMaterial({
    color: 0x17130f,
    roughness: 0.7,
    metalness: 0.1,
  });
  const templo = new THREE.Group();
  scene.add(templo);

  const add = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    cast = true,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    templo.add(m);
    return m;
  };

  /* columna dórica: fuste, tres anillos, equino y ábaco */
  const gFuste = geometriaFuste();
  const gEq = new THREE.CylinderGeometry(0.8, 0.5, 0.28, 56);
  const gAb = new THREE.BoxGeometry(1.65, 0.24, 1.65);
  const gAn = new THREE.CylinderGeometry(0.55, 0.55, 0.04, 40);
  const columna = (x: number, z: number): void => {
    add(gFuste, mColumna, x, YB + H / 2, z);
    for (let i = 0; i < 3; i++) add(gAn, mPiedra, x, YB + H - 0.03 - i * 0.06, z, false);
    add(gEq, mPiedra, x, YB + H + 0.14, z);
    add(gAb, mPiedra, x, YB + H + 0.28 + 0.12, z);
  };
  const COLX = [-5.4, -1.8, 1.8, 5.4];
  COLX.forEach((x) => columna(x, 0));
  for (const lado of [-1, 1]) for (const z of [-4.5, -9, -13.5]) columna(lado * 5.4, z);

  /* estilóbato y escalinata */
  add(caja(14.8, 0.6, 18.4), mSuelo, 0, 0.3, -6.2, false);
  for (let k = 1; k <= 3; k++) {
    const top = 0.6 - 0.2 * k;
    add(caja(14.8 + k * 1.4, top, 1.2), mPiedra, 0, top / 2, 3.1 + 0.6 + (k - 1) * 1.2, false);
  }

  /* entablamento: arquitrabe, friso con el nombre en oro y cornisa */
  const rotulo = crearTextura(ctx, 2048, 200, (x, w, h) => {
    x.fillStyle = '#17130f';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#9b7430';
    x.lineWidth = 4;
    x.strokeRect(14, 14, w - 28, h - 28);
    x.font = '600 118px Cinzel, serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    if ('letterSpacing' in x) x.letterSpacing = '26px';
    const g = x.createLinearGradient(0, 40, 0, 170);
    g.addColorStop(0, '#fff1bd');
    g.addColorStop(0.5, '#d6ad54');
    g.addColorStop(1, '#8d6722');
    x.fillStyle = g;
    x.fillText('DIGITAL · FIT', w / 2 + 13, h / 2 + 6);
  });
  add(caja(13.8, 0.8, 1.5), mPiedra, 0, YT + 0.4, 0);
  add(caja(13.5, 1.1, 1.3), mFriso, 0, YT + 1.35, 0);
  {
    const r = new THREE.Mesh(
      new THREE.PlaneGeometry(10.2, 1),
      new THREE.MeshStandardMaterial({
        map: rotulo,
        emissiveMap: rotulo,
        emissive: 0xffffff,
        emissiveIntensity: 0.45,
        roughness: 0.5,
        metalness: 0.3,
      }),
    );
    r.position.set(0, YT + 1.35, 0.652);
    templo.add(r);
  }
  add(caja(14.4, 0.34, 1.9), mPiedra, 0, YT + 2.07, 0);
  for (const lado of [-1, 1]) {
    add(caja(1.5, 0.8, 15.4), mPiedra, lado * 5.4, YT + 0.4, -6.9);
    add(caja(1.3, 1.1, 15.4), mFriso, lado * 5.4, YT + 1.35, -6.9);
    add(caja(1.9, 0.34, 15.6), mPiedra, lado * 5.4, YT + 2.07, -6.9);
  }

  /* frontón: triángulo macizo + tímpano; el tejado apoya exactamente sobre las pendientes (sin atravesar el mármol) */
  const yF = YT + 2.24;
  const hF = 2.5;
  const hw = 7.2;
  {
    const s = new THREE.Shape();
    s.moveTo(-hw, 0);
    s.lineTo(hw, 0);
    s.lineTo(0, hF);
    s.closePath();
    const fr = new THREE.Mesh(
      new THREE.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: false }),
      mPiedra,
    );
    fr.position.set(0, yF, -0.7);
    fr.castShadow = fr.receiveShadow = true;
    templo.add(fr);
    const s2 = new THREE.Shape();
    s2.moveTo(-hw + 1.1, 0.45);
    s2.lineTo(hw - 1.1, 0.45);
    s2.lineTo(0, hF - 0.95);
    s2.closePath();
    const tim = new THREE.Mesh(
      new THREE.ExtrudeGeometry(s2, { depth: 0.08, bevelEnabled: false }),
      pbr(ctx, 'mb', 1.4, 1, { color: 0xb9ab92, rough: 0.92, normal: 1.2 }),
    );
    tim.position.set(0, yF, 0.68);
    templo.add(tim);
    const th = Math.atan2(hF, hw);
    const Ls = Math.hypot(hw, hF);
    const esp = 0.32;
    const mTej = pbr(ctx, 'tejas', 3.5, 9, { rough: 0.85, normal: 1.5, env: 0.3 });
    for (const lado of [-1, 1]) {
      const d = new THREE.Vector3(-lado * hw, hF, 0).normalize();
      const n = new THREE.Vector3(lado * hF, hw, 0).normalize();
      const c = new THREE.Vector3((lado * hw) / 2, yF + hF / 2, 0)
        .addScaledVector(n, esp / 2 - 0.005)
        .addScaledVector(d, -0.3);
      const tj = new THREE.Mesh(new THREE.BoxGeometry(Ls + 0.6, esp, 16.8), mTej);
      tj.position.set(c.x, c.y, -7.4);
      tj.rotation.z = -lado * th;
      tj.castShadow = tj.receiveShadow = true;
      templo.add(tj);
    }
    const cum = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 16.8), mTej);
    cum.position.set(0, yF + hF + esp * 0.62, -7.4);
    cum.castShadow = true;
    templo.add(cum);
    for (const lado of [-1, 1]) {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), mPiedra);
      ac.position.set(lado * (hw + 0.1), yF + 0.35, 0.3);
      ac.castShadow = true;
      templo.add(ac);
    }
    const ac = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), mPiedra);
    ac.position.set(0, yF + hF + 0.6, 0.3);
    ac.castShadow = true;
    templo.add(ac);
  }

  /* cella: muros con hueco de puerta, techo de casetones y fondo abierto a la luz */
  for (const lado of [-1, 1]) add(caja(0.8, WH, 10.6), mMuro, lado * 4.1, YB + WH / 2, -9.3);
  for (const lado of [-1, 1]) {
    add(caja(4.1 - DW, WH, 0.8), mMuro, lado * (DW + (4.1 - DW) / 2), YB + WH / 2, -3.8);
  }
  add(caja(DW * 2, WH - DH, 0.8), mMuro, 0, YB + DH + (WH - DH) / 2, -3.8);
  for (const lado of [-1, 1])
    add(caja(0.3, DH, 1.0), mPiedra, lado * (DW + 0.12), YB + DH / 2, -3.8);
  add(caja(DW * 2 + 0.8, 0.4, 1.1), mPiedra, 0, YB + DH + 0.2, -3.8);
  {
    const cas = crearTextura(ctx, 512, 512, (x) => {
      x.fillStyle = '#b8a68a';
      x.fillRect(0, 0, 512, 512);
      for (const [i, c] of [
        [34, '#8e7c62'],
        [74, '#6f5f49'],
        [120, '#4a3f31'],
      ] as const) {
        x.fillStyle = c;
        x.fillRect(i, i, 512 - i * 2, 512 - i * 2);
      }
      x.strokeStyle = 'rgb(255 244 220 / .5)';
      x.lineWidth = 2;
      x.strokeRect(34, 34, 444, 444);
    });
    cas.wrapS = cas.wrapT = THREE.RepeatWrapping;
    cas.repeat.set(3, 5);
    const tc = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 10.8),
      new THREE.MeshStandardMaterial({
        map: cas,
        roughness: 0.9,
        emissive: 0x5a4a36,
        emissiveIntensity: 0.18,
      }),
    );
    tc.rotation.x = Math.PI / 2;
    tc.position.set(0, YB + WH, -9.2);
    templo.add(tc);
  }

  /* hojas de la puerta: bronce con paneles, giran sobre sus goznes hacia dentro */
  const mBronce = new THREE.MeshStandardMaterial({
    color: 0x8a6738,
    metalness: 0.65,
    roughness: 0.42,
    emissive: 0x2a1608,
    emissiveIntensity: 0.35,
  });
  const mPanel = new THREE.MeshStandardMaterial({
    color: 0x5d4426,
    metalness: 0.6,
    roughness: 0.5,
  });
  const hojas: HojaPuerta[] = [-1, 1].map((lado) => {
    const g = new THREE.Group();
    g.position.set(lado * DW, YB + DH / 2, -3.62);
    const base = new THREE.Mesh(new THREE.BoxGeometry(DW - 0.04, DH - 0.02, 0.14), mBronce);
    base.position.x = -lado * (DW / 2);
    base.castShadow = true;
    g.add(base);
    for (const py of [-1.25, 1.25]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(DW - 0.5, 1.9, 0.06), mPanel);
      p.position.set(-lado * (DW / 2), py, 0.1);
      g.add(p);
    }
    const asa = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 16, 10),
      new THREE.MeshStandardMaterial({ color: 0xd6ad54, metalness: 0.8, roughness: 0.3 }),
    );
    asa.position.set(-lado * (DW - 0.25), 0, 0.14);
    g.add(asa);
    templo.add(g);
    return { g, lado };
  });

  /* ---- interior: muro de fondo con nicho de luz (ya no se ve el bosque desde dentro), columnas, greca y camino ---- */
  add(caja(8.8, WH, 0.8), mMuro, 0, YB + WH / 2, -15.0);
  for (const lado of [-1, 1]) for (const z of [-6.6, -9.6, -12.6]) columna(lado * 2.7, z);
  const nicho = crearTextura(ctx, 256, 420, (x, _w, h) => {
    x.beginPath();
    x.moveTo(8, h);
    x.lineTo(8, 130);
    x.arc(128, 130, 120, Math.PI, 0);
    x.lineTo(248, h);
    x.closePath();
    const g = x.createRadialGradient(128, 300, 10, 128, 260, 300);
    g.addColorStop(0, '#ffeec0');
    g.addColorStop(0.45, '#ffd58a');
    g.addColorStop(1, '#d9893f');
    x.fillStyle = g;
    x.fill();
  });
  const pn = new THREE.Mesh(
    new THREE.PlaneGeometry(3, 4.9),
    new THREE.MeshBasicMaterial({ map: nicho, transparent: true, toneMapped: false, fog: false }),
  );
  pn.position.set(0, YB + 2.46, -14.58);
  templo.add(pn);
  for (const lado of [-1, 1]) add(caja(0.32, 5.2, 0.3), mBronce, lado * 1.72, YB + 2.6, -14.5);
  add(caja(3.76, 0.34, 0.3), mBronce, 0, YB + 5.2, -14.5);
  const lzN = new THREE.PointLight(0xffd08a, 24, 19, 1.25);
  lzN.position.set(0, 3.4, -13.2);
  lzN.castShadow = true;
  lzN.shadow.mapSize.set(1024, 1024);
  lzN.shadow.bias = -0.003;
  lzN.shadow.normalBias = 0.03;
  lzN.shadow.radius = 5;
  lzN.shadow.camera.near = 0.4;
  lzN.shadow.camera.far = 20;
  templo.add(lzN);

  /* sombras de contacto falsas: bajo cada columna y en la base de los muros, para que no parezca plástico */
  const aoT = crearTextura(ctx, 128, 128, (x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgb(0 0 0 / .55)');
    g.addColorStop(1, 'rgb(0 0 0 / 0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  });
  for (const lado of [-1, 1]) {
    for (const z of [-6.6, -9.6, -12.6]) {
      const ao = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 2.6),
        new THREE.MeshBasicMaterial({ map: aoT, transparent: true, depthWrite: false, fog: false }),
      );
      ao.rotation.x = -Math.PI / 2;
      ao.position.set(lado * 2.7, YB + 0.02, z);
      templo.add(ao);
    }
  }
  const baseT = crearTextura(ctx, 8, 64, (x, w, h) => {
    const g = x.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, 'rgb(0 0 0 / .5)');
    g.addColorStop(1, 'rgb(0 0 0 / 0)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  });
  for (const lado of [-1, 1]) {
    const b = new THREE.Mesh(
      new THREE.PlaneGeometry(10.6, 1.6),
      new THREE.MeshBasicMaterial({ map: baseT, transparent: true, depthWrite: false, fog: false }),
    );
    b.rotation.y = (-lado * Math.PI) / 2;
    b.position.set(lado * 3.685, YB + 0.8, -9.3);
    templo.add(b);
  }
  const glowT = crearTextura(ctx, 128, 128, (x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgb(255 226 160 / .85)');
    g.addColorStop(1, 'rgb(255 200 110 / 0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  });
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowT,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0.2,
      fog: false,
    }),
  );
  glow.scale.set(6.5, 8, 1);
  glow.position.set(0, YB + 2.7, -14.2);
  templo.add(glow);
  const greca = crearTextura(ctx, 512, 64, (x) => {
    x.fillStyle = '#d8cdb6';
    x.fillRect(0, 0, 512, 64);
    x.strokeStyle = '#8c6a36';
    x.lineWidth = 5;
    for (let i = 0; i < 8; i++) {
      const o = i * 64;
      x.beginPath();
      x.moveTo(o + 6, 56);
      x.lineTo(o + 6, 8);
      x.lineTo(o + 54, 8);
      x.lineTo(o + 54, 44);
      x.lineTo(o + 22, 44);
      x.lineTo(o + 22, 24);
      x.lineTo(o + 38, 24);
      x.lineTo(o + 38, 34);
      x.stroke();
    }
    x.fillStyle = '#8c6a36';
    x.fillRect(0, 0, 512, 4);
    x.fillRect(0, 60, 512, 4);
  });
  greca.wrapS = greca.wrapT = THREE.RepeatWrapping;
  greca.repeat.set(10.6 / 4.4, 1);
  for (const lado of [-1, 1]) {
    const b = new THREE.Mesh(
      new THREE.PlaneGeometry(10.6, 0.55),
      new THREE.MeshStandardMaterial({ map: greca, roughness: 0.8 }),
    );
    b.rotation.y = (-lado * Math.PI) / 2;
    b.position.set(lado * 3.68, YB + 3.2, -9.3);
    b.receiveShadow = true;
    templo.add(b);
  }
  const cam = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 10.8),
    pbr(ctx, 'mb', 1, 4, { color: 0x4a423a, rough: 0.4, normal: 0.7 }),
  );
  cam.rotation.x = -Math.PI / 2;
  cam.position.set(0, YB + 0.012, -9.4);
  cam.receiveShadow = true;
  templo.add(cam);
  for (const lado of [-1, 1]) {
    const fl = new THREE.Mesh(
      new THREE.PlaneGeometry(0.07, 10.8),
      new THREE.MeshStandardMaterial({
        color: 0xc9a24a,
        metalness: 0.7,
        roughness: 0.35,
        emissive: 0x3a2a08,
        emissiveIntensity: 0.4,
      }),
    );
    fl.rotation.x = -Math.PI / 2;
    fl.position.set(lado * 1.62, YB + 0.016, -9.4);
    templo.add(fl);
  }
  const luzPuerta = new THREE.PointLight(0xffd9a0, 0, 26, 1.5);
  luzPuerta.position.set(0, 3.8, -5.5);
  templo.add(luzPuerta);

  const { llamas, lucesBrasero } = crearBraseros(ctx, templo);
  return { hojas, luzPuerta, llamas, lucesBrasero, mPiedra };
}

/** Cuatro braseros de bronce con llama (sprite aditivo) y luz parpadeante: dos en la entrada, dos al fondo. */
function crearBraseros(
  ctx: ContextoEscena,
  templo: THREE.Group,
): { llamas: LlamaBrasero[]; lucesBrasero: THREE.PointLight[] } {
  const flamaTex = crearTextura(ctx, 128, 256, (x) => {
    const g = x.createRadialGradient(64, 170, 6, 64, 150, 100);
    g.addColorStop(0, 'rgb(255 214 130 / .95)');
    g.addColorStop(0.3, 'rgb(255 150 50 / .9)');
    g.addColorStop(0.62, 'rgb(220 80 20 / .55)');
    g.addColorStop(1, 'rgb(180 40 8 / 0)');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(64, 8);
    x.bezierCurveTo(112, 90, 124, 150, 92, 214);
    x.bezierCurveTo(78, 246, 50, 246, 36, 214);
    x.bezierCurveTo(4, 150, 18, 90, 64, 8);
    x.fill();
  });
  const llamas: LlamaBrasero[] = [];
  const lucesBrasero: THREE.PointLight[] = [];
  const bronce = new THREE.MeshStandardMaterial({
    color: 0xb2763a,
    metalness: 0.4,
    roughness: 0.42,
    emissive: 0x2a1608,
    emissiveIntensity: 0.5,
  });
  const perfil = [
    [0, 0],
    [0.26, 0],
    [0.44, 0.16],
    [0.58, 0.4],
    [0.64, 0.6],
    [0.58, 0.64],
    [0.5, 0.48],
    [0.32, 0.28],
    [0, 0.24],
  ].map((p) => new THREE.Vector2(p[0], p[1]));
  const posiciones = [
    [-3.6, 1.9],
    [3.6, 1.9],
    [-2.95, -13.95],
    [2.95, -13.95],
  ];
  for (const [px, pz] of posiciones) {
    const g = new THREE.Group();
    g.position.set(px, YB, pz);
    g.scale.setScalar(0.8);
    const cu = new THREE.Mesh(new THREE.LatheGeometry(perfil, 32), bronce);
    cu.position.y = 1.05;
    cu.castShadow = true;
    g.add(cu);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.5;
      const b = new THREE.Vector3(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
      const al = new THREE.Vector3(Math.cos(a) * 0.22, 1.1, Math.sin(a) * 0.22);
      const dv = al.clone().sub(b);
      const pa = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, dv.length(), 8), bronce);
      pa.position.copy(b).addScaledVector(dv, 0.5);
      pa.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.clone().normalize());
      g.add(pa);
    }
    const br = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 16, 8),
      new THREE.MeshStandardMaterial({
        color: 0x2a1008,
        emissive: 0xff4a10,
        emissiveIntensity: 0.5,
        roughness: 1,
      }),
    );
    br.scale.y = 0.38;
    br.position.y = 1.32;
    g.add(br);
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flamaTex,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0.95,
        fog: false,
      }),
    );
    sprite.scale.set(0.85, 1.6, 1);
    sprite.position.y = 2.15;
    g.add(sprite);
    llamas.push({ sprite, fase: Math.random() * 9 });
    const lz = new THREE.PointLight(0xff9440, 5, 10, 1.7);
    lz.position.y = 2.4;
    g.add(lz);
    lucesBrasero.push(lz);
    templo.add(g);
  }
  return { llamas, lucesBrasero };
}
