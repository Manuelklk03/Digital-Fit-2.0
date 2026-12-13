import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ResultadoGeocodificacion } from '../../models/lugar';

@Injectable({
  providedIn: 'root',
})
export class GeocodificacionService {
  private readonly http = inject(HttpClient);

  buscar(texto: string): Observable<ResultadoGeocodificacion[]> {
    return this.http.get<ResultadoGeocodificacion[]>('/api/explorar/geocodificar', {
      params: new HttpParams().set('q', texto.trim()),
    });
  }
}
