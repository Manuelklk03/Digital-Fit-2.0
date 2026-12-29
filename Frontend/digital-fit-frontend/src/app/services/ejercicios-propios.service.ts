import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { EjercicioResumen } from '../models/ejercicio';
import { EjercicioPropio, PREFIJO_PROPIO } from '../models/ejercicio-propio';

const URL = '/api/mis-ejercicios';

@Injectable({ providedIn: 'root' })
export class EjerciciosPropiosService {
  private readonly http = inject(HttpClient);

  listar(): Observable<EjercicioPropio[]> {
    return this.http.get<EjercicioPropio[]>(URL);
  }

  /** Los propios con la forma del índice de la biblioteca; si fallan, ninguno. */
  resumenes(): Observable<(EjercicioResumen & { miniatura: string | null })[]> {
    return this.listar().pipe(
      map((lista) =>
        lista.map((e) => ({
          id: PREFIJO_PROPIO + e.id,
          n: { es: e.nombre, en: e.nombre, fr: e.nombre },
          m: [e.musculo],
          e: e.material ? [e.material] : [],
          miniatura: e.miniatura,
        })),
      ),
      catchError(() => of([])),
    );
  }

  detalle(id: number): Observable<EjercicioPropio> {
    return this.http.get<EjercicioPropio>(`${URL}/${id}`);
  }

  guardar(ejercicio: EjercicioPropio): Observable<EjercicioPropio> {
    return ejercicio.id === null
      ? this.http.post<EjercicioPropio>(URL, ejercicio)
      : this.http.put<EjercicioPropio>(`${URL}/${ejercicio.id}`, ejercicio);
  }

  borrar(id: number): Observable<void> {
    return this.http.delete<void>(`${URL}/${id}`);
  }
}
