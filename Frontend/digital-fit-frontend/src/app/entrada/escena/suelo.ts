import * as THREE from 'three';
import { crearLienzo, pbr, type ContextoEscena } from './base';

/** Material de la llanura exterior. El HDRI le ajusta el color al cargar, por eso se crea aparte. */
export function crearMaterialSuelo(ctx: ContextoEscena): THREE.MeshStandardMaterial {
  return pbr(ctx, 'suelo', 95, 95, { color: 0xe6dcb4, rough: 1, normal: 0.5, env: 0.2 });
}

/** Llanura circular que se funde con el horizonte, camino de mármol hasta el templo y dos filetes dorados. */
export function crearSuelo(ctx: ContextoEscena, matSuelo: THREE.MeshStandardMaterial): void {
  const { scene } = ctx;
  {
    /* máscara radial: el borde del círculo se vuelve transparente */
    const { canvas, x } = crearLienzo(256, 256);
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.5, '#fff');
    g.addColorStop(0.97, '#000');
    g.addColorStop(1, '#000');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    matSuelo.alphaMap = new THREE.CanvasTexture(canvas);
    matSuelo.transparent = true;
  }
  const exterior = new THREE.Mesh(new THREE.CircleGeometry(520, 96), matSuelo);
  exterior.rotation.x = -Math.PI / 2;
  exterior.position.y = -0.02;
  exterior.receiveShadow = true;
  scene.add(exterior);

  const camino = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 110),
    pbr(ctx, 'mb', 1, 22, { color: 0x4a423a, rough: 0.42, normal: 0.7 }),
  );
  camino.rotation.x = -Math.PI / 2;
  camino.position.set(0, 0.012, 3 + 55 + 0.8);
  camino.receiveShadow = true;
  scene.add(camino);
  for (const lado of [-1, 1]) {
    const f = new THREE.Mesh(
      new THREE.PlaneGeometry(0.08, 110),
      new THREE.MeshStandardMaterial({
        color: 0xc9a24a,
        metalness: 0.7,
        roughness: 0.35,
        emissive: 0x3a2a08,
        emissiveIntensity: 0.4,
      }),
    );
    f.rotation.x = -Math.PI / 2;
    f.position.set(lado * 2.2, 0.016, 58.8);
    scene.add(f);
  }
}
