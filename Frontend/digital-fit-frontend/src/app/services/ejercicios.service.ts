import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, shareReplay, throwError } from 'rxjs';
import { Ejercicio, EjercicioResumen } from '../models/ejercicio';

/** Versión fija de open-exercises-3d (CC BY-SA 4.0), la misma que usa scripts/indice-ejercicios.mjs. */
const BASE = 'https://cdn.jsdelivr.net/gh/yupipi93/open-exercises-3d@1.1.0/';
const ID_VALIDO = /^[a-z0-9_-]+$/i;

@Injectable({ providedIn: 'root' })
export class EjerciciosService {
  private readonly http = inject(HttpClient);
  /** Búsqueda de la biblioteca: se conserva al ir a una ficha y volver. */
  readonly filtro = signal({ texto: '', musculo: '', material: '' });
  /** Cuántas tarjetas se ven: también se conserva. */
  readonly limite = signal(24);
  private indice$: Observable<EjercicioResumen[]> | null = null;

  /** El índice se descarga una vez; si falla, el siguiente intento lo vuelve a pedir. */
  indice(): Observable<EjercicioResumen[]> {
    this.indice$ ??= this.http
      .get<{ ejercicios: EjercicioResumen[] }>('/assets/ejercicios/indice.json')
      .pipe(
        map((r) => r.ejercicios),
        catchError((error: unknown) => {
          this.indice$ = null;
          return throwError(() => error);
        }),
        shareReplay(1),
      );
    return this.indice$;
  }

  /** El identificador llega de la dirección de la página: se valida antes de formar la del CDN. */
  detalle(id: string): Observable<Ejercicio> {
    if (!ID_VALIDO.test(id)) {
      return throwError(() => new Error('Identificador no válido'));
    }
    return this.http.get<Ejercicio>(`${BASE}data/exercises/${id}.json`);
  }

  /** Dirección de una imagen a partir de su ruta relativa en el catálogo. */
  imagen(ruta: string): string {
    return BASE + ruta;
  }

  miniatura(id: string): string {
    return `${BASE}images/${id}/thumb.webp`;
  }
}
