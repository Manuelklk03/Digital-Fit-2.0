import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { SinLeerService } from './sin-leer.service';

describe('SinLeerService', () => {
  it('suma por amigo y conserva el último dato si falla', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const servicio = TestBed.inject(SinLeerService);
    const http = TestBed.inject(HttpTestingController);

    servicio.refrescar();
    http.expectOne('/api/chat/privados/sin-leer').flush([
      { amigoId: 2, total: 3 },
      { amigoId: 5, total: 1 },
    ]);
    servicio.refrescar();
    http.expectOne('/api/chat/privados/sin-leer').flush(null, { status: 500, statusText: 'x' });

    expect(servicio.total()).toBe(4);
    expect(servicio.porAmigo().get(2)).toBe(3);
  });
});
