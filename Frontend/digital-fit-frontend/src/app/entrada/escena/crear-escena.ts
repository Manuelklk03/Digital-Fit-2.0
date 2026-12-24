import { crearAudio } from '../audio-entrada';
import { crearContexto, liberarEscena, type ContextoEscena } from './base';
import { crearCielo } from './cielo';
import { crearEstatuas } from './estatuas';
import { crearHorizonte } from './horizonte';
import { crearLuces } from './luces';
import { crearRecorrido } from './recorrido';
import { crearMaterialSuelo, crearSuelo } from './suelo';
import { crearTemplo } from './templo';
import { DURACION_ENTRADA, type CrearEscena, type EscenaEntrada } from './tipos';
import { crearVegetacion } from './vegetacion';
import { crearVida } from './vida';

/** Espera a que acabe `p` (con éxito o con error) o a que pasen `ms`, lo que ocurra antes. */
function conTope(p: Promise<unknown>, ms: number): Promise<void> {
  return new Promise<void>((resolver) => {
    const id = setTimeout(resolver, ms);
    const fin = (): void => {
      clearTimeout(id);
      resolver();
    };
    p.then(fin, fin);
  });
}

/** Ajusta el buffer de dibujo y la cámara al tamaño del lienzo (o de la ventana si aún no tiene). */
function medir(ctx: ContextoEscena, lienzo: HTMLCanvasElement): void {
  const w = lienzo.clientWidth || window.innerWidth;
  const h = lienzo.clientHeight || window.innerHeight;
  ctx.renderer.setSize(w, h, false);
  ctx.camera.aspect = w / h;
  ctx.camera.fov = w / h < 1 ? 66 : 52;
  ctx.camera.updateProjectionMatrix();
}

/**
 * Crea la escena de la entrada: el camino hasta el templo, la puerta que se abre y el interior.
 * Espera a que carguen el HDRI y las estatuas (con tope de 12 s) antes de empezar a reproducir.
 */
