import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { getContenido, getPagina, PaginaResponse } from '../../models/pagina-response';
import { ActualizarMiSitio, CrearMiSitio, EstadoMiSitio, MiSitio } from '../../models/mis-sitio';

@Injectable({
  providedIn: 'root',
})
export class MisSitiosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/mis-sitios';

  listar(estado?: EstadoMiSitio, page = 0): Observable<PaginaResponse<MiSitio>> {
    return getPagina<MiSitio>(this.http, this.apiUrl, { estado }, page);
  }

  /** shortcut: devuelve como mucho 100 sitios; paginar con `listar` si un usuario guarda más. */
  todos(): Observable<MiSitio[]> {
    return getContenido<MiSitio>(this.http, this.apiUrl);
  }

  obtener(id: number): Observable<MiSitio> {
    return this.http.get<MiSitio>(`${this.apiUrl}/${id}`, { withCredentials: true });
  }

  guardar(sitio: CrearMiSitio): Observable<MiSitio> {
    return this.http.post<MiSitio>(this.apiUrl, sitio, { withCredentials: true });
  }

  actualizar(id: number, cambios: ActualizarMiSitio): Observable<MiSitio> {
    return this.http.put<MiSitio>(`${this.apiUrl}/${id}`, cambios, { withCredentials: true });
  }

  refrescar(id: number): Observable<MiSitio> {
    return this.http.post<MiSitio>(`${this.apiUrl}/${id}/refrescar`, {}, { withCredentials: true });
  }

  borrar(id: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/${id}`, { withCredentials: true });
  }
}
