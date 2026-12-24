import * as THREE from 'three';
import { clamp, suave, type ContextoEscena } from './base';
import type { Cielo } from './cielo';
import type { Luces } from './luces';
import type { Templo } from './templo';
import type { Vida } from './vida';
import { DURACION_ENTRADA } from './tipos';

export interface Recorrido {
  /** Posición del puntero normalizada a [-1, 1] (paralaje suave de la cámara). */
  apuntar(x: number, y: number): void;
  /** Coloca cámara, puerta, luces y animaciones en el instante `t` y dibuja un fotograma. */
  fotograma(t: number, dt: number): void;
}

const aVectores = (puntos: number[][]): THREE.Vector3[] =>
  puntos.map((p) => new THREE.Vector3(p[0], p[1], p[2]));

/** Curvas de la cámara: desde lo alto del camino hasta el fondo del templo (posición y punto de mira). */
export function crearCurvasCamara(): {
  posicion: THREE.CatmullRomCurve3;
  mira: THREE.CatmullRomCurve3;
} {
  return {
    posicion: new THREE.CatmullRomCurve3(
      aVectores([
        [8, 13.5, 76],
        [6, 9, 54],
        [2.4, 5.4, 33],
        [0.4, 3.3, 17],
        [0, 2.8, 8],
        [0, 2.6, 0.2],
        [0, 2.55, -3.4],
        [0, 2.6, -5.6],
      ]),
      false,
      'centripetal',
    ),
    mira: new THREE.CatmullRomCurve3(
      aVectores([
        [0, 4.6, 0],
        [0, 5, -2],
        [0, 4.4, -4],
        [0, 3.5, -6],
        [-0.4, 3.3, -9],
        [-0.9, 3.4, -12],
        [-1.1, 3.6, -14],
        [-1.2, 3.7, -14.6],
      ]),
      false,
      'centripetal',
    ),
  };
}

/** Línea de tiempo de la escena: todo lo que cambia con `t` y el dibujado del fotograma. */
export function crearRecorrido(
  ctx: ContextoEscena,
  partes: { templo: Templo; cielo: Cielo; luces: Luces; vida: Vida; exterior: THREE.Object3D[] },
): Recorrido {
  const { camera, renderer, scene } = ctx;
  const { templo, cielo, luces, vida, exterior } = partes;
  const { posicion: camP, mira: camL } = crearCurvasCamara();
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  const _look = new THREE.Vector3();

  return {
    apuntar(x, y) {
      ptr.x = x;
      ptr.y = y;
    },
    fotograma(t, dt) {
      const tt = Math.min(t, DURACION_ENTRADA);
      const u = suave(clamp(tt / 6.9, 0, 1));
      luces.actualizarSombras(tt);

      /* cámara: curva + paralaje del puntero (se atenúa al abrirse la puerta) + respiración */
      camP.getPoint(u, camera.position);
      camL.getPoint(u, _look);
      ptr.sx += (ptr.x - ptr.sx) * Math.min(1, dt * 3);
      ptr.sy += (ptr.y - ptr.sy) * Math.min(1, dt * 3);
      const par =
        clamp(tt / 1.5, 0, 1) * (1 - clamp((tt - 5) / 1.5, 0, 1) * 0.8) +
        (tt >= DURACION_ENTRADA ? 0.35 : 0);
      camera.position.x += ptr.sx * 0.7 * par;
      camera.position.y += -ptr.sy * 0.35 * par;
      _look.x += ptr.sx * 0.9 * par;
      camera.lookAt(_look);
      camera.position.y += Math.sin(ctx.tiempo.value * 0.7) * 0.03;

      /* puerta y luz interior */
      const ab = suave(clamp((tt - 3.0) / 1.5, 0, 1)) * 1.72;
      for (const h of templo.hojas) h.g.rotation.y = -h.lado * ab;
      const dentro = suave(clamp((tt - 3.2) / 2, 0, 1));
      const int2 = suave(clamp((tt - 4.3) / 1.4, 0, 1));
      templo.luzPuerta.intensity = dentro * 9;
      /* dentro, la luz del exterior se apaga y mandan las luces cálidas con sombra */
      scene.environmentIntensity = 0.8 * (1 - 0.72 * int2);
      luces.hemi.intensity = 0.9 * (1 - 0.7 * int2);
      luces.amb.intensity = 0.3 * (1 - 0.5 * int2);
      luces.luzFrente.intensity = 2.1 * (1 - int2);
      renderer.toneMappingExposure = 1.02 - 0.06 * int2;

      cielo.brilloSol.position.copy(camera.position).addScaledVector(ctx.sol, 520);
      cielo.brilloSol.material.opacity = 0.42 * (1 - suave(clamp((tt - 4.6) / 1.2, 0, 1)));
      luces.sol.position.copy(luces.sol.target.position).addScaledVector(ctx.sol, 110);

      /* braseros */
      const T = ctx.tiempo.value;
      for (const l of templo.llamas) {
        const f = l.fase;
        l.sprite.scale.set(
          0.85 + 0.08 * Math.sin(T * 9 + f),
          1.6 + 0.22 * Math.sin(T * 7 + f * 1.7),
          1,
        );
        l.sprite.material.rotation = 0.04 * Math.sin(T * 5 + f);
      }
      for (const l of templo.lucesBrasero) l.intensity = 5 + 1.4 * Math.sin(T * 8 + l.id);

      vida.actualizar(T, dt);
      // pasada la puerta los muros tapan el bosque y las montañas: no se dibujan
      const fuera = camera.position.z > -4.5;
      for (const o of exterior) o.visible = fuera;
      renderer.render(scene, camera);
    },
  };
}
