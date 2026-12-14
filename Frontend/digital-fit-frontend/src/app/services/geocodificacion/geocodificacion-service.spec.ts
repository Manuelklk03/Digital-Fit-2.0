import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { GeocodificacionService } from './geocodificacion-service';

describe('GeocodificacionService', () => {
  it('busca la dirección sin espacios sobrantes', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    let total = -1;

    TestBed.inject(GeocodificacionService)
      .buscar('  Calle Colón 10  ')
      .subscribe((r) => (total = r.length));

    const req = http.expectOne((r) => r.url === '/api/explorar/geocodificar');
    expect(req.request.params.get('q')).toBe('Calle Colón 10');
    req.flush([{ nombre: 'Colón', direccionCompleta: 'x', latitud: 1, longitud: 2, tipo: 'road' }]);

    expect(total).toBe(1);
    http.verify();
  });
});
