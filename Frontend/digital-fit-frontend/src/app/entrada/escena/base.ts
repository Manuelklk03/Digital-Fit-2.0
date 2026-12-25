import * as THREE from 'three';

/** Opciones de un material PBR de la carpeta `pbr/` (todas opcionales, como en el prototipo). */
export interface OpcionesPbr {
  color?: number;
  rough?: number;
  normal?: number;
  env?: number;
}

/**
 * Estado compartido por todos los módulos de la escena: renderer, cámara, reloj de shaders,
 * rutas de recursos y el nivel de calidad. Se crea una vez en `crearContexto`.
 */
export interface ContextoEscena {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Tiempo en segundos que leen los shaders (viento, nubes, agua). Lo avanza el bucle. */
  tiempo: THREE.IUniform<number>;
  anisotropia: number;
  cargador: THREE.TextureLoader;
  /** Móviles y equipos modestos: menos vegetación y luces, sombras fijas y menos resolución. */
  calidadBaja: boolean;
  /** Factor de cantidad de vegetación (1 normal, 0,35 en calidad baja). */
  calidad: number;
  rutaAssets: string;
  /** Dirección hacia el sol. El HDRI la reajusta al cargar, por eso se comparte la misma instancia. */
  sol: THREE.Vector3;
  niebla: THREE.FogExp2;
  /** Grupo de montañas y colinas del horizonte. */
  montes: THREE.Group;
}

export const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
export const suave = (t: number): number => t * t * (3 - 2 * t);
export const rnd = (a: number, b: number): number => a + Math.random() * (b - a);

/** ¿Cae (x, z) dentro del lago (elipse centrada en 50, -25) ensanchada `r`? */
export const enLago = (x: number, z: number, r: number): boolean =>
  Math.hypot((x - 50) / 1.35, z + 25) < r;

/** Crea el renderer, la escena y la cámara con los mismos parámetros del prototipo. */
export function crearContexto(lienzo: HTMLCanvasElement, rutaAssets: string): ContextoEscena {
  const renderer = new THREE.WebGLRenderer({
    canvas: lienzo,
    antialias: true,
    powerPreference: 'high-performance',
  });
  const memoria = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const calidadBaja =
    (navigator.hardwareConcurrency || 8) <= 4 ||
    (memoria || 8) <= 4 ||
    Math.min(window.innerWidth, window.innerHeight) < 600;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, calidadBaja ? 1.25 : 1.75));
  renderer.shadowMap.enabled = !calidadBaja;
  renderer.shadowMap.type = calidadBaja ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe9cfa6);
  const niebla = new THREE.FogExp2(0xeadab9, 0.0085);
  scene.fog = niebla;
  const montes = new THREE.Group();
  scene.add(montes);

  return {
    renderer,
    scene,
    // cercano a 0,5: con 0,1 la profundidad de 24 bits de los móviles no basta y las superficies lejanas parpadean
    camera: new THREE.PerspectiveCamera(52, 1, 0.5, 1400),
    tiempo: { value: 0 },
    anisotropia: Math.min(calidadBaja ? 2 : 8, renderer.capabilities.getMaxAnisotropy()),
    cargador: new THREE.TextureLoader(),
    calidadBaja,
    calidad: calidadBaja ? 0.35 : 1,
    rutaAssets,
    sol: new THREE.Vector3(-0.34, 0.2, -1).normalize(),
    niebla,
    montes,
  };
}

/** Lienzo 2D con su contexto (lanza si el navegador no ofrece Canvas 2D). */
export function crearLienzo(
  w: number,
  h: number,
): { canvas: HTMLCanvasElement; x: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const x = canvas.getContext('2d');
  if (!x) throw new Error('Canvas 2D no disponible');
  return { canvas, x };
}

