import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MensajeChat } from '../../models/chat';
import { ChatComponent } from './chat';

const URL = '/api/chat/mensajes';
const mensaje = (id: number, mio: boolean): MensajeChat => ({
  id,
  autorId: mio ? 1 : 2,
  autor: mio ? 'yo' : 'luis',
  texto: `hola ${id}`,
  fecha: '2026-12-30T10:00:00Z',
  mio,
  denunciado: false,
  denuncias: null,
});

describe('ChatComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function montar() {
    const vista = TestBed.createComponent(ChatComponent);
    vista.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/amigos').flush({ amigos: [], recibidas: [], enviadas: [] });
    const el = vista.nativeElement as HTMLElement;
    const boton = (texto: string) =>
      [...el.querySelectorAll<HTMLButtonElement>('main button')].find(
        (b) => b.textContent!.trim() === texto,
      )!;
    return { vista, http, el, boton };
  }

  it('lista, vuelve a consultar, denuncia lo ajeno y borra lo propio', () => {
    const { vista, http, el, boton } = montar();
    http.expectOne(URL).flush([mensaje(1, false), mensaje(2, true)]);
    vista.detectChanges();
    expect(el.querySelectorAll('.mensajes li').length).toBe(2);

    boton('Denunciar').click();
    http.expectOne(`${URL}/1/denuncia`).flush(null);
    vista.detectChanges();
    expect(boton('Denunciado').disabled).toBe(true);

    vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    boton('Borrar').click();
    http.expectOne({ method: 'DELETE', url: `${URL}/2` }).flush(null);
    vista.detectChanges();
    expect(el.querySelectorAll('.mensajes li').length).toBe(1);

    vi.advanceTimersByTime(5000);
    http.expectOne(URL).flush([mensaje(1, false), mensaje(3, false)]);
    vista.detectChanges();
    expect(el.textContent).toContain('hola 3');
  });

  it('envía el mensaje y enseña el motivo si va demasiado rápido', () => {
    const { vista, http, el, boton } = montar();
    http.expectOne(URL).flush([]);
    vista.detectChanges();
    const campo = el.querySelector<HTMLInputElement>('.redactar input')!;
    const escribir = (texto: string) => {
      campo.value = texto;
      campo.dispatchEvent(new Event('input'));
      vista.detectChanges();
    };

    escribir('buenas');
    boton('Enviar').click();
    http.expectOne({ method: 'POST', url: URL }).flush({ ...mensaje(5, true), texto: 'buenas' });
    vista.detectChanges();
    expect(campo.value).toBe('');
    expect(el.querySelector('.mensajes')!.textContent).toContain('buenas');

    escribir('otro');
    boton('Enviar').click();
    http
      .expectOne({ method: 'POST', url: URL })
      .flush({ detail: 'Vas muy rápido.' }, { status: 429, statusText: 'x' });
    vista.detectChanges();
    expect(el.querySelector('output')!.textContent).toContain('Vas muy rápido.');
  });

  it('avisa si no carga y permite reintentar', () => {
    const { vista, http, el, boton } = montar();
    http.expectOne(URL).flush(null, { status: 500, statusText: 'x' });
    vista.detectChanges();
    expect(el.textContent).toContain('No se ha podido cargar el chat.');

    boton('Reintentar').click();
    http.expectOne(URL).flush([]);
    vista.detectChanges();
    expect(el.textContent).toContain('Todavía no hay mensajes.');
  });

  it('desde un mensaje ajeno se puede añadir como amigo', () => {
    const { vista, http, el, boton } = montar();
    http.expectOne(URL).flush([mensaje(1, false)]);
    vista.detectChanges();

    boton('Añadir amigo').click();
    const pedida = http.expectOne('/api/amigos');
    expect(pedida.request.body).toEqual({ usuarioId: 2 });
    pedida.flush(null);
    vista.detectChanges();
    expect(el.textContent).not.toContain('Añadir amigo');
  });
});
