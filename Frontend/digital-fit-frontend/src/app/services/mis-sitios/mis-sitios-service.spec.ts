import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { MisSitiosService } from './mis-sitios-service';

describe('MisSitiosService', () => {
  let service: MisSitiosService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(MisSitiosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista con página y estado, y omite el estado vacío', () => {
    service.listar('FAVORITO', 2).subscribe();
    const conEstado = http.expectOne((r) => r.url === '/api/mis-sitios');
    expect(conEstado.request.params.get('estado')).toBe('FAVORITO');
    expect(conEstado.request.params.get('page')).toBe('2');
    conEstado.flush({ content: [], page: 2, size: 12, totalElements: 0, totalPages: 0 });

    service.listar().subscribe();
    const sinEstado = http.expectOne((r) => r.url === '/api/mis-sitios');
    expect(sinEstado.request.params.has('estado')).toBe(false);
    sinEstado.flush({ content: [], page: 0, size: 12, totalElements: 0, totalPages: 0 });
  });

  it('guarda un sitio de OSM con POST y credenciales', () => {
    const cuerpo = { osmTipo: 'WAY' as const, osmId: 42, estado: 'FAVORITO' as const };
    service.guardar(cuerpo).subscribe();
    const req = http.expectOne('/api/mis-sitios');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(cuerpo);
    expect(req.request.withCredentials).toBe(true);
    req.flush({});
  });

  it('actualiza con PUT, refresca con POST y borra con DELETE', () => {
    service.actualizar(7, { estado: 'HABITUAL', notaPrivada: null }).subscribe();
    const put = http.expectOne('/api/mis-sitios/7');
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ estado: 'HABITUAL', notaPrivada: null });
    put.flush({});

    service.refrescar(7).subscribe();
    const post = http.expectOne('/api/mis-sitios/7/refrescar');
    expect(post.request.method).toBe('POST');
    post.flush({});

    service.borrar(7).subscribe();
    const del = http.expectOne('/api/mis-sitios/7');
    expect(del.request.method).toBe('DELETE');
    del.flush(null);
  });

  it('pide el contenido de todos los sitios y obtiene uno por id', () => {
    let total = -1;
    service.todos().subscribe((sitios) => (total = sitios.length));
    const lista = http.expectOne((r) => r.url === '/api/mis-sitios');
    expect(lista.request.params.get('size')).toBe('100');
    lista.flush({ content: [{}, {}], page: 0, size: 100, totalElements: 2, totalPages: 1 });
    expect(total).toBe(2);

    service.obtener(9).subscribe();
    const uno = http.expectOne('/api/mis-sitios/9');
    expect(uno.request.method).toBe('GET');
    expect(uno.request.withCredentials).toBe(true);
    uno.flush({});
  });
});
