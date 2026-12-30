import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { AuthService } from './auth-service';
import { EntrenamientosComunidadService } from './entrenamientos/entrenamiento-comunidad-service';
import { ValoracionesService } from './valoraciones/valoraciones-service';

describe('registro y moderación', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('resuelve el reto antes de registrar', async () => {
    TestBed.inject(AuthService)
      .registrar({ username: 'ana', email: 'a@e.test', password: 'secreta1', aceptaTerminos: true })
      .subscribe();
    http.expectOne('/api/auth/reto').flush({ reto: '1.ab', firma: 'f', bits: 1 });

    const envio = await vi.waitFor(() => http.expectOne('/api/auth/registro'));
    expect(envio.request.body.captcha).toMatch(/^1\.ab:f:\d+$/);
    envio.flush('ok');
  });

  it('modera publicaciones y valoraciones por la ruta de administración', () => {
    TestBed.inject(EntrenamientosComunidadService).moderar(3).subscribe();
    TestBed.inject(ValoracionesService).moderar(4).subscribe();

    for (const url of [
      '/api/admin/moderacion/comunidad/3',
      '/api/admin/moderacion/valoraciones/4',
    ]) {
      const borrado = http.expectOne(url);
      expect(borrado.request.method).toBe('DELETE');
      borrado.flush(null);
    }
  });
});