/** Textura sRGB pintada con Canvas 2D (el `crear` del prototipo). */
export function crearTextura(
  ctx: ContextoEscena,
  w: number,
  h: number,
  pintar: (x: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const { canvas, x } = crearLienzo(w, h);
  pintar(x, w, h);
  const tx = new THREE.CanvasTexture(canvas);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = ctx.anisotropia;
  return tx;
}

/** Material estándar con mapas difuso, normal y rugosidad de `pbr/<base>-*.jpg`. */
export function pbr(
  ctx: ContextoEscena,
  base: string,
  rx: number,
  ry: number,
  op: OpcionesPbr = {},
): THREE.MeshStandardMaterial {
  const mapa = (f: string, srgb: boolean): THREE.Texture => {
    const x = ctx.cargador.load(`${ctx.rutaAssets}pbr/${base}-${f}.jpg`);
    x.wrapS = x.wrapT = THREE.RepeatWrapping;
    x.repeat.set(rx, ry);
    x.anisotropy = ctx.anisotropia;
    if (srgb) x.colorSpace = THREE.SRGBColorSpace;
    return x;
  };
  return new THREE.MeshStandardMaterial({
    map: mapa('Diffuse', true),
    normalMap: mapa('nor_gl', false),
    roughnessMap: mapa('Rough', false),
    color: op.color ?? 0xffffff,
    roughness: op.rough ?? 1,
    metalness: 0,
    normalScale: new THREE.Vector2(op.normal ?? 1, op.normal ?? 1),
    envMapIntensity: op.env ?? 0.7,
  });
}

/**
 * Viento: desplaza vértices en el shader. El peso es la altura de la mata (hierba)
 * o constante (hojas).
 */
export function viento<M extends THREE.Material>(
  ctx: ContextoEscena,
  mat: M,
  amp: number,
  porAltura: boolean,
): M {
  mat.onBeforeCompile = (s) => {
    s.uniforms['uT'] = ctx.tiempo;
    s.vertexShader =
      'uniform float uT;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
    #ifdef USE_INSTANCING
      vec3 ip=instanceMatrix[3].xyz;
    #else
      vec3 ip=vec3(0.);
    #endif
    float ph=ip.x*.31+ip.z*.23; float w=${porAltura ? 'position.y' : '1.0'};
    transformed.x+=sin(uT*1.7+ph+position.y*1.4)*${amp.toFixed(3)}*w;
    transformed.z+=cos(uT*1.35+ph*1.3)*${(amp * 0.7).toFixed(3)}*w;`,
      );
  };
  mat.customProgramCacheKey = () => 'v' + amp + porAltura;
  return mat;
}

/** Objeto 3D con geometría y material (malla, puntos, sprite…), solo para recorrerlo al liberar. */
interface ObjetoConRecursos extends THREE.Object3D {
  geometry?: THREE.BufferGeometry;
  material?: THREE.Material | THREE.Material[];
}

/** Libera geometrías, materiales, texturas y sombras de toda la escena (`renderer.dispose()` no lo hace). */
export function liberarEscena(scene: THREE.Scene): void {
  const texturas = new Set<THREE.Texture>();
  const recoger = (v: unknown): void => {
    if (v instanceof THREE.Texture) texturas.add(v);
  };
  scene.traverse((o) => {
    const obj = o as ObjetoConRecursos;
    obj.geometry?.dispose();
    const materiales = Array.isArray(obj.material)
      ? obj.material
      : obj.material
        ? [obj.material]
        : [];
    for (const m of materiales) {
      for (const v of Object.values(m as unknown as Record<string, unknown>)) recoger(v);
      if (m instanceof THREE.ShaderMaterial) {
        for (const u of Object.values(m.uniforms)) recoger(u.value);
      }
      m.dispose();
    }
    if (o instanceof THREE.InstancedMesh) o.dispose();
    if (o instanceof THREE.DirectionalLight || o instanceof THREE.PointLight) o.shadow.dispose();
  });
  recoger(scene.background);
  recoger(scene.environment);
  texturas.forEach((t) => t.dispose());
}
