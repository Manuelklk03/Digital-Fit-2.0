import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { EjerciciosComponent } from './ejercicios';

const ejercicio = (i: number, extra: object = {}) => ({
  id: `e${i}`,
  n: { es: `Sentadilla ${i}`, en: `Squat ${i}`, fr: `Squat ${i}` },
  m: ['quads'],
  e: ['barbell'],
  ...extra,
});

describe('EjerciciosComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  function crear() {
    const vista = TestBed.createComponent(EjerciciosComponent);
    vista.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    const html = vista.nativeElement as HTMLElement;
    const tarjetas = () => html.querySelectorAll('.tarjeta').length;
    const elegir = (selector: string, valor: string, evento: string) => {
      const campo = html.querySelector<HTMLInputElement>(selector)!;
      campo.value = valor;
      campo.dispatchEvent(new Event(evento));
      vista.detectChanges();
    };
    const responder = (ejercicios: unknown[]) => {
      http.expectOne('/assets/ejercicios/indice.json').flush({ ejercicios });
      vista.detectChanges();
    };
    return { vista, http, html, tarjetas, elegir, responder };
  }

  it('muestra 24 y carga más a petición', () => {
    const { vista, html, tarjetas, responder } = crear();
    responder(Array.from({ length: 30 }, (_, i) => ejercicio(i)));
    expect(tarjetas()).toBe(24);
    html.querySelector<HTMLButtonElement>('button.boton')!.click();
    vista.detectChanges();
    expect(tarjetas()).toBe(30);
  });

  it('filtra por nombre sin mirar acentos, por músculo y por material, y permite quitarlos', () => {
    const { vista, html, tarjetas, elegir, responder } = crear();
    responder([
      ejercicio(1),
      ejercicio(2, { n: { es: 'Flexión', en: 'Push up', fr: 'Pompe' }, m: ['chest'] }),
    ]);
    elegir('input', 'flexion', 'input');
    expect(tarjetas()).toBe(1);
    elegir('select', 'quads', 'change');
    expect(tarjetas()).toBe(0);
    html.querySelector<HTMLButtonElement>('button.boton')!.click();
    vista.detectChanges();
    expect(tarjetas()).toBe(2);
    elegir('label:nth-child(3) select', 'dumbbell', 'change');
    expect(tarjetas()).toBe(0);
  });

  it('si falla la descarga, avisa y deja reintentar', () => {
    const { vista, http, html, tarjetas, responder } = crear();
    http.expectOne('/assets/ejercicios/indice.json').error(new ProgressEvent('error'));
    vista.detectChanges();
    html.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    responder([ejercicio(1)]);
    expect(tarjetas()).toBe(1);
  });
});
