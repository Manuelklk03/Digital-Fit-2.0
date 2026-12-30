import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';

/** Mensajes privados sin leer, por amigo. */
@Injectable({ providedIn: 'root' })
export class SinLeerService {
  private readonly http = inject(HttpClient);
  private readonly lista = signal<{ amigoId: number; total: number }[]>([]);

  readonly porAmigo = computed(() => new Map(this.lista().map((s) => [s.amigoId, s.total])));
  readonly total = computed(() => this.lista().reduce((suma, s) => suma + s.total, 0));

  refrescar(): void {
    this.http
      .get<{ amigoId: number; total: number }[]>('/api/chat/privados/sin-leer')
      // Si falla se queda el último dato: es solo un aviso.
      .subscribe({ next: (l) => this.lista.set(l ?? []), error: () => undefined });
  }
}
