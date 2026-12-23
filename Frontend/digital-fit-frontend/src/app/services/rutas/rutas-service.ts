import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

export type ModoRuta = 'foot' | 'bike' | 'car';

export interface Ruta {
  puntos: [number, number][];
  metros: number;
  segundos: number;
}

interface RespuestaOsrm {
  routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[];
}

/**
 * Rutas del servidor OSRM de FOSSGIS (OpenStreetMap). Es gratuito y de uso razonable:
 * como mucho una petición por segundo y solo cuando la persona la pide.
 */
@Injectable({ providedIn: 'root' })
export class RutasService {
  private readonly http = inject(HttpClient);

  calcular(
    modo: ModoRuta,
    origen: { lat: number; lng: number },
    destino: { lat: number; lng: number },
  ): Observable<Ruta> {
    const puntos = `${origen.lng},${origen.lat};${destino.lng},${destino.lat}`;
    const url = `https://routing.openstreetmap.de/routed-${modo}/route/v1/driving/${puntos}`;
    return this.http
      .get<RespuestaOsrm>(url, { params: { overview: 'full', geometries: 'geojson' } })
      .pipe(
        map((respuesta) => {
          const ruta = respuesta.routes?.[0];
          if (!ruta) throw new Error('Sin ruta');
          return {
            puntos: ruta.geometry.coordinates.map(([lng, lat]) => [lat, lng] as [number, number]),
            metros: ruta.distance,
            segundos: ruta.duration,
          };
        }),
      );
  }
}
