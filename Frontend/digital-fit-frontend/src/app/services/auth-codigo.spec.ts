import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { AuthService } from './auth-service';

describe('AuthService: códigos por correo', () => {
  // Con cero bits el reto se resuelve al primer intento.
  const reto = { reto: 'r', firma: 'f', bits: 0 };

  function crear() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    return { servicio: TestBed.inject(AuthService), http: TestBed.inject(HttpTestingController) };
  }

  it('pide el código con la prueba anti-robots y devuelve su identificador', async () => {
    const { servicio, http } = crear();
    let solicitud = '';
    servicio
      .pedirCodigo('ana@ejemplo.invalid', 'REGISTRO', 't')
      .subscribe((r) => (solicitud = r.solicitud));
    http.expectOne('/api/auth/reto').flush(reto);

    const peticion = await vi.waitFor(() => http.expectOne('/api/auth/codigo'));
    expect(peticion.request.body).toMatchObject({ motivo: 'REGISTRO', turnstile: 't' });
    peticion.flush({ solicitud: 'id' });
    expect(solicitud).toBe('id');
  });

  it('restablece enviando el identificador recibido', async () => {
    const { servicio, http } = crear();
    servicio.restablecer('ana@ejemplo.invalid', '123456', 'nueva-clave', 'id').subscribe();
    http.expectOne('/api/auth/reto').flush(reto);

    const peticion = await vi.waitFor(() => http.expectOne('/api/auth/restablecer'));
    expect(peticion.request.body).toMatchObject({ solicitud: 'id', codigo: '123456' });
    peticion.flush(null);
  });
});
