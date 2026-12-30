import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { SinLeerService } from './sin-leer.service';

describe('SinLeerService', () => {
  it('suma privados y general, silencia y conserva el último dato si falla', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const servicio = TestBed.inject(SinLeerService);
    const http = TestBed.inject(HttpTestingController);
    const datos = {
      general: true,
      sinLeerGeneral: 2,
      silenciados: [9],
      privados: [{ amigoId: 2, total: 3 }],
    };

    servicio.refrescar();
    http.expectOne('/api/chat/avisos').flush(datos);
    expect(servicio.total()).toBe(5);
    expect(servicio.porAmigo().get(2)).toBe(3);

    servicio.silenciar(2, true);
    http.expectOne({ method: 'PUT', url: '/api/chat/avisos/silenciados/2' }).flush(null);
    http.expectOne('/api/chat/avisos').flush(null, { status: 500, statusText: 'x' });
    servicio.activarGeneral(false);
    http.expectOne({ method: 'DELETE', url: '/api/chat/avisos/general' }).flush(null);
    http.expectOne('/api/chat/avisos').flush({ ...datos, general: false, sinLeerGeneral: 0 });

    expect(servicio.total()).toBe(3);
    expect(servicio.avisaGeneral()).toBe(false);
  });
});
