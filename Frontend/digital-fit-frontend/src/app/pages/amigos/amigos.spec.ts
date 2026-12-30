import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AmigosComponent } from './amigos';

const URL = '/api/amigos';
const VACIO = { amigos: [], recibidas: [], enviadas: [] };

describe('AmigosComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it('pide amistad, acepta una solicitud y quita a un amigo', () => {
    const vista = TestBed.createComponent(AmigosComponent);
    const http = TestBed.inject(HttpTestingController);
    const el = vista.nativeElement as HTMLElement;
    const responder = (datos: object) => {
      http.expectOne({ method: 'GET', url: URL }).flush({ ...VACIO, ...datos });
      vista.detectChanges();
    };
    const boton = (texto: string) =>
      [...el.querySelectorAll<HTMLButtonElement>('main button')].find(
        (b) => b.textContent!.trim() === texto,
      )!;
    responder({ recibidas: [{ id: 2, nombre: 'luis' }] });

    boton('Aceptar').click();
    http.expectOne({ method: 'PUT', url: `${URL}/2` }).flush(null);
    responder({ amigos: [{ id: 2, nombre: 'luis' }] });
    expect(el.querySelector('a[href="/chat/2"]')).not.toBeNull();

    const campo = el.querySelector('input')!;
    campo.value = 'nadie';
    campo.dispatchEvent(new Event('input'));
    vista.detectChanges();
    boton('Añadir amigo').click();
    const pedida = http.expectOne({ method: 'POST', url: URL });
    expect(pedida.request.body).toEqual({ username: 'nadie' });
    pedida.flush({ detail: 'No hay ningún usuario.' }, { status: 404, statusText: 'x' });
    vista.detectChanges();
    expect(el.querySelector('output')!.textContent).toContain('No hay ningún usuario.');

    vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    boton('Quitar').click();
    http.expectOne({ method: 'DELETE', url: `${URL}/2` }).flush(null);
    responder({});
    expect(el.textContent).toContain('Todavía no tienes amigos.');
  });
});
