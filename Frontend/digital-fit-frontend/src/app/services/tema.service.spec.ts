import { TestBed } from '@angular/core/testing';
import { TemaService } from './tema.service';

describe('TemaService', () => {
  const raiz = () => document.documentElement;

  beforeEach(() => {
    localStorage.removeItem('digitalfit_tema');
    raiz().removeAttribute('data-tema');
  });

  afterEach(() => {
    localStorage.removeItem('digitalfit_tema');
    raiz().removeAttribute('data-tema');
  });

  it('sin preferencia guardada sigue al dispositivo y no toca <html>', () => {
    const servicio = TestBed.inject(TemaService);

    expect(servicio.preferencia()).toBe('sistema');
    expect(raiz().hasAttribute('data-tema')).toBe(false);
  });

  it('aplica y guarda el tema claro u oscuro', () => {
    const servicio = TestBed.inject(TemaService);

    servicio.elegir('claro');
    expect(raiz().getAttribute('data-tema')).toBe('claro');
    expect(localStorage.getItem('digitalfit_tema')).toBe('claro');

    servicio.elegir('oscuro');
    expect(raiz().getAttribute('data-tema')).toBe('oscuro');
    expect(servicio.preferencia()).toBe('oscuro');
  });

  it('volver a «sistema» quita el atributo y borra lo guardado', () => {
    const servicio = TestBed.inject(TemaService);
    servicio.elegir('claro');

    servicio.elegir('sistema');

    expect(raiz().hasAttribute('data-tema')).toBe(false);
    expect(localStorage.getItem('digitalfit_tema')).toBeNull();
  });

  it('recupera la preferencia guardada al crearse', () => {
    localStorage.setItem('digitalfit_tema', 'oscuro');

    const servicio = TestBed.inject(TemaService);

    expect(servicio.preferencia()).toBe('oscuro');
    expect(raiz().getAttribute('data-tema')).toBe('oscuro');
  });

  it('ignora un valor guardado que no sea válido', () => {
    localStorage.setItem('digitalfit_tema', 'morado');

    const servicio = TestBed.inject(TemaService);

    expect(servicio.preferencia()).toBe('sistema');
    expect(raiz().hasAttribute('data-tema')).toBe(false);
  });
});
