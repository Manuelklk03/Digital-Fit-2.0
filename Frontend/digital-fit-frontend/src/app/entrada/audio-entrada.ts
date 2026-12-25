import { clamp, rnd, suave } from './escena/base';

/**
 * Sonido sintetizado de la entrada (sin archivos ni licencias): viento, pájaros, brasas,
 * crujido y golpe de la puerta, soplo y acorde de luz, y un pad en re dórico.
 * Durante la entrada no hay control para silenciarlo; el login, donde el ambiente sigue sonando, sí lo ofrece (`fijarSonido`).
 */
export interface AudioEntrada {
  /** Crea el contexto de audio y lo reanuda en el primer gesto del usuario (política de autoplay). */
  iniciar(): void;
  /** Ajusta las capas y dispara los efectos según el tiempo `t` de la línea de tiempo. */
  actualizar(t: number): void;
  /** Tras un salto, los efectos de la puerta y la luz ya no deben sonar. */
  saltar(): void;
  /** Vuelve a armar los efectos puntuales para otra reproducción. */
  reiniciar(): void;
  /** Silencia o devuelve el sonido con un fundido corto, sin cerrar el contexto. */
  fijarSonido(activo: boolean): void;
  /** Quita los listeners y cierra el contexto. Se puede llamar más de una vez. */
  destruir(): void;
}

interface Efectos {
  /** Crujido de la puerta. */
  p?: number;
  /** Golpe al abrirse. */
  t?: number;
  /** Soplo y acorde de luz. */
  l?: number;
}

const GESTOS = ['pointerdown', 'keydown', 'touchstart'] as const;

