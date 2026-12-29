import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  GridHelper,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  OrthographicCamera,
  Quaternion,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { Postura } from '../../../models/ejercicio-propio';
import { ARTICULACIONES, Articulacion, EJE, Vista, conGiro, cuaternion, subir } from './pose';

export interface Aspecto {
  musculo: string;
  material: string | null;
  /** En movimiento no se enseñan los puntos de agarre. */
  animando?: boolean;
}

export interface Escena {
  mostrar(postura: Postura, aspecto: Aspecto, vista: Vista): void;
  miniatura(): string;
  destruir(): void;
}

/** Qué piezas se pintan según el músculo elegido. */
const PIEZAS: Record<string, string[]> = {
  chest: ['pecho'],
  abs: ['cintura'],
  obliques: ['cintura'],
  lats: ['pecho'],
  traps: ['pecho', 'cuello'],
  lower_back: ['cintura'],
  shoulders: ['deltoide'],
  biceps: ['brazo'],
  triceps: ['brazo'],
  forearms: ['antebrazo'],
  glutes: ['pelvis'],
  quads: ['muslo'],
  hamstrings: ['muslo'],
  adductors: ['muslo'],
  calves: ['pierna'],
};

const GRIS = new Color('#9aa0a6');
const NARANJA = new Color('#e8590c');
const METAL = new Color('#7d8894');

/**
 * Maniquí articulado. Sin `alCambiar` solo se ve; con él se pueden arrastrar codos, manos,
 * rodillas, pies, cabeza, pecho y cadera.
 */
