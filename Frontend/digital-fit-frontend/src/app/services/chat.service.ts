import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { MensajeChat } from '../models/chat';

const URL = '/api/chat/mensajes';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly http = inject(HttpClient);

  /** Sin amigo, el chat general. */
  listar(amigo?: number): Observable<MensajeChat[]> {
    return this.http.get<MensajeChat[]>(this.destino(amigo));
  }

  enviar(texto: string, amigo?: number): Observable<MensajeChat> {
    return this.http.post<MensajeChat>(this.destino(amigo), { texto });
  }

  denunciados(): Observable<MensajeChat[]> {
    return this.http.get<MensajeChat[]>('/api/admin/chat/denunciados');
  }

  private destino(amigo?: number): string {
    return amigo ? `/api/chat/privados/${amigo}` : URL;
  }

  borrar(id: number): Observable<void> {
    return this.http.delete<void>(`${URL}/${id}`);
  }

  denunciar(id: number): Observable<void> {
    return this.http.post<void>(`${URL}/${id}/denuncia`, {});
  }
}
