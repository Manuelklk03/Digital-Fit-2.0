import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { RecuperarComponent } from './recuperar';
import { AuthService } from '../../services/auth-service';

describe('RecuperarComponent', () => {
  function crear() {
    TestBed.configureTestingModule({
      imports: [RecuperarComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(RecuperarComponent);
    fixture.detectChanges();
    return { pagina: fixture.componentInstance, http: TestBed.inject(HttpTestingController) };
  }

  it('no llama al servidor si faltan datos o la contraseña es corta', () => {
    const { pagina, http } = crear();

    pagina.pedirCodigo();
    pagina.restablecer();
    pagina.email = 'ana@ejemplo.invalid';
    pagina.codigo = '123456';
    pagina.password = '123';
    pagina.restablecer();

    http.expectNone('/api/auth/restablecer');
    expect(pagina.alerta()?.tipo).toBe('error');
  });

  it('envía el código y la contraseña nueva, y avisa si el código no vale', () => {
    const { pagina } = crear();
    const restablecer = vi
      .spyOn(TestBed.inject(AuthService), 'restablecer')
      .mockReturnValueOnce(throwError(() => ({ status: 403 })))
      .mockReturnValue(of(null));
    pagina.email = ' ana@ejemplo.invalid ';
    pagina.codigo = '123456';
    pagina.password = 'nueva-clave';

    pagina.restablecer();
    expect(restablecer).toHaveBeenCalledWith(
      'ana@ejemplo.invalid',
      '123456',
      'nueva-clave',
      '',
      '',
    );
    expect(pagina.alerta()?.texto).toBe(pagina.i18n.t().auth.errorCodigo);
    expect(pagina.cargando()).toBe(false);

    pagina.restablecer();
    expect(pagina.alerta()?.tipo).toBe('exito');
    expect(pagina.password).toBe('');
  });

  it('con el captcha visible no envía nada hasta marcarlo', async () => {
    let marcar: (token: string) => void = () => undefined;
    vi.stubGlobal('turnstile', {
      render: (_: HTMLElement, o: Record<string, unknown>) => {
        marcar = o['callback'] as typeof marcar;
        return 'id';
      },
      reset: vi.fn(),
      remove: vi.fn(),
    });
    const { pagina } = crear();
    const pedir = vi
      .spyOn(TestBed.inject(AuthService), 'pedirCodigo')
      .mockReturnValue(of({ solicitud: 'id' }));
    await pagina.montarCaptcha('clave-publica');
    pagina.email = 'ana@ejemplo.invalid';

    pagina.pedirCodigo();
    expect(pedir).not.toHaveBeenCalled();
    marcar('token-1');
    pagina.pedirCodigo();

    expect(pedir).toHaveBeenCalledWith('ana@ejemplo.invalid', 'RECUPERAR', 'token-1');
    vi.unstubAllGlobals();
  });
});
