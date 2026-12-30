import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { EjerciciosRutinaComponent } from './ejercicios-rutina';

describe('EjerciciosRutinaComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  it('lista los ejercicios con nombre, series y enlace a la ficha', () => {
    const vista = TestBed.createComponent(EjerciciosRutinaComponent);
    vista.componentRef.setInput('ejercicios', [
      { ejercicioId: 'uno', series: 3, repeticiones: '12' },
    ]);
    vista.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne('/assets/ejercicios/indice.json')
      .flush({ ejercicios: [{ id: 'uno', n: { es: 'Sentadilla' }, m: [], e: [] }] });
    vista.detectChanges();

    const enlace = (vista.nativeElement as HTMLElement).querySelector('a')!;
    expect(enlace.textContent).toContain('Sentadilla');
    expect(enlace.textContent).toContain('3 × 12');
    expect(enlace.getAttribute('href')).toBe('/ejercicios/uno');
  });

  it('enseña los propios con su nombre y enlace', () => {
    const vista = TestBed.createComponent(EjerciciosRutinaComponent);
    vista.componentRef.setInput('ejercicios', [
      { ejercicioId: 'propio-7', series: 4, repeticiones: '8' },
    ]);
    vista.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/assets/ejercicios/indice.json').flush({ ejercicios: [] });
    http
      .expectOne('/api/mis-ejercicios')
      .flush([{ id: 7, nombre: 'Remo raro', musculo: 'lats', material: null }]);
    vista.detectChanges();

    const enlace = (vista.nativeElement as HTMLElement).querySelector('a')!;
    expect(enlace.textContent).toContain('Remo raro');
    expect(enlace.getAttribute('href')).toBe('/ejercicios/propios/7');
    expect(enlace.querySelector('img')).toBeNull();
  });

  it('resume músculos y tiempo, y pide los pasos al desplegar', () => {
    const vista = TestBed.createComponent(EjerciciosRutinaComponent);
    vista.componentRef.setInput('ejercicios', [
      { ejercicioId: 'uno', series: 3, repeticiones: '10', descanso: 80 },
      { ejercicioId: 'dos', series: 2, repeticiones: '30 s', descanso: null },
    ]);
    vista.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/assets/ejercicios/indice.json').flush({
      ejercicios: [
        { id: 'uno', n: { es: 'Press' }, m: ['chest'], e: [] },
        { id: 'dos', n: { es: 'Plancha' }, m: ['abs'], e: [] },
      ],
    });
    vista.detectChanges();
    const html = vista.nativeElement as HTMLElement;

    // 3 x (40 + 80) + 2 x (30 + 60) = 540 s
    expect(html.querySelector('.resumen')!.textContent).toContain('~9 min');
    expect(html.querySelector('.musculos li')!.textContent).toContain('Pecho');

    const detalle = html.querySelector('details')!;
    detalle.open = true;
    detalle.dispatchEvent(new Event('toggle'));
    http
      .expectOne((r) => r.url.endsWith('/data/exercises/uno.json'))
      .flush({ steps: { es: ['Baja despacio'] } });
    vista.detectChanges();
    expect(detalle.textContent).toContain('Baja despacio');
  });

  it('sin ejercicios no pinta nada', () => {
    const vista = TestBed.createComponent(EjerciciosRutinaComponent);
    vista.detectChanges();
    expect((vista.nativeElement as HTMLElement).querySelector('section')).toBeNull();
  });
});
