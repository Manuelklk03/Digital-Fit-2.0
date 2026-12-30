import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { FichaEjercicioComponent } from './ficha';

const CDN = 'https://cdn.jsdelivr.net/gh/yupipi93/open-exercises-3d@1.1.0/';
const ejercicio = {
  id: 'uno',
  name: { es: 'Sentadilla', en: 'Squat' },
  steps: { es: ['Baja', 'Sube'] },
  muscles: { primary: ['quads'], secondary: ['glutes'] },
  equipment: ['barbell'],
  similar: ['dos', 'no-esta'],
  images: {
    width: 400,
    height: 500,
    start: 'a/start.webp',
    end: 'a/end.webp',
    animation: 'a/anim.webp',
  },
};

describe('FichaEjercicioComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'ejercicios/:id', component: FichaEjercicioComponent }]),
      ],
    });
  });

  async function abrir(id: string) {
    const harness = await RouterTestingHarness.create(`/ejercicios/${id}`);
    const http = TestBed.inject(HttpTestingController);
    const html = harness.routeNativeElement as HTMLElement;
    const pintar = async () => {
      await harness.fixture.whenStable();
      harness.detectChanges();
    };
    await pintar();
    return { http, html, pintar };
  }

  it('muestra pasos, músculos y parecidos, y deja parar la animación', async () => {
    const { http, html, pintar } = await abrir('uno');
    http.expectOne(`${CDN}data/exercises/uno.json`).flush(ejercicio);
    http.expectOne('/assets/ejercicios/indice.json').flush({
      ejercicios: [{ id: 'dos', n: { es: 'Zancada', en: 'Lunge', fr: 'Fente' }, m: [], e: [] }],
    });
    await pintar();

    expect(html.querySelector('h1')!.textContent).toContain('Sentadilla');
    expect(html.querySelectorAll('ol li').length).toBe(2);
    expect(html.textContent).toContain('Cuádriceps');
    expect(html.querySelectorAll('.tarjeta').length).toBe(1);
    expect(html.querySelectorAll('.posturas img').length).toBe(2);
    const imagen = () => html.querySelector<HTMLImageElement>('.figura img')!.src;
    expect(imagen()).toBe(`${CDN}a/anim.webp`);
    html.querySelector<HTMLButtonElement>('.figura button')!.click();
    await pintar();
    expect(imagen()).toBe(`${CDN}a/start.webp`);
  });

  it('si falla la conexión deja reintentar', async () => {
    const { http, html, pintar } = await abrir('uno');
    http.expectOne('/assets/ejercicios/indice.json').flush({ ejercicios: [] });
    http.expectOne(`${CDN}data/exercises/uno.json`).error(new ProgressEvent('error'));
    await pintar();
    html.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    await pintar();
    http.expectOne(`${CDN}data/exercises/uno.json`).flush(ejercicio);
    await pintar();
    expect(html.querySelector('h1')!.textContent).toContain('Sentadilla');
  });

  it('avisa si el ejercicio no existe, sin ofrecer reintentar', async () => {
    const { http, html, pintar } = await abrir('nada');
    http.expectOne('/assets/ejercicios/indice.json').flush({ ejercicios: [] });
    http
      .expectOne(`${CDN}data/exercises/nada.json`)
      .flush('', { status: 404, statusText: 'Not Found' });
    await pintar();
    expect(html.querySelector('[role="alert"]')!.textContent).toContain('no existe');
    expect(html.querySelector('[role="alert"] button')).toBeNull();
  });
});
