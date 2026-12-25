import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

const URL = '/api/cuenta/foto';
const LADO = 256;

@Injectable({ providedIn: 'root' })
export class FotoPerfilService {
  private readonly http = inject(HttpClient);

  leer(): Observable<{ foto: string | null }> {
    return this.http.get<{ foto: string | null }>(URL, { withCredentials: true });
  }

  guardar(foto: string): Observable<unknown> {
    return this.http.put(URL, { foto }, { withCredentials: true });
  }

  quitar(): Observable<unknown> {
    return this.http.delete(URL, { withCredentials: true });
  }

  /** Recorta al centro y reduce en el navegador: al servidor solo llegan unos pocos kB, sin los metadatos del original. */
  async reducir(archivo: File): Promise<string> {
    const imagen = await createImageBitmap(archivo);
    const corte = Math.min(imagen.width, imagen.height);
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = LADO;
    const x = lienzo.getContext('2d')!;
    x.drawImage(
      imagen,
      (imagen.width - corte) / 2,
      (imagen.height - corte) / 2,
      corte,
      corte,
      0,
      0,
      LADO,
      LADO,
    );
    imagen.close();
    return lienzo.toDataURL('image/jpeg', 0.85);
  }
}
