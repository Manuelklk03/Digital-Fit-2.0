import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { RecuperarComponent } from './recuperar';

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
    const { pagina, http } = crear();
    pagina.email = ' ana@ejemplo.invalid ';
    pagina.codigo = '123456';
    pagina.password = 'nueva-clave';

    pagina.restablecer();
    const peticion = http.expectOne('/api/auth/restablecer');
    expect(peticion.request.body).toEqual({
      email: 'ana@ejemplo.invalid',
      codigo: '123456',
      password: 'nueva-clave',
    });
    peticion.flush(null, { status: 403, statusText: 'Forbidden' });

    expect(pagina.alerta()?.texto).toBe(pagina.i18n.t().auth.errorCodigo);
    expect(pagina.cargando()).toBe(false);

    pagina.restablecer();
    http.expectOne('/api/auth/restablecer').flush(null);
    expect(pagina.alerta()?.tipo).toBe('exito');
    expect(pagina.password).toBe('');
  });
});
