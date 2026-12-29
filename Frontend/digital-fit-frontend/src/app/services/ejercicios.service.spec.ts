import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { EjerciciosService } from './ejercicios.service';

describe('EjerciciosService', () => {
  let servicio: EjerciciosService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(EjerciciosService);
    http = TestBed.inject(HttpTestingController);
  });

  it('descarga el índice una sola vez', () => {
    const nombres: number[] = [];
    servicio.indice().subscribe((e) => nombres.push(e.length));
    http.expectOne('/assets/ejercicios/indice.json').flush({ ejercicios: [{ id: 'a' }] });
    servicio.indice().subscribe((e) => nombres.push(e.length));
    http.expectNone('/assets/ejercicios/indice.json');
    expect(nombres).toEqual([1, 1]);
  });

  it('si el índice falla, se puede reintentar', () => {
    let fallos = 0;
    servicio.indice().subscribe({ error: () => fallos++ });
    http.expectOne('/assets/ejercicios/indice.json').error(new ProgressEvent('error'));
    servicio.indice().subscribe();
    http.expectOne('/assets/ejercicios/indice.json').flush({ ejercicios: [] });
    expect(fallos).toBe(1);
  });

  it('pide la ficha a la versión fijada del catálogo', () => {
    servicio.detalle('everkinetic-33').subscribe();
    http.expectOne(
      'https://cdn.jsdelivr.net/gh/yupipi93/open-exercises-3d@1.1.0/data/exercises/everkinetic-33.json',
    );
    expect(servicio.miniatura('a')).toContain('@1.1.0/images/a/thumb.webp');
    expect(servicio.imagen('images/a/start.webp')).toContain('@1.1.0/images/a/start.webp');
  });

  it('no forma direcciones con identificadores raros', () => {
    let error = false;
    servicio.detalle('../../x').subscribe({ error: () => (error = true) });
    expect(error).toBe(true);
    http.verify();
  });
});
