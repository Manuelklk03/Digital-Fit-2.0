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
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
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

    el.querySelector<HTMLButtonElement>('button')!.click();
    http.expectOne({ method: 'POST', url: '/api/auth/terminos' }).flush(null);
    http.expectOne('/api/auth/me').flush({ ...sesion, terminosAceptados: true });
    await vista.whenStable();
    expect(el.querySelector('dialog')).toBeNull();
  });
});
