import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface Amigo {
  id: number;
  nombre: string;
}

export interface Amigos {
  amigos: Amigo[];
  recibidas: Amigo[];
  enviadas: Amigo[];
}

const URL = '/api/amigos';

@Injectable({ providedIn: 'root' })
export class AmigosService {
  private readonly http = inject(HttpClient);

  listar(): Observable<Amigos> {
    return this.http.get<Amigos>(URL);
  }

  pedir(a: { usuarioId: number } | { username: string }): Observable<void> {
    return this.http.post<void>(URL, a);
  }

  aceptar(id: number): Observable<void> {
    return this.http.put<void>(`${URL}/${id}`, {});
  }

  quitar(id: number): Observable<void> {
    return this.http.delete<void>(`${URL}/${id}`);
  }
}
