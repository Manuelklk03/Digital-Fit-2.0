import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { UsuariosComponent } from './usuarios';

const URL = '/api/admin/usuarios';
const LUIS = {
  id: 2,
  username: 'luis',
  nombreVisible: null,
  rol: 'USER',
  bloqueado: false,
  foto: true,
};

describe('UsuariosComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it('bloquea y elimina a un usuario, pero no ofrece tocar a un administrador', () => {
    const vista = TestBed.createComponent(UsuariosComponent);
    vista.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http
      .expectOne('/api/admin/chat/denunciados')
      .flush([{ id: 9, texto: 'insulto', autor: 'luis2', denuncias: 1 }]);
    vista.detectChanges();
    const denunciado = [...(vista.nativeElement as HTMLElement).querySelectorAll('button')].find(
      (b) => b.textContent!.trim() === 'Borrar',
    )!;
    denunciado.click();
    http.expectOne({ method: 'DELETE', url: '/api/chat/mensajes/9' }).flush(null);
    http.expectOne(URL).flush([{ ...LUIS, id: 1, username: 'jefa', rol: 'ADMIN' }, LUIS]);
    vista.detectChanges();
    const el = vista.nativeElement as HTMLElement;
    const botones = (texto: string) =>
      [...el.querySelectorAll<HTMLButtonElement>('main button')].filter(
        (b) => b.textContent!.trim() === texto,
      );
    expect(botones('Eliminar').length).toBe(1);

    vi.spyOn(globalThis, 'confirm').mockReturnValueOnce(false).mockReturnValue(true);
    botones('Quitar foto').at(-1)!.click();
    http.expectNone(`${URL}/2/foto`);
    botones('Quitar foto').at(-1)!.click();
    http.expectOne(`${URL}/2/foto`).flush(null, { status: 500, statusText: 'x' });
    botones('Quitar foto').at(-1)!.click();
    http.expectOne({ method: 'DELETE', url: `${URL}/2/foto` }).flush(null);
    vista.detectChanges();
    expect(botones('Quitar foto').length).toBe(0);

    botones('Bloquear')[0].click();
    const bloqueo = http.expectOne(`${URL}/2/bloqueo`);
    expect(bloqueo.request.body).toEqual({ bloqueado: true });
    bloqueo.flush(null);
    vista.detectChanges();
    expect(botones('Desbloquear').length).toBe(1);

    botones('Eliminar')[0].click();
    http.expectOne({ method: 'DELETE', url: `${URL}/2` }).flush(null);
    vista.detectChanges();
    expect(el.textContent).not.toContain('luis');
  });
});
