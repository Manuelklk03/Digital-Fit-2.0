import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { EjercicioPropio } from '../models/ejercicio-propio';

const URL = '/api/mis-ejercicios';

@Injectable({ providedIn: 'root' })
export class EjerciciosPropiosService {
  private readonly http = inject(HttpClient);

  listar(): Observable<EjercicioPropio[]> {
    return this.http.get<EjercicioPropio[]>(URL);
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
