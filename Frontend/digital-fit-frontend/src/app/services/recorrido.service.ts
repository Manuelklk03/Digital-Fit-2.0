import { isPlatformBrowser } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';

export type TipoRecorrido = 'invitado' | 'usuario';
export type ClavePaso =
  | 'bienvenida'
  | 'hoy'
  | 'sitio'
  | 'guardar'
  | 'rutinas'
  | 'perfil'
  | 'registro'
  | 'progreso'
  | 'portada'
  | 'asistente'
  | 'mapa'
  | 'cuenta';

export interface PasoRecorrido {
  clave: ClavePaso;
  ruta: string;
  consulta?: Record<string, number>;
  /** Selector CSS de lo que se ilumina; si no está en la página, el bocadillo sale sin foco. */
  objetivo: string;
}

export const PASOS: Record<TipoRecorrido, PasoRecorrido[]> = {
  usuario: [
    { clave: 'bienvenida', ruta: '/inicio', objetivo: '.anim-hero-cta' },
    { clave: 'hoy', ruta: '/dashboard', objetivo: '.hoy-acciones' },
    { clave: 'sitio', ruta: '/explorar', objetivo: '.explorar-barra-superior' },
    { clave: 'guardar', ruta: '/explorar', objetivo: '.panel-resultados' },
    { clave: 'rutinas', ruta: '/entrenar', objetivo: '.hornacinas' },
    {
      clave: 'registro',
      ruta: '/historial-entrenamientos',
      consulta: { nuevo: 1 },
      objetivo: 'form[aria-labelledby="titulo-registro"]',
    },
    { clave: 'progreso', ruta: '/progreso', objetivo: '.progreso-grafico' },
    { clave: 'perfil', ruta: '/perfil', objetivo: 'main h1' },
  ],
  invitado: [
    { clave: 'portada', ruta: '/inicio', objetivo: '.anim-hero-cta' },
    { clave: 'asistente', ruta: '/inicio', objetivo: '.hero-section + section' },
    { clave: 'mapa', ruta: '/inicio', objetivo: '.hero-section + section + section' },
    { clave: 'cuenta', ruta: '/inicio', objetivo: 'a[href="/register"]' },
  ],
};

const PREFIJO = 'digitalfit_recorrido_v1';

/**
 * Recorrido guiado. Sale solo una vez: al terminarlo o saltarlo queda anotado en este navegador,
 * por cuenta (o como «invitado» sin sesión).
 */
@Injectable({ providedIn: 'root' })
export class RecorridoService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly actual = signal<{
    tipo: TipoRecorrido;
    audiencia: string;
    indice: number;
  } | null>(null);
  private readonly hechosEnMemoria = new Set<string>();

  readonly indice = computed(() => this.actual()?.indice ?? 0);
  readonly total = computed(() => {
    const actual = this.actual();
    return actual ? PASOS[actual.tipo].length : 0;
  });
  readonly paso = computed(() => {
    const actual = this.actual();
    return actual ? PASOS[actual.tipo][actual.indice] : null;
  });
  readonly tipo = computed(() => this.actual()?.tipo ?? null);

  /** `usuario` es `null` para quien no ha iniciado sesión. */
  iniciarSiEsNuevo(usuario: string | null): void {
    if (this.actual() || !isPlatformBrowser(this.platformId) || this.hecho(usuario)) return;
    this.empezar(usuario);
  }

  empezar(usuario: string | null): void {
    this.actual.set({
      tipo: usuario === null ? 'invitado' : 'usuario',
      audiencia: this.clave(usuario),
      indice: 0,
    });
  }

  ir(indice: number): void {
    this.actual.update((a) =>
      a && indice >= 0 && indice < PASOS[a.tipo].length ? { ...a, indice } : a,
    );
  }

  siguiente(): void {
    if (this.indice() + 1 >= this.total()) this.terminar();
    else this.ir(this.indice() + 1);
  }

  /** Terminar y saltar son lo mismo: no vuelve a salir. */
  terminar(): void {
    const actual = this.actual();
    if (!actual) return;
    this.hechosEnMemoria.add(actual.audiencia);
    try {
      localStorage.setItem(actual.audiencia, 'hecho');
    } catch {
      // Sin almacenamiento, no vuelve a salir mientras dure la pestaña.
    }
    this.actual.set(null);
  }

  /** Cierra sin anotarlo (por ejemplo, al cerrar sesión a mitad). */
  abandonar(): void {
    this.actual.set(null);
  }

  private hecho(usuario: string | null): boolean {
    const clave = this.clave(usuario);
    if (this.hechosEnMemoria.has(clave)) return true;
    try {
      // La clave sin sufijo lo desactiva para todo el navegador.
      return localStorage.getItem(PREFIJO) === 'hecho' || localStorage.getItem(clave) === 'hecho';
    } catch {
      return false;
    }
  }

  private clave(usuario: string | null): string {
    return usuario === null
      ? `${PREFIJO}:invitado`
      : `${PREFIJO}:usuario:${encodeURIComponent(usuario)}`;
  }
}