export function crearEscena(
  lienzo: HTMLCanvasElement,
  alCambiar?: (postura: Postura) => void,
): Escena {
  const renderer = new WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
  const escena = new Scene();
  const camara = new OrthographicCamera(-1.3, 1.3, 1.45, -1.15, 0.1, 20);
  escena.add(new HemisphereLight('#ffffff', '#555555', 2.2));
  const sol = new DirectionalLight('#ffffff', 1.2);
  sol.position.set(2, 3, 2);
  escena.add(sol);
  const suelo = new GridHelper(2.4, 8, '#888888', '#888888');
  escena.add(suelo);

  const materiales = new Map<string, MeshStandardMaterial>();
  const geometrias: BufferGeometry[] = [];
  const pieza = (
    nombre: string,
    geometria: BufferGeometry,
    padre: Object3D,
    y = 0,
    color = GRIS,
  ): Mesh => {
    geometrias.push(geometria);
    let material = materiales.get(nombre);
    if (!material) {
      material = new MeshStandardMaterial({ color: color.clone(), roughness: 0.7 });
      materiales.set(nombre, material);
    }
    const malla = new Mesh(geometria, material);
    malla.position.y = y;
    padre.add(malla);
    return malla;
  };
  const hueso = (padre: Object3D, x: number, y: number): Group => {
    const grupo = new Group();
    grupo.position.set(x, y, 0);
    padre.add(grupo);
    return grupo;
  };
  const capsula = (radio: number, largo: number) => new CapsuleGeometry(radio, largo, 4, 12);
  const bola = (radio: number) => new SphereGeometry(radio, 16, 12);

  const raiz = hueso(escena, 0, 0.95);
  pieza('pelvis', capsula(0.11, 0.09), raiz).rotation.z = Math.PI / 2;
  const columna = hueso(raiz, 0, 0.05);
  pieza('cintura', capsula(0.105, 0.14), columna, 0.12);
  pieza('pecho', capsula(0.14, 0.14), columna, 0.35);
  const cuello = hueso(columna, 0, 0.56);
  pieza('cuello', capsula(0.045, 0.05), cuello, 0.02);
  pieza('cabeza', bola(0.11), cuello, 0.17);
  pieza('cara', bola(0.025), cuello, 0.17, METAL).position.z = 0.105;

  const extremos = {} as Record<Articulacion, Object3D>;
  const huesos = { raiz, columna, cuello } as Record<Articulacion, Group>;
  const marca = (padre: Object3D, y: number): Object3D => {
    const punto = new Object3D();
    punto.position.y = y;
    padre.add(punto);
    return punto;
  };
  extremos.cuello = marca(cuello, 0.17);
  extremos.columna = marca(columna, 0.4);
  extremos.raiz = raiz;

  for (const [lado, signo] of [
    ['I', 1],
    ['D', -1],
  ] as const) {
    const hombro = hueso(columna, 0.21 * signo, 0.47);
    pieza('deltoide', bola(0.072), hombro);
    pieza('brazo', capsula(0.052, 0.2), hombro, -0.15);
    const codo = hueso(hombro, 0, -0.3);
    pieza('antebrazo', capsula(0.042, 0.19), codo, -0.14);
    pieza('mano', bola(0.05), codo, -0.3);
    const cadera = hueso(raiz, 0.11 * signo, -0.03);
    pieza('muslo', capsula(0.075, 0.29), cadera, -0.22);
    const rodilla = hueso(cadera, 0, -0.45);
    pieza('pierna', capsula(0.056, 0.31), rodilla, -0.21);
    pieza('pie', new BoxGeometry(0.1, 0.06, 0.2), rodilla, -0.44).position.z = 0.05;

    huesos[`hombro${lado}`] = hombro;
    huesos[`codo${lado}`] = codo;
    huesos[`cadera${lado}`] = cadera;
    huesos[`rodilla${lado}`] = rodilla;
    extremos[`hombro${lado}`] = codo;
    extremos[`codo${lado}`] = marca(codo, -0.3);
    extremos[`cadera${lado}`] = rodilla;
    extremos[`rodilla${lado}`] = marca(rodilla, -0.43);
  }

  // Puntos que se agarran con el ratón o el dedo.
  const tiradores = new Group();
  if (alCambiar) {
    const material = new MeshStandardMaterial({ color: '#ffd43b', depthTest: false });
    materiales.set('tirador', material);
    const geometria = bola(0.038);
    geometrias.push(geometria);
    for (const art of ARTICULACIONES) {
      const punto = new Mesh(geometria, material);
      punto.renderOrder = 2;
      punto.userData['articulacion'] = art;
      tiradores.add(punto);
    }
    escena.add(tiradores);
  }

  const utiles = new Group();
  escena.add(utiles);
  let materialPuesto: string | null | undefined;
  const barra = (largo: number): Mesh => {
    const malla = pieza('util', new CylinderGeometry(0.018, 0.018, largo, 10), utiles, 0, METAL);
    malla.rotation.z = Math.PI / 2;
    return malla;
  };
  const ponerMaterial = (material: string | null) => {
    if (material === materialPuesto) return;
    materialPuesto = material;
    utiles.clear();
    if (['dumbbell', 'kettlebell', 'plate', 'ball'].includes(material ?? '')) {
      for (const lado of ['I', 'D']) {
        const peso = new Group();
        peso.userData['mano'] = lado;
        utiles.add(peso);
        if (material === 'dumbbell') {
          const asa = pieza('util', new CylinderGeometry(0.018, 0.018, 0.2, 10), peso, 0, METAL);
          asa.rotation.z = Math.PI / 2;
          for (const x of [-0.11, 0.11]) {
            const disco = new CylinderGeometry(0.075, 0.075, 0.05, 16);
            const malla = pieza('util', disco, peso, 0, METAL);
            malla.rotation.z = Math.PI / 2;
            malla.position.x = x;
          }
        } else {
          pieza('util', bola(material === 'ball' ? 0.12 : 0.09), peso, 0, METAL);
        }
      }
    } else if (['barbell', 'ez_bar', 'smith_machine'].includes(material ?? '')) {
      const eje = barra(1.3);
      eje.userData['entreManos'] = true;
      for (const x of [-0.6, 0.6]) {
        pieza('util', new CylinderGeometry(0.13, 0.13, 0.05, 20), eje, x, METAL);
      }
    } else if (material === 'pullup_bar') {
      barra(1.2).userData['entreManos'] = true;
    } else if (material === 'bench') {
      pieza('util', new BoxGeometry(0.32, 0.4, 1), utiles, 0.2, METAL).position.z = -0.2;
    } else if (material === 'mat') {
      pieza('util', new BoxGeometry(0.7, 0.02, 1.8), utiles, 0.01, METAL);
    }
  };

  const mundo = (objeto: Object3D) => objeto.getWorldPosition(new Vector3());
  const colocarUtiles = () => {
    const izquierda = mundo(extremos.codoI);
    const derecha = mundo(extremos.codoD);
    for (const util of utiles.children) {
      if (util.userData['mano']) {
        util.position.copy(util.userData['mano'] === 'I' ? izquierda : derecha);
      } else if (util.userData['entreManos']) {
        util.position.addVectors(izquierda, derecha).multiplyScalar(0.5);
      }
    }
  };

  let actual: Postura = { altura: 0.95, giros: {} };
  let aspecto: Aspecto = { musculo: '', material: null };
  let vista: Vista = 'frente';

  const pintar = () => {
    const ancho = lienzo.clientWidth || 320;
    const alto = lienzo.clientHeight || 320;
    renderer.setSize(ancho, alto, false);
    const medio = 1.3;
    camara.left = -medio * Math.max(1, ancho / alto);
    camara.right = medio * Math.max(1, ancho / alto);
    camara.top = medio * Math.max(1, alto / ancho);
    camara.bottom = -medio * Math.max(1, alto / ancho);
    camara.updateProjectionMatrix();
    renderer.render(escena, camara);
  };

  const mostrar = (postura: Postura, nuevo: Aspecto, desde: Vista) => {
    actual = postura;
    aspecto = nuevo;
    vista = desde;
    raiz.position.y = postura.altura;
    for (const art of ARTICULACIONES) {
      huesos[art].quaternion.copy(cuaternion(postura, art));
    }
    const pintadas = PIEZAS[nuevo.musculo] ?? [];
    for (const [nombre, material] of materiales) {
      if (nombre === 'tirador' || nombre === 'util' || nombre === 'cara') continue;
      material.color.copy(pintadas.includes(nombre) ? NARANJA : GRIS);
    }
    ponerMaterial(nuevo.material);
    tiradores.visible = !nuevo.animando;
    camara.position.set(desde === 'lado' ? 6 : 0, 1, desde === 'lado' ? 0 : 6);
    camara.lookAt(0, 1, 0);
    escena.updateMatrixWorld(true);
    colocarUtiles();
    for (const punto of tiradores.children) {
      punto.position.copy(mundo(extremos[punto.userData['articulacion'] as Articulacion]));
    }
    pintar();
  };

  // --- Arrastre ---
  let agarrada: Articulacion | null = null;
  const pixeles = (p: Vector3) => {
    const v = p.clone().project(camara);
    return { x: ((v.x + 1) / 2) * lienzo.clientWidth, y: ((1 - v.y) / 2) * lienzo.clientHeight };
  };
  const enElPlano = (e: PointerEvent) => {
    const caja = lienzo.getBoundingClientRect();
    return new Vector3(
      ((e.clientX - caja.left) / caja.width) * 2 - 1,
      1 - ((e.clientY - caja.top) / caja.height) * 2,
      0,
    ).unproject(camara);
  };
  const agarrar = (e: PointerEvent) => {
    const caja = lienzo.getBoundingClientRect();
    let mejor = 30;
    for (const punto of tiradores.children) {
      const p = pixeles(punto.position);
      const distancia = Math.hypot(p.x - e.clientX + caja.left, p.y - e.clientY + caja.top);
      if (distancia < mejor) {
        mejor = distancia;
        agarrada = punto.userData['articulacion'] as Articulacion;
      }
    }
    if (agarrada) lienzo.setPointerCapture(e.pointerId);
  };
  const arrastrar = (e: PointerEvent) => {
    if (!agarrada || !alCambiar) return;
    const destino = enElPlano(e);
    if (agarrada === 'raiz') {
      alCambiar(subir(actual, destino.y - actual.altura));
      return;
    }
    // Se gira el hueso en el plano de la vista hasta que apunte al puntero.
    const hueso = huesos[agarrada];
    const eje = EJE[vista];
    const origen = mundo(hueso);
    const antes = mundo(extremos[agarrada]).sub(origen).projectOnPlane(eje);
    const despues = destino.sub(origen).projectOnPlane(eje);
    if (antes.lengthSq() < 1e-4 || despues.lengthSq() < 1e-4) return;
    const giro = new Quaternion().setFromUnitVectors(antes.normalize(), despues.normalize());
    const padre = hueso.parent!.getWorldQuaternion(new Quaternion());
    const local = padre.clone().invert().multiply(giro).multiply(padre).multiply(hueso.quaternion);
    alCambiar(conGiro(actual, agarrada, local));
  };
  const soltar = () => (agarrada = null);
  if (alCambiar) {
    lienzo.addEventListener('pointerdown', agarrar);
    lienzo.addEventListener('pointermove', arrastrar);
    lienzo.addEventListener('pointerup', soltar);
    lienzo.addEventListener('pointercancel', soltar);
  }
  const observador = new ResizeObserver(() => mostrar(actual, aspecto, vista));
  observador.observe(lienzo);

  return {
    mostrar,
    miniatura: () => {
      tiradores.visible = false;
      suelo.visible = false;
      renderer.setSize(160, 200, false);
      camara.left = -0.96;
      camara.right = 0.96;
      camara.top = 1.2;
      camara.bottom = -1.2;
      camara.updateProjectionMatrix();
      renderer.render(escena, camara);
      // Se lee justo después de dibujar, antes de que el navegador vacíe el búfer.
      const imagen = lienzo.toDataURL('image/webp', 0.8);
      tiradores.visible = !aspecto.animando;
      suelo.visible = true;
      pintar();
      return imagen;
    },
    destruir: () => {
      observador.disconnect();
      lienzo.removeEventListener('pointerdown', agarrar);
      lienzo.removeEventListener('pointermove', arrastrar);
      lienzo.removeEventListener('pointerup', soltar);
      lienzo.removeEventListener('pointercancel', soltar);
      geometrias.forEach((g) => g.dispose());
      materiales.forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
