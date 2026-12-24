import * as THREE from 'three';
import type { ContextoEscena } from './base';

export interface Luces {
  sol: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  amb: THREE.AmbientLight;
  luzFrente: THREE.DirectionalLight;
  /** Recalcula las sombras cada 3 fotogramas mientras se abre la puerta; después quedan congeladas. */
  actualizarSombras(tt: number): void;
  /** Fuerza el recálculo de las sombras en los próximos fotogramas (saltos de tiempo y capturas). */
  forzarSombras(): void;
}

/**
 * Sol con sombras, luz de hemisferio, ambiente y luz frontal. Hay que crearlas al final:
 * se recorre la escena para congelar las sombras de todas las luces que las proyectan
 * (el sol y la luz interior del templo).
 *
 * Lo único que se mueve entre esas luces y el templo son las hojas de la puerta, así que las
 * sombras se recalculan cada 3 fotogramas hasta t=5,2 s y después quedan congeladas: el sol (2048²)
 * y la luz del interior (6 caras) dejan de redibujarse en la pantalla del login.
 */
export function crearLuces(ctx: ContextoEscena): Luces {
  const { scene } = ctx;
  const sol = new THREE.DirectionalLight(0xffc98a, 3.4);
  sol.castShadow = true;
  sol.shadow.mapSize.set(ctx.calidadBaja ? 1024 : 2048, ctx.calidadBaja ? 1024 : 2048);
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.04;
  Object.assign(sol.shadow.camera, {
    left: -26,
    right: 26,
    top: 22,
    bottom: -14,
    near: 1,
    far: 220,
  });
  sol.target.position.set(0, 3, 6);
  scene.add(sol, sol.target);
  const hemi = new THREE.HemisphereLight(0xdbe8ff, 0xb89d78, 0.9);
  const amb = new THREE.AmbientLight(0xffecd2, 0.3);
  scene.add(hemi, amb);
  const luzFrente = new THREE.DirectionalLight(0xfff0d6, 2.1);
  luzFrente.position.set(14, 22, 90);
  luzFrente.target.position.set(0, 4, 10);
  scene.add(luzFrente, luzFrente.target);

  const lucesSombra: (THREE.DirectionalLight | THREE.PointLight)[] = [];
  scene.traverse((o) => {
    if ((o instanceof THREE.DirectionalLight || o instanceof THREE.PointLight) && o.castShadow) {
      // en calidad baja las luces puntuales no dan sombra: cada una redibuja la escena seis veces
      if (ctx.calidadBaja && o instanceof THREE.PointLight) {
        o.castShadow = false;
        return;
      }
      o.shadow.autoUpdate = false;
      lucesSombra.push(o);
    }
  });
  let fSombra = 2;
  let nFot = 0;

  return {
    sol,
    hemi,
    amb,
    luzFrente,
    actualizarSombras(tt) {
      if (fSombra > 0 || (!ctx.calidadBaja && ++nFot % 3 === 0 && tt < 5.2)) {
        for (const l of lucesSombra) l.shadow.needsUpdate = true;
        fSombra = Math.max(0, fSombra - 1);
      }
    },
    forzarSombras() {
      fSombra = 2;
    },
  };
}
