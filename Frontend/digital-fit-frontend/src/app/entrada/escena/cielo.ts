import * as THREE from 'three';
import { clamp, crearTextura, type ContextoEscena } from './base';

export interface Cielo {
  brilloSol: THREE.Sprite;
  /** Resuelve cuando el HDRI está aplicado (o ha fallado: la escena funciona sin él). */
  hdri: Promise<void>;
}

/* ---------- ruido para las montañas (funciones puras, sin WebGL) ---------- */

/** Hash determinista de una celda 2D en [0, 1). */
export const hashCelda = (x: number, y: number): number => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Ruido de valor suavizado (interpolación bilineal con curva cúbica). */
export const ruidoValor = (x: number, y: number): number => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  return (
    hashCelda(xi, yi) * (1 - u) * (1 - v) +
    hashCelda(xi + 1, yi) * u * (1 - v) +
    hashCelda(xi, yi + 1) * (1 - u) * v +
    hashCelda(xi + 1, yi + 1) * u * v
  );
};

/** Cresta fractal: 5 octavas de ruido plegado. */
export const cresta = (x: number, y: number): number => {
  let a = 0.55;
  let f = 1;
  let s = 0;
  for (let o = 0; o < 5; o++) {
    const n = 1 - Math.abs(ruidoValor(x * f, y * f) * 2 - 1);
    s += a * n * n;
    f *= 1.95;
    a *= 0.42;
  }
  return s;
};

const VERTICE_DOMO =
  'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';

/**
 * Anillo de montañas con relieve (crestas fractales con bruma) y roca con textura procedural
 * en el shader: manchas, veteado y estratos que se ven a cualquier distancia.
 */
