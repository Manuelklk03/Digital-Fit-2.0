import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AvisosSitiosService } from './avisos-sitios-service';

describe('AvisosSitiosService', () => {
  let service: AvisosSitiosService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AvisosSitiosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('pide los avisos de la zona y devuelve solo el contenido', () => {
    let nombres: string[] = [];
    service.cercanos(39.47, -0.37, 5, 'PADEL').subscribe((a) => (nombres = a.map((x) => x.nombre)));

    const req = http.expectOne((r) => r.url === '/api/avisos-sitios');
    expect(req.request.params.get('lat')).toBe('39.47');
    expect(req.request.params.get('radioKm')).toBe('5');
    expect(req.request.params.get('actividad')).toBe('PADEL');
    req.flush({
      content: [{ nombre: 'Pista' }],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
    });

    expect(nombres).toEqual(['Pista']);
  });

  it('omite la actividad si no se indica', () => {
    service.cercanos(1, 2, 3).subscribe();
    const req = http.expectOne((r) => r.url === '/api/avisos-sitios');
    expect(req.request.params.has('actividad')).toBe(false);
    req.flush({ content: [], page: 0, size: 100, totalElements: 0, totalPages: 0 });
  });

  it('crea un aviso con POST y credenciales', () => {
    const cuerpo = { nombre: 'Pista Sur', actividad: 'PADEL', latitud: 39.4, longitud: -0.3 };
    service.crear(cuerpo).subscribe();
    const req = http.expectOne('/api/avisos-sitios');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(cuerpo);
    expect(req.request.withCredentials).toBe(true);
    req.flush({});
  });

  it('reporta un aviso con su motivo', () => {
    service.reportar(8, 'Es publicidad').subscribe();
    const req = http.expectOne('/api/avisos-sitios/8/reportar');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ motivo: 'Es publicidad' });
    expect(req.request.withCredentials).toBe(true);
    req.flush({});
  });
});
