import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BASES } from './maniqui/pose';
import { CREAR_ESCENA } from './maniqui/maniqui';
import { EjercicioPropioComponent } from './propio';

describe('EjercicioPropioComponent', () => {
  const escena = { mostrar: vi.fn(), miniatura: vi.fn(() => 'data:x'), destruir: vi.fn() };

  async function montar(id: string | null) {
    TestBed.configureTestingModule({
      imports: [EjercicioPropioComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: CREAR_ESCENA, useValue: () => escena },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } },
        },
      ],
    });
    const fixture = TestBed.createComponent(EjercicioPropioComponent);
    await fixture.whenStable();
    const http = TestBed.inject(HttpTestingController);
    const el: HTMLElement = fixture.nativeElement;
    const boton = (texto: string) =>
      [...el.querySelectorAll('button')].find((b) => b.textContent!.trim().endsWith(texto))!;
    const escribir = async (texto: string) => {
      const nombre = el.querySelector('input')!;
      nombre.value = texto;
      nombre.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    return { fixture, http, el, boton, escribir };
  }

  it('crea el ejercicio con las dos posturas y la miniatura', async () => {
    const navegar = vi.spyOn(Router.prototype, 'navigate').mockResolvedValue(true);
    const { fixture, http, boton, escribir } = await montar(null);
    expect(boton('Guardar').disabled).toBe(true);

    await escribir('Remo raro');
    boton('Final').click();
    boton('Girar a la izquierda').click();
    await fixture.whenStable();
    boton('Guardar').click();

    const peticion = http.expectOne({ method: 'POST', url: '/api/mis-ejercicios' });
    expect(peticion.request.body.nombre).toBe('Remo raro');
    expect(peticion.request.body.posturas.inicial).toEqual(BASES.depie);
    expect(peticion.request.body.posturas.fin).not.toEqual(BASES.depie);
    expect(peticion.request.body.miniatura).toBe('data:x');
    peticion.flush({ ...peticion.request.body, id: 4 });
    expect(navegar).toHaveBeenCalledWith(['/ejercicios/propios', 4], { replaceUrl: true });
    navegar.mockRestore();
  });

  it('carga uno guardado y lo borra tras confirmar', async () => {
    const navegar = vi.spyOn(Router.prototype, 'navigate').mockResolvedValue(true);
    const confirmar = vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    const { fixture, http, el, boton } = await montar('4');
    http.expectOne('/api/mis-ejercicios/4').flush({
      id: 4,
      nombre: 'Remo raro',
      musculo: 'lats',
      material: null,
      pasos: null,
      posturas: { inicial: BASES.sentado, fin: BASES.depie },
      miniatura: null,
    });
    await fixture.whenStable();
    expect(el.querySelector('h1')!.textContent).toContain('Remo raro');

    boton('Borrar').click();
    http.expectOne({ method: 'DELETE', url: '/api/mis-ejercicios/4' }).flush(null);
    expect(navegar).toHaveBeenCalledWith(['/ejercicios']);
    navegar.mockRestore();
    confirmar.mockRestore();
  });

  it('avisa si no se puede guardar', async () => {
    const { fixture, http, el, boton, escribir } = await montar(null);
    await escribir('Remo');
    boton('Guardar').click();
    http.expectOne('/api/mis-ejercicios').flush(null, { status: 500, statusText: 'x' });
    await fixture.whenStable();

    expect(el.querySelector('output')!.textContent).toContain('No se ha podido guardar');
  });
});