export const crearEscena: CrearEscena = async (opciones): Promise<EscenaEntrada> => {
  const { lienzo, rutaAssets, alFotograma, alTerminar, alCambiarSonido } = opciones;

  /* el friso del templo se pinta con Cinzel: se espera a la fuente (máx. 1,5 s) para no pintarlo con la de respaldo */
  try {
    await conTope(document.fonts.load('600 80px Cinzel'), 1500);
  } catch {
    /* sin Cinzel se usa la serif de respaldo */
  }

  const ctx = crearContexto(lienzo, rutaAssets);
  const { renderer, scene } = ctx;
  const audio = crearAudio(alCambiarSonido);

  let destruida = false;
  let idRaf = 0;
  let apuntar: (x: number, y: number) => void = () => undefined;
  /* como fondo del login no hay bucle: mover el ratón lo despierta un momento para que la cámara lo siga */
  let seguirPuntero: () => void = () => undefined;
  let idParalaje = 0;
  const alPuntero = (e: PointerEvent): void => {
    apuntar((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    seguirPuntero();
  };
  /* en modo fondo (ya no hay bucle) un redimensionado borra el lienzo: hay que volver a dibujar el último fotograma */
  let redibujarFondo: (() => void) | null = null;
  let idAmbiente: ReturnType<typeof setInterval> | undefined;
  const alRedimensionar = (): void => {
    medir(ctx, lienzo);
    redibujarFondo?.();
  };

  const destruir = (): void => {
    if (destruida) return;
    destruida = true;
    cancelAnimationFrame(idRaf);
    cancelAnimationFrame(idParalaje);
    clearInterval(idAmbiente);
    window.removeEventListener('resize', alRedimensionar);
    window.removeEventListener('pointermove', alPuntero);
    audio.destruir();
    liberarEscena(scene);
    renderer.dispose();
    renderer.forceContextLoss();
  };

  try {
    const matSuelo = crearMaterialSuelo(ctx);
    const cielo = crearCielo(ctx, matSuelo);
    const templo = crearTemplo(ctx);
    const estatuas = crearEstatuas(ctx, templo.mPiedra);
    crearSuelo(ctx, matSuelo);
    const antesDelExterior = scene.children.length;
    crearVegetacion(ctx);
    crearHorizonte(ctx);
    const exterior = [ctx.montes, ...scene.children.slice(antesDelExterior)];
    const vida = crearVida(ctx);
    const luces = crearLuces(ctx);
    const recorrido = crearRecorrido(ctx, { templo, cielo, luces, vida, exterior });
    apuntar = recorrido.apuntar;

    medir(ctx, lienzo);
    window.addEventListener('resize', alRedimensionar);
    window.addEventListener('pointermove', alPuntero, { passive: true });

    await conTope(Promise.all([cielo.hdri, estatuas]), 12000);
    renderer.compile(scene, ctx.camera);
    audio.iniciar();

    /* ---------- línea de tiempo ---------- */
    let t = 0;
    let fadeV = 0;
    let velocidad = opciones.velocidad;
    let saltoPend = false;
    let congelado = false;
    let avisado = false;
    let ultimo = performance.now();
    /* resolución adaptativa: si el promedio de 60 fotogramas (30 en calidad baja) supera 28 ms (menos de ~36 fps) se baja la resolución interna de 0,25 en 0,25 hasta un mínimo de 1 (0,75) */
    let prAct = renderer.getPixelRatio();
    let acF = 0;
    let nF = 0;
    const prMin = ctx.calidadBaja ? 0.75 : 1;
    const muestra = ctx.calidadBaja ? 30 : 60;

    /** Avisa al componente del instante actual y, una sola vez por reproducción, del final. */
    const estado = (): void => {
      alFotograma(Math.min(t, DURACION_ENTRADA), fadeV);
      if (!avisado && t >= DURACION_ENTRADA) {
        avisado = true;
        alTerminar();
      }
    };

    /**
     * La entrada terminó: la escena se queda como fondo del login. Se dibuja el último fotograma, se detiene el bucle (sin gasto de
     * GPU mientras se escribe, salvo al mover el ratón) y sigue el ambiente sonoro. Así no hay imagen estática que sustituya a la escena y no cambia nada.
     */
    const entrarEnFondo = (): void => {
      cancelAnimationFrame(idRaf);
      const dibujarFinal = (): void => recorrido.fotograma(DURACION_ENTRADA, 0.016);
      redibujarFondo = dibujarFinal;
      dibujarFinal();
      idAmbiente = setInterval(() => audio.actualizar(DURACION_ENTRADA), 250);

      let hasta = 0;
      let anterior = 0;
      const paso = (ahora: number): void => {
        const dt = Math.min(0.1, Math.max(0, (ahora - anterior) / 1000));
        anterior = ahora;
        ctx.tiempo.value += dt;
        recorrido.fotograma(DURACION_ENTRADA, dt);
        idParalaje = ahora < hasta ? requestAnimationFrame(paso) : 0;
      };
      seguirPuntero = () => {
        hasta = performance.now() + 1500;
        if (!idParalaje) {
          anterior = performance.now();
          idParalaje = requestAnimationFrame(paso);
        }
      };
    };

    const bucle = (ahora: number): void => {
      idRaf = requestAnimationFrame(bucle);
      const transcurrido = (ahora - ultimo) / 1000;
      const dt = Math.min(0.1, transcurrido);
      const dtReal = Math.min(0.25, transcurrido); // el fundido de salto sigue el reloj, no los fotogramas
      ultimo = ahora;
      ctx.tiempo.value += dt;
      if (!document.hidden && ++nF > 5) {
        acF += dt;
        if (nF >= muestra + 5) {
          if (acF / muestra > 0.028 && prAct > prMin) {
            prAct = Math.max(prMin, prAct - 0.25);
            renderer.setPixelRatio(prAct);
          }
          acF = 0;
          nF = 0;
        }
      }
      if (saltoPend) {
        fadeV = Math.min(1, fadeV + dtReal * 4.5);
        if (fadeV >= 1) {
          t = DURACION_ENTRADA;
          saltoPend = false;
          audio.saltar();
        }
      } else {
        fadeV = Math.max(0, fadeV - dt * 2.6);
        t += dt * velocidad;
      }
      estado();
      audio.actualizar(Math.min(t, DURACION_ENTRADA));
      recorrido.fotograma(t, dt);
      // Tras el aviso de fin y con el fundido del salto ya apagado, la escena pasa a ser fondo.
      if (avisado && !saltoPend && fadeV <= 0) entrarEnFondo();
    };

    const arrancar = (): void => {
      ultimo = performance.now();
      idRaf = requestAnimationFrame(bucle);
    };

    arrancar();

    return {
      saltar() {
        if (destruida || congelado || saltoPend || t >= DURACION_ENTRADA) return;
        saltoPend = true;
      },
      fijarSonido(activo) {
        audio.fijarSonido(activo);
      },
      reiniciar() {
        if (destruida) return;
        if (redibujarFondo) {
          redibujarFondo = null;
          seguirPuntero = () => undefined;
          cancelAnimationFrame(idParalaje);
          idParalaje = 0;
          clearInterval(idAmbiente);
          congelado = true; // fuerza arrancar() más abajo, igual que tras fijarTiempo
        }
        t = 0;
        fadeV = 0;
        saltoPend = false;
        velocidad = 1;
        avisado = false;
        audio.reiniciar();
        if (congelado) {
          congelado = false;
          arrancar();
        }
        estado();
      },
      fijarTiempo(x) {
        if (destruida) return;
        congelado = true;
        cancelAnimationFrame(idRaf);
        t = Math.max(0, x);
        fadeV = 0;
        saltoPend = false;
        luces.forzarSombras();
        ctx.tiempo.value += 0.016;
        estado();
        recorrido.fotograma(t, 0.016);
      },
      destruir,
    };
  } catch (e) {
    /* si algo falla a medias (p. ej. sin WebGL) se libera lo ya creado antes de avisar al llamador */
    destruir();
    throw e;
  }
};
