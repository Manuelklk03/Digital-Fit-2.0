import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface UsuarioModerable {
  id: number;
  username: string;
  nombreVisible: string | null;
  rol: 'USER' | 'ADMIN';
  bloqueado: boolean;
  foto: boolean;
}

const URL = '/api/admin/usuarios';

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);

  buscar(q: string): Observable<UsuarioModerable[]> {
    return this.http.get<UsuarioModerable[]>(URL, { params: q ? { q } : {} });
  }

  bloquear(id: number, bloqueado: boolean): Observable<void> {
    return this.http.put<void>(`${URL}/${id}/bloqueo`, { bloqueado });
  }

  quitarFoto(id: number): Observable<void> {
    return this.http.delete<void>(`${URL}/${id}/foto`);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${URL}/${id}`);
  }
}
