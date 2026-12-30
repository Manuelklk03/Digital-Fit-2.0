import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';

export interface AvisosChat {
  general: boolean;
  sinLeerGeneral: number;
  silenciados: number[];
  privados: { amigoId: number; total: number }[];
}

const URL = '/api/chat/avisos';

/** Mensajes sin leer y qué chats avisan. */
@Injectable({ providedIn: 'root' })
export class SinLeerService {
  private readonly http = inject(HttpClient);
  private readonly datos = signal<AvisosChat>({
    general: false,
    sinLeerGeneral: 0,
    silenciados: [],
    privados: [],
  });

  readonly porAmigo = computed(
    () => new Map(this.datos().privados.map((s) => [s.amigoId, s.total])),
  );
  readonly totalPrivados = computed(() =>
    this.datos().privados.reduce((suma, s) => suma + s.total, 0),
  );
  readonly sinLeerGeneral = computed(() => this.datos().sinLeerGeneral);
  readonly total = computed(() => this.totalPrivados() + this.sinLeerGeneral());
  readonly avisaGeneral = computed(() => this.datos().general);
  readonly silenciados = computed(() => this.datos().silenciados);

  refrescar(): void {
    this.http
      .get<AvisosChat>(URL)
      // Si falla se queda el último dato: es solo un aviso.
      .subscribe({ next: (d) => d && this.datos.set(d), error: () => undefined });
  }

  activarGeneral(activado: boolean): void {
    this.cambiar(`${URL}/general`, activado);
  }

  silenciar(amigoId: number, silenciado: boolean): void {
    this.cambiar(`${URL}/silenciados/${amigoId}`, silenciado);
  }

  private cambiar(url: string, poner: boolean): void {
    const peticion: Observable<unknown> = poner ? this.http.put(url, {}) : this.http.delete(url);
    peticion.subscribe({ next: () => this.refrescar(), error: () => undefined });
  }
}
