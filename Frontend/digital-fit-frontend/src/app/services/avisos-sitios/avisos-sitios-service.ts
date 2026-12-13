import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AvisoSitioPublico, CrearAvisoSitio } from '../../models/aviso-sitio';
import { getContenido } from '../../models/pagina-response';

@Injectable({
  providedIn: 'root',
})
export class AvisosSitiosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/avisos-sitios';

  /** shortcut: hasta 100 avisos de la zona; paginar si hiciera falta. */
  cercanos(
    lat: number,
    lon: number,
    radioKm: number,
    actividad?: string,
  ): Observable<AvisoSitioPublico[]> {
    return getContenido<AvisoSitioPublico>(this.http, this.apiUrl, {
      lat,
      lon,
      radioKm,
      actividad,
    });
  }

  reportar(id: number, motivo: string): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/${id}/reportar`, { motivo }, { withCredentials: true });
  }

  crear(aviso: CrearAvisoSitio): Observable<unknown> {
    return this.http.post(this.apiUrl, aviso, { withCredentials: true });
  }
}
