import * as THREE from 'three';
import { crearTextura, rnd, viento, type ContextoEscena } from './base';
import { sierra } from './cielo';

const Y = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();

/** Horizonte con vida: colinas onduladas, un lago con cañas y una capa de praderas con manchas. */
export function crearHorizonte(ctx: ContextoEscena): void {
  sierra(ctx.montes, 120, 185, 10, 11.1, 0x5f8a40, 0xf0d9b8, 0.1, 0);
  sierra(ctx.montes, 170, 240, 18, 13.7, 0x4d7a3a, 0xf0d9b8, 0.16, 0.5);

  crearLago(ctx);
  crearPraderas(ctx);
}

function crearLago(ctx: ContextoEscena): void {
  const { scene } = ctx;
  /* agua propia: fondo verde azulado, reflejo del cielo solo en ángulo rasante (Fresnel), ondas y destello del sol; con el PBR estándar el reflejo lo dejaba blanco */
  const lago = new THREE.Mesh(
    new THREE.CircleGeometry(24, 64),
    new THREE.ShaderMaterial({
      uniforms: { uT: ctx.tiempo, uFog: { value: ctx.niebla.color }, uSol: { value: ctx.sol } },
      vertexShader:
        'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vW; uniform float uT; uniform vec3 uFog; uniform vec3 uSol;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float fbm(vec2 p){ return .5*n(p)+.25*n(p*2.03+3.1)+.125*n(p*4.1+7.7); }
        void main(){ vec3 v=normalize(cameraPosition-vW); vec2 p=vW.xz*.32;
          float a=fbm(p+vec2(uT*.05,uT*.03)), b=fbm(p*1.7-vec2(uT*.04,uT*.02)+5.);
          vec3 nr=normalize(vec3((a-.5)*.5,1.,(b-.5)*.5));
          float f=pow(1.-max(dot(v,nr),0.),3.);
          vec3 fondo=mix(vec3(.04,.20,.26),vec3(.10,.30,.34),a);
          vec3 c=mix(fondo,vec3(.62,.74,.84),clamp(f*.8,0.,1.));
          c+=vec3(1.,.86,.6)*pow(max(dot(reflect(-v,nr),normalize(uSol)),0.),220.)*1.4;
          float d=length(cameraPosition-vW), fg=1.-exp(-pow(.0048*d,2.)); gl_FragColor=vec4(mix(c,uFog,fg),1.); }`,
    }),
  );
  lago.rotation.x = -Math.PI / 2;
  lago.scale.set(1.35, 1, 1);
  lago.position.set(50, 0.04, -25);
  scene.add(lago);

  /* barro y hierba mojada alrededor del agua */
  const orilla = new THREE.Mesh(
    new THREE.RingGeometry(23.4, 28, 64),
    new THREE.MeshStandardMaterial({ color: 0x4a5530, roughness: 1, envMapIntensity: 0.1 }),
  );
  orilla.rotation.x = -Math.PI / 2;
  orilla.scale.set(1.35, 1, 1);
  orilla.position.set(50, 0.03, -25);
  scene.add(orilla);

  const cana = crearTextura(ctx, 64, 128, (x) => {
    x.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const bx = 8 + Math.random() * 48;
      const alt = 40 + Math.random() * 80;
      const g = 0.5 + Math.random() * 0.5;
      x.strokeStyle = `rgb(${Math.trunc(g * 96)} ${Math.trunc(g * 124)} ${Math.trunc(g * 58)})`;
      x.lineWidth = 2 + Math.random() * 1.4;
      x.beginPath();
      x.moveTo(bx, 128);
      x.quadraticCurveTo(
        bx + (Math.random() - 0.5) * 14,
        128 - alt * 0.6,
        bx + (Math.random() - 0.5) * 20,
        128 - alt,
      );
      x.stroke();
    }
  });
  const NC = 260;
  const canas = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1.1, 1.9).translate(0, 0.95, 0),
    viento(
      ctx,
      new THREE.MeshStandardMaterial({
        map: cana,
        alphaTest: 0.4,
        side: THREE.DoubleSide,
        roughness: 1,
      }),
      0.12,
      true,
    ),
    NC,
  );
  for (let i = 0; i < NC; i++) {
    const a = Math.random() * 6.283;
    const rr = 1 + rnd(-0.05, 0.09);
    _q.setFromAxisAngle(Y, Math.random() * 3.14);
    _m.compose(
      _v.set(50 + Math.cos(a) * 24 * 1.35 * rr, 0, -25 + Math.sin(a) * 24 * rr),
      _q,
      _s.setScalar(rnd(0.9, 1.6)),
    );
    canas.setMatrixAt(i, _m);
    canas.setColorAt(i, new THREE.Color(rnd(0.8, 1), rnd(0.85, 1), rnd(0.6, 0.85)));
  }
  canas.frustumCulled = false;
  scene.add(canas);
}

/** Praderas con manchas de verde, ocre y tierra: rompen la llanura lisa del fondo y dan sensación de campo trabajado. */
function crearPraderas(ctx: ContextoEscena): void {
  const mancha = crearTextura(ctx, 512, 512, (x, w, h) => {
    for (let i = 0; i < 460; i++) {
      const px = Math.random() * w;
      const py = Math.random() * h;
      const r = 8 + Math.random() * 44;
      const v = Math.random();
      const c = v < 0.4 ? '44 78 34' : v < 0.7 ? '128 132 64' : '96 74 42';
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, `rgb(${c} / .55)`);
      g.addColorStop(1, `rgb(${c} / 0)`);
      x.fillStyle = g;
      x.fillRect(px - r, py - r, r * 2, r * 2);
    }
  });
  mancha.wrapS = mancha.wrapT = THREE.RepeatWrapping;
  mancha.repeat.set(16, 16);
  const mCubre = new THREE.MeshBasicMaterial({
    map: mancha,
    transparent: true,
    depthWrite: false,
    opacity: 0.8,
  });
  /* el camino está a y=.012: la capa va debajo (.006) y además se descarta sobre el pasillo del camino para que no haya parpadeo (z-fighting) */
  mCubre.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;',
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace(
        '#include <map_fragment>',
        'if(abs(vWp.x)<3.4&&vWp.z>-1.) discard;\n#include <map_fragment>',
      );
  };
  const cubre = new THREE.Mesh(new THREE.CircleGeometry(520, 64), mCubre);
  cubre.rotation.x = -Math.PI / 2;
  cubre.position.y = 0.006;
  ctx.scene.add(cubre);
}
