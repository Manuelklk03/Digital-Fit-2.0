import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { MensajeChat } from '../models/chat';

const URL = '/api/chat/mensajes';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly http = inject(HttpClient);

  listar(): Observable<MensajeChat[]> {
    return this.http.get<MensajeChat[]>(URL);
  }

  enviar(texto: string): Observable<MensajeChat> {
    return this.http.post<MensajeChat>(URL, { texto });
  }

  borrar(id: number): Observable<void> {
    return this.http.delete<void>(`${URL}/${id}`);
  }

  denunciar(id: number): Observable<void> {
    return this.http.post<void>(`${URL}/${id}/denuncia`, {});
  }
}
