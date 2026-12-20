import * as THREE from 'three';
import { crearLienzo, crearTextura, type ContextoEscena } from './base';

interface DefinicionEstatua {
  img: string;
  lado: number;
  z: number;
}

const DEFS: DefinicionEstatua[] = [
  { img: 'estatua-cuerpo', lado: -1, z: 8.5 },
  { img: 'atleta-lanzador', lado: 1, z: 8.5 },
  { img: 'estatua-halterofilo', lado: -1, z: 17 },
  { img: 'estatua-mujer', lado: 1, z: 17 },
];

/**
 * Carga la imagen y calcula el recuadro de la figura por su canal alfa (se muestrea de 2 en 2 píxeles)
 * para que la textura solo cubra la figura. Devuelve la textura recortada y su relación ancho/alto.
 */
async function recortar(
  ctx: ContextoEscena,
  url: string,
): Promise<{ t: THREE.Texture; r: number }> {
  const img = new Image();
  img.src = url;
  await img.decode();
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const { x } = crearLienzo(w, h);
  x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, w, h).data;
  let x0 = w;
  let y0 = h;
  let x1 = 0;
  let y1 = 0;
  for (let y = 0; y < h; y += 2) {
    for (let xx = 0; xx < w; xx += 2) {
      if (d[(y * w + xx) * 4 + 3] > 40) {
        if (xx < x0) x0 = xx;
        if (xx > x1) x1 = xx;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  x0 = Math.max(0, x0 - 2);
  y0 = Math.max(0, y0 - 2);
  x1 = Math.min(w, x1 + 2);
  y1 = Math.min(h, y1 + 2);
  const t = new THREE.Texture(img);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ctx.anisotropia;
  t.repeat.set((x1 - x0) / w, (y1 - y0) / h);
  t.offset.set(x0 / w, 1 - y1 / h);
  t.needsUpdate = true;
  return { t, r: (x1 - x0) / (y1 - y0) };
}

/** Cuatro estatuas sobre plinto a ambos lados del camino: figura recortada por alfa sobre un plano con base de mármol. */
export function crearEstatuas(ctx: ContextoEscena, mPiedra: THREE.Material): Promise<void> {
  const { scene } = ctx;
  const sombraTex = crearTextura(ctx, 128, 128, (x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgb(0 0 0 / .6)');
    g.addColorStop(1, 'rgb(0 0 0 / 0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  });
  return Promise.all(
    DEFS.map(async (d) => {
      try {
        const { t, r } = await recortar(ctx, `${ctx.rutaAssets}estatuas/${d.img}.webp`);
        const Hs = 3.7;
        const W = Hs * r;
        const g = new THREE.Group();
        g.position.set(d.lado * 4.4, 0, d.z);
        scene.add(g);
        const ped = new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 2), mPiedra);
        ped.position.y = 0.6;
        ped.castShadow = ped.receiveShadow = true;
        g.add(ped);
        const cor = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 2.3), mPiedra);
        cor.position.y = 1.29;
        cor.castShadow = true;
        g.add(cor);
        const top = 1.38;
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(Math.max(0.6, W * 0.36), Math.max(0.68, W * 0.42), 0.14, 32),
          mPiedra,
        );
        base.position.y = top + 0.07;
        base.castShadow = base.receiveShadow = true;
        g.add(base);
        const so = new THREE.Mesh(
          new THREE.PlaneGeometry(W * 1.5, W * 1.5),
          new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false }),
        );
        so.rotation.x = -Math.PI / 2;
        so.position.y = top + 0.005;
        g.add(so);
        const mat = new THREE.MeshStandardMaterial({
          map: t,
          bumpMap: t,
          bumpScale: 2,
          emissiveMap: t,
          emissive: 0xffffff,
          emissiveIntensity: 0.22,
          roughness: 0.8,
          alphaTest: 0.5,
          side: THREE.DoubleSide,
        });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(W, Hs), mat);
        m.position.y = top + 0.14 - 0.03 + Hs / 2;
        m.rotation.y = -d.lado * 0.38;
        m.castShadow = true;
        g.add(m);
      } catch (e) {
        console.warn('estatua', d.img, e instanceof Error ? e.message : e);
      }
    }),
  ).then(() => undefined);
}