export function crearAudio(alCambiar: (sonando: boolean) => void, ligero = false): AudioEntrada {
  let ctx: AudioContext | null = null;
  let bus: GainNode;
  let ruidoBuf: AudioBuffer;
  let gVientoCapa: GainNode;
  let gFuegoCapa: GainNode;
  let gPad: GainNode;
  let salida: GainNode | undefined;
  let sonidoActivo = true;
  let flags: Efectos = {};
  let siguientePajaro = 0;
  let temporizador: ReturnType<typeof setTimeout> | undefined;

  /** Cadena de audio: ruido de viento y de brasas, pad y reverb sobre un bus común. */
  function construir(c: AudioContext): void {
    const out = c.createGain();
    salida = out;
    out.gain.value = 0;
    out.connect(c.destination);
    bus = c.createGain();
    bus.connect(out);
    if (!ligero) {
      const len = c.sampleRate * 2.4;
      const ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
      }
      const rev = c.createConvolver();
      rev.buffer = ir;
      const rg = c.createGain();
      rg.gain.value = 0.4;
      rev.connect(rg);
      rg.connect(out);
      bus.connect(rev);
    }
    ruidoBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const nd = ruidoBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const ruido = (): AudioBufferSourceNode => {
      const s = c.createBufferSource();
      s.buffer = ruidoBuf;
      s.loop = true;
      s.start();
      return s;
    };
    const v = ruido();
    const vf = c.createBiquadFilter();
    vf.type = 'bandpass';
    vf.frequency.value = 480;
    vf.Q.value = 0.7;
    gVientoCapa = c.createGain();
    gVientoCapa.gain.value = 0;
    v.connect(vf);
    vf.connect(gVientoCapa);
    gVientoCapa.connect(bus);
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.09;
    const lg = c.createGain();
    lg.gain.value = 220;
    lfo.connect(lg);
    lg.connect(vf.frequency);
    lfo.start();
    const fu = ruido();
    const ff = c.createBiquadFilter();
    ff.type = 'highpass';
    ff.frequency.value = 2200;
    gFuegoCapa = c.createGain();
    gFuegoCapa.gain.value = 0;
    fu.connect(ff);
    ff.connect(gFuegoCapa);
    gFuegoCapa.connect(bus);
    gPad = c.createGain();
    gPad.gain.value = 0;
    gPad.connect(bus);
    [73.42, 110, 146.83, 174.61, 220, 293.66].forEach((hz, i) => {
      const o = c.createOscillator();
      o.type = i < 2 ? 'sine' : 'triangle';
      o.frequency.value = hz;
      o.detune.value = i % 2 ? 5 : -5;
      const g = c.createGain();
      g.gain.value = i < 2 ? 0.5 : 0.18;
      const tr = c.createOscillator();
      tr.frequency.value = 0.05 + i * 0.013;
      const tg = c.createGain();
      tg.gain.value = 0.12;
      tr.connect(tg);
      tg.connect(g.gain);
      tr.start();
      o.connect(g);
      g.connect(gPad);
      o.start();
    });
    out.gain.value = sonidoActivo ? 0.9 : 0;
  }

  /** Nota con rampa exponencial de frecuencia y envolvente corta. */
  function tono(
    c: AudioContext,
    tipo: OscillatorType,
    f0: number,
    f1: number,
    dur: number,
    vol: number,
    delay = 0,
    pan = 0,
  ): void {
    const o = c.createOscillator();
    const g = c.createGain();
    const p = typeof c.createStereoPanner === 'function' ? c.createStereoPanner() : null;
    const t0 = c.currentTime + delay;
    o.type = tipo;
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.04, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    if (p) {
      p.pan.value = pan;
      g.connect(p);
      p.connect(bus);
    } else g.connect(bus);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  const pajaro = (c: AudioContext): void => {
    const pan = rnd(-0.8, 0.8);
    const f = rnd(2200, 3800);
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      tono(c, 'sine', f * rnd(0.9, 1.1), f * rnd(1.1, 1.4), 0.09, 0.05, i * 0.13, pan);
    }
  };

  const acorde = (c: AudioContext): void => {
    [293.66, 440, 587.33, 880].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      const t0 = c.currentTime + i * 0.12;
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.06, t0 + 1.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 4.2);
      o.connect(g);
      g.connect(bus);
      o.start(t0);
      o.stop(t0 + 4.4);
    });
  };

  const soplo = (c: AudioContext): void => {
    const s = c.createBufferSource();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    const t0 = c.currentTime;
    s.buffer = ruidoBuf;
    s.loop = true;
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(300, t0);
    f.frequency.exponentialRampToValueAtTime(3200, t0 + 1.5);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.11, t0 + 1.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.2);
    s.connect(f);
    f.connect(g);
    g.connect(bus);
    s.start(t0);
    s.stop(t0 + 2.3);
  };

  const quitarGestos = (arrancar: () => void): void => {
    for (const ev of GESTOS) window.removeEventListener(ev, arrancar);
  };
  let arrancarGesto: (() => void) | null = null;

  return {
    iniciar() {
      if (ctx) return;
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const c = new Ctor(ligero ? { latencyHint: 'playback' } : undefined);
      ctx = c;
      construir(c);
      /* el navegador solo deja arrancar el sonido tras un gesto: hasta entonces se avisa al componente */
      const arrancar = (): void => {
        c.resume().catch(() => undefined);
      };
      arrancarGesto = arrancar;
      const estado = (): void => {
        const ok = c.state === 'running';
        alCambiar(ok);
        if (ok) quitarGestos(arrancar);
      };
      c.onstatechange = estado;
      c.resume().catch(() => undefined);
      for (const ev of GESTOS) window.addEventListener(ev, arrancar);
      temporizador = setTimeout(estado, 400);
      estado();
    },

    actualizar(tt) {
      const c = ctx;
      if (!c) return;
      const ahora = c.currentTime;
      const dentro = suave(clamp((tt - 4.4) / 1, 0, 1));
      gVientoCapa.gain.setTargetAtTime(0.1 * (1 - 0.5 * dentro) + 0.02, ahora, 0.3);
      gPad.gain.setTargetAtTime(0.09 * suave(clamp(tt / 2.5, 0, 1)), ahora, 0.5);
      const cerca = suave(clamp((tt - 2) / 1.5, 0, 1)) * (1 - suave(clamp((tt - 5.4) / 0.8, 0, 1)));
      gFuegoCapa.gain.setTargetAtTime(cerca * 0.05 * (0.3 + Math.random() * 0.9), ahora, 0.02);
      if (tt < 5.2 && ahora > siguientePajaro) {
        pajaro(c);
        siguientePajaro = ahora + rnd(1.1, 3.2);
      }
      if (tt < 2.5) flags = {};
      const F = flags;
      if (tt > 3.0 && tt < 3.9 && !F.p) {
        F.p = 1;
        tono(c, 'triangle', 95, 52, 1.6, 0.06);
      }
      if (tt > 4.4 && tt < 5.3 && !F.t) {
        F.t = 1;
        tono(c, 'sine', 70, 36, 0.8, 0.2);
      }
      if (tt > 5.5 && tt < 6.4 && !F.l) {
        F.l = 1;
        soplo(c);
        acorde(c);
      }
    },

    saltar() {
      flags = { p: 1, t: 1, l: 1 };
    },

    reiniciar() {
      flags = {};
    },

    fijarSonido(activo) {
      sonidoActivo = activo;
      if (ctx && salida) salida.gain.setTargetAtTime(activo ? 0.9 : 0, ctx.currentTime, 0.15);
    },

    destruir() {
      if (temporizador !== undefined) clearTimeout(temporizador);
      temporizador = undefined;
      if (arrancarGesto) quitarGestos(arrancarGesto);
      arrancarGesto = null;
      const c = ctx;
      ctx = null;
      if (c) {
        c.onstatechange = null;
        c.close().catch(() => undefined);
      }
    },
  };
}