export function sierra(
  grupo: THREE.Group,
  r0: number,
  r1: number,
  alto: number,
  seed: number,
  cRoca: number,
  cBruma: number,
  bruma: number,
  fb = 0,
): void {
  const bosqueC = new THREE.Color(0x2f4a2a);
  const NA = 900;
  const NR = 16;
  const pos = new Float32Array((NA + 1) * (NR + 1) * 3);
  const idx: number[] = [];
  const haze = new THREE.Color(cBruma);
  const roca = new THREE.Color(cRoca);
  for (let j = 0; j <= NR; j++) {
    const t = j / NR;
    const r = r0 + (r1 - r0) * t;
    const env = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.02)), 0.75);
    for (let i = 0; i <= NA; i++) {
      const a = (i / NA) * Math.PI * 2;
      const k = 3.6;
      const hh = cresta(
        Math.cos(a) * k + r * 0.011 + seed,
        Math.sin(a) * k + r * 0.011 + seed * 1.7,
      );
      const o = (j * (NA + 1) + i) * 3;
      pos[o] = Math.cos(a) * r;
      pos[o + 1] = -6 + alto * env * (0.18 + hh * 0.95);
      pos[o + 2] = Math.sin(a) * r;
    }
  }
  for (let j = 0; j < NR; j++) {
    for (let i = 0; i < NA; i++) {
      const a = j * (NA + 1) + i;
      const b = a + 1;
      const c = a + NA + 1;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes['normal'];
  const col = new Float32Array(pos.length);
  const luz = new THREE.Vector3(-0.8, 0.5, 0.3).normalize();
  const nieve = new THREE.Color(0xf1efe9);
  const tmp = new THREE.Color();
  for (let v = 0; v < pos.length / 3; v++) {
    const alt = (pos[v * 3 + 1] + 6) / alto;
    const dl = Math.max(0, n.getX(v) * luz.x + n.getY(v) * luz.y + n.getZ(v) * luz.z);
    /* veteado de la roca: rompe el color plano */
    const rz =
      ruidoValor(pos[v * 3] * 0.05 + seed, pos[v * 3 + 2] * 0.05) * 0.55 +
      ruidoValor(pos[v * 3] * 0.22, pos[v * 3 + 2] * 0.22) * 0.45;
    tmp.copy(roca).multiplyScalar((0.3 + 1.0 * dl) * (0.72 + 0.56 * rz));
    if (alt > 0.5) tmp.lerp(nieve, Math.min(1, (alt - 0.5) * 3.4) * (0.35 + 0.65 * dl));
    if (fb) tmp.lerp(bosqueC, clamp(1 - alt * 3.2, 0, 1) * fb);
    tmp.lerp(haze, Math.min(0.92, bruma + 0.1 * (1 - alt)));
    col[v * 3] = tmp.r;
    col[v * 3 + 1] = tmp.g;
    col[v * 3 + 2] = tmp.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      vertexShader:
        'varying vec3 vC; varying vec3 vP; void main(){ vC=color; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 vC; varying vec3 vP;
          float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
          float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
          float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.1+vec2(3.7,1.3); a*=.5; } return s; }
          void main(){ float g=fbm(vP.xz*.09+vP.y*.05), e=fbm(vec2(vP.x*.35+vP.z*.2,vP.y*.5)), s=fbm(vec2(vP.y*.3+g*9.,vP.x*.03));
            vec3 c=vC*(.8+.5*g)*(.93+.14*s)*(.86+.28*e)*1.12;
            gl_FragColor=vec4(pow(c,vec3(.4545)),1.); }`,
    }),
  );
  m.frustumCulled = false;
  grupo.add(m);
}

/** Lee un HDR de Radiance con codificación RLE y devuelve píxeles float RGBA (fila 0 abajo). */
export function leerHDR(buf: ArrayBuffer): { w: number; h: number; px: Float32Array } {
  const b = new Uint8Array(buf);
  let pos = 0;
  const linea = (): string => {
    let s = '';
    while (b[pos] !== 10) s += String.fromCharCode(b[pos++]);
    pos++;
    return s;
  };
  linea();
  let m: RegExpMatchArray | null;
  do {
    m = linea().match(/^([-+]Y)\s+(\d+)\s+([-+]X)\s+(\d+)/);
  } while (!m);
  const h = +m[2];
  const w = +m[4];
  const px = new Float32Array(w * h * 4);
  const sc = new Uint8Array(w * 4);
  for (let y = 0; y < h; y++) {
    if (b[pos] !== 2 || b[pos + 1] !== 2) throw new Error('HDR no RLE');
    pos += 4;
    for (let c = 0; c < 4; c++) {
      let i = 0;
      while (i < w) {
        let n = b[pos++];
        if (n > 128) {
          n -= 128;
          const v = b[pos++];
          while (n--) sc[i++ * 4 + c] = v;
        } else {
          while (n--) sc[i++ * 4 + c] = b[pos++];
        }
      }
    }
    const fila = (h - 1 - y) * w * 4;
    for (let i = 0; i < w; i++) {
      const e = sc[i * 4 + 3];
      const f = e ? Math.pow(2, e - 136) : 0;
      px[fila + i * 4] = sc[i * 4] * f;
      px[fila + i * 4 + 1] = sc[i * 4 + 1] * f;
      px[fila + i * 4 + 2] = sc[i * 4 + 2] * f;
      px[fila + i * 4 + 3] = 1;
    }
  }
  return { w, h, px };
}

/**
 * Carga el HDRI, lo usa de fondo y de entorno, y de él deduce el color de la niebla,
 * el del suelo y la dirección real del sol.
 */
async function aplicarHdri(
  ctx: ContextoEscena,
  matSuelo: THREE.MeshStandardMaterial,
): Promise<void> {
  try {
    const r = await fetch(`${ctx.rutaAssets}hdri/aarfontein_sunrise_1k.hdr`);
    if (!r.ok) throw new Error(String(r.status));
    const { w, h, px } = leerHDR(await r.arrayBuffer());
    const luminancia = (o: number): number =>
      px[o] * 0.2126 + px[o + 1] * 0.7152 + px[o + 2] * 0.0722;
    let mx = 0;
    let sx = 0;
    let sy = 0;
    let sw = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const l = luminancia((y * w + x) * 4);
        if (l > mx) mx = l;
      }
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const l = luminancia((y * w + x) * 4);
        if (l > mx * 0.6) {
          sx += x * l;
          sy += y * l;
          sw += l;
        }
      }
    }
    const u = sx / sw / w;
    const v = sy / sw / h;
    const fi = (u - 0.5) * 2 * Math.PI;
    const la = (v - 0.5) * Math.PI;
    const solAz = Math.atan2(Math.cos(la) * Math.sin(fi), Math.cos(la) * Math.cos(fi));
    const solEl = la;
    const objAz = Math.atan2(-1, -0.34);
    const rot = solAz - objAz;
    const media = (y0: number, y1: number): number[] => {
      let rr = 0;
      let g = 0;
      let bb = 0;
      let n = 0;
      for (let y = Math.floor(y0 * h); y < Math.floor(y1 * h); y++) {
        for (let x = 0; x < w; x += 4) {
          const o = (y * w + x) * 4;
          rr += px[o];
          g += px[o + 1];
          bb += px[o + 2];
          n++;
        }
      }
      return [rr / n, g / n, bb / n];
    };
    const hor = media(0.47, 0.52);
    const sue = media(0.3, 0.45);
    const hp = new Uint16Array(px.length);
    for (let i = 0; i < px.length; i++) hp[i] = THREE.DataUtils.toHalfFloat(Math.min(px[i], 65504)); // el sol satura el medio flotante
    const tex = new THREE.DataTexture(hp, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.LinearSRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    const pm = new THREE.PMREMGenerator(ctx.renderer);
    const env = pm.fromEquirectangular(tex).texture;
    pm.dispose();
    const scene = ctx.scene;
    scene.background = tex;
    scene.backgroundRotation.y = rot;
    scene.backgroundIntensity = 0.7;
    scene.environment = env;
    scene.environmentRotation.y = rot;
    scene.environmentIntensity = 0.8;
    const tm = (c: number[]): number[] =>
      c.map((q) => Math.pow(Math.min(1, (q / (1 + q)) * 1.6), 1 / 2.2));
    const fc = tm(hor);
    ctx.niebla.color.setRGB(Math.pow(fc[0], 2.2), Math.pow(fc[1], 2.2), Math.pow(fc[2], 2.2));
    ctx.niebla.density = 0.0048;
    ctx.niebla.color.lerp(new THREE.Color(0xa9bfb4), 0.62);
    const sg = tm(sue);
    matSuelo.color.setRGB(0.66 + sg[0] * 0.1, 0.84 + sg[1] * 0.08, 0.5 + sg[2] * 0.1);
    ctx.sol
      .set(Math.cos(objAz) * Math.cos(solEl), Math.sin(solEl), Math.sin(objAz) * Math.cos(solEl))
      .normalize();
  } catch (e) {
    console.warn('HDRI no disponible:', e instanceof Error ? e.message : e);
  }
}

/** Cielo: capa de nubes con luz rasante, domo de degradado, resplandor del sol, HDRI y montañas. */
export function crearCielo(ctx: ContextoEscena, matSuelo: THREE.MeshStandardMaterial): Cielo {
  const { scene, sol } = ctx;

  const nubes = new THREE.Mesh(
    new THREE.SphereGeometry(560, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: { uT: ctx.tiempo, uSol: { value: sol } },
      vertexShader: VERTICE_DOMO,
      fragmentShader: `varying vec3 vD; uniform float uT; uniform vec3 uSol;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
      void main(){ vec3 d=normalize(vD); if(d.y<.015) discard;
        vec2 p=d.xz/(d.y+.14); vec2 q=p*.9+vec2(uT*.012,uT*.004);
        float w=fbm(q*1.5+fbm(q*.6)*1.6); float dens=smoothstep(.5,.8,w);
        float w2=fbm((q+uSol.xz*.15)*1.5+fbm(q*.6)*1.6); float luz=clamp((w-w2)*6.+.5,0.,1.);
        float s=max(dot(d,uSol),0.);
        vec3 sombra=vec3(.50,.54,.66), claro=mix(vec3(1.,.96,.88),vec3(1.,.66,.4),pow(s,1.4));
        vec3 c=mix(sombra,claro,luz); c+=vec3(1.,.8,.5)*pow(s,6.)*.35*dens;
        float a=dens*smoothstep(.015,.2,d.y)*.9;
        vec2 r=vec2(p.x*.25,p.y*2.2)+uT*.006; float ci=smoothstep(.55,.9,fbm(r*3.4)); a=max(a,ci*.28*smoothstep(.05,.5,d.y));
        gl_FragColor=vec4(c,a); }`,
    }),
  );
  nubes.frustumCulled = false;
  nubes.renderOrder = -1;
  scene.add(nubes);

  /* degradado del cielo: el HDRI de amanecer es muy claro arriba; este domo lo lleva a un azul profundo en el cénit y deja el horizonte cálido */
  const domo = new THREE.Mesh(
    new THREE.SphereGeometry(540, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: { uSol: { value: sol } },
      vertexShader: VERTICE_DOMO,
      fragmentShader: `varying vec3 vD; uniform vec3 uSol; void main(){ vec3 d=normalize(vD); float y=clamp(d.y,0.,1.); float s=max(dot(d,uSol),0.);
      vec3 c=mix(vec3(.42,.62,.88),vec3(.14,.31,.70),smoothstep(.25,.9,y));
      gl_FragColor=vec4(c,smoothstep(.04,.65,y)*.66*(1.-.75*pow(s,3.))); }`,
    }),
  );
  domo.frustumCulled = false;
  domo.renderOrder = -2;
  scene.add(domo);

  const brilloSol = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: crearTextura(ctx, 256, 256, (x) => {
        const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
        g.addColorStop(0, 'rgb(255 244 214 / 1)');
        g.addColorStop(0.12, 'rgb(255 214 150 / .65)');
        g.addColorStop(0.45, 'rgb(255 170 90 / .16)');
        g.addColorStop(1, 'rgb(255 150 70 / 0)');
        x.fillStyle = g;
        x.fillRect(0, 0, 256, 256);
      }),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
      opacity: 0.8,
    }),
  );
  brilloSol.scale.set(170, 170, 1);
  scene.add(brilloSol);

  const hdri = aplicarHdri(ctx, matSuelo);

  /* roca cálida + bruma azulada: cuanto más lejos, más azul (perspectiva atmosférica) */
  sierra(ctx.montes, 330, 470, 125, 1.3, 0x7b736a, 0xbccbe0, 0.26, 0.0);
  sierra(ctx.montes, 270, 360, 70, 4.1, 0x4a6e46, 0xb4c8d0, 0.15, 0.6);
  sierra(ctx.montes, 235, 300, 36, 7.7, 0x34602c, 0xaec4b4, 0.06, 0.85);

  return { brilloSol, hdri };
}
