import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { AuthService } from '../../services/auth-service';
import { AceptarTerminosComponent } from './aceptar-terminos';

describe('AceptarTerminosComponent', () => {
  const sesion = { username: 'ana', email: 'a@b.c', rol: 'USER' as const };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', children: [] },
          { path: 'terminos', children: [] },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
  });

  it('solo aparece en las cuentas sin términos y desaparece al aceptarlos', async () => {
    const vista = TestBed.createComponent(AceptarTerminosComponent);
    const http = TestBed.inject(HttpTestingController);
    const auth = TestBed.inject(AuthService);
    const el = vista.nativeElement as HTMLElement;
    const entrar = (terminosAceptados: boolean) => {
      auth.me().subscribe();
      http.expectOne('/api/auth/me').flush({ ...sesion, terminosAceptados });
    };

    entrar(true);
    await vista.whenStable();
    expect(el.querySelector('dialog')).toBeNull();

    entrar(false);
    await vista.whenStable();
    expect(el.querySelector('dialog')!.hasAttribute('open')).toBe(true);

    const [aceptar, salir] = [...el.querySelectorAll<HTMLButtonElement>('button')];
    aceptar.click();
    http.expectOne('/api/auth/terminos').flush(null, { status: 500, statusText: 'x' });
    await vista.whenStable();
    expect(el.querySelector('output')!.textContent).toContain('No se ha podido guardar');

    salir.click(); // «No acepto»
    await vista.whenStable();
    expect(el.textContent).toContain('no puedes usar Digital-FIT');
    const pulsar = (texto: string) =>
      [...el.querySelectorAll('button')].find((b) => b.textContent!.trim() === texto)!.click();
    el.querySelector('input')!.value = 'mala';
    pulsar('Borrar mi cuenta');
    http.expectOne('/api/cuenta').flush(null, { status: 403, statusText: 'x' });
    pulsar('Volver');
    await vista.whenStable();
    pulsar('No acepto');
    await vista.whenStable();
    pulsar('Borrar mi cuenta');
    http.expectOne('/api/cuenta').flush(null);
    await vista.whenStable();
    expect(el.querySelector('dialog')).toBeNull();

    // La siguiente cuenta vuelve a ver la pregunta, no el rechazo anterior.
    entrar(false);
    await vista.whenStable();
    pulsar('No acepto');
    await vista.whenStable();
    pulsar('Cerrar sesión');
    http.expectOne('/api/auth/logout').flush('');
    await vista.whenStable();
    expect(el.querySelector('dialog')).toBeNull();

    entrar(false);
    await vista.whenStable();
    el.querySelector<HTMLButtonElement>('button')!.click();
    http.expectOne({ method: 'POST', url: '/api/auth/terminos' }).flush(null);
    http.expectOne('/api/auth/me').flush({ ...sesion, terminosAceptados: true });
    await vista.whenStable();
    expect(el.querySelector('dialog')).toBeNull();
  });
});
