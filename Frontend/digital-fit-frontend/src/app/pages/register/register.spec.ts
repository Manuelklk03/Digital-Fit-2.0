import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RecorridoService } from '../../services/recorrido.service';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RegisterComponent } from './register';
import { AuthService } from '../../services/auth-service';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let authService: AuthService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    component.aceptaTerminos = true;
    authService = TestBed.inject(AuthService);
    await fixture.whenStable();
  });

  it('debe crearse correctamente', () => {
    expect(component).toBeTruthy();
  });

  it.each([
    { u: '', e: '', p: '', caso: 'campos vacíos' },
    { u: 'nuevoUsuario', e: 'correo-no-valido', p: 'Password123!', caso: 'email inválido' },
    { u: 'nuevoUsuario', e: 'usuario@ejemplo.com', p: '12345', caso: 'contraseña corta' },
  ])('debe rechazar registro con datos inválidos: $caso', ({ u, e, p }) => {
    component.username = u;
    component.email = e;
    component.password = p;
    component.registrar();

    expect(component.alerta()).not.toBeNull();
    expect(component.alerta()?.tipo).toBe('error');
  });

  it('debe procesar el registro satisfactoriamente cuando los datos son válidos', () => {
    vi.spyOn(authService, 'registrar').mockReturnValue(of('Usuario registrado'));

    component.username = 'nuevoAtleta';
    component.email = 'atleta@digitalfit.com';
    component.password = 'Atleta2026!';
    component.registrar();

    expect(authService.registrar).toHaveBeenCalledWith({
      username: 'nuevoAtleta',
      email: 'atleta@digitalfit.com',
      password: 'Atleta2026!',
      aceptaTerminos: true,
    });
    expect(component.alerta()?.tipo).toBe('exito');
  });

  it('no crea la cuenta sin aceptar los términos', () => {
    const registrar = vi.spyOn(authService, 'registrar');
    component.username = 'ana';
    component.email = 'ana@digitalfit.com';
    component.password = 'Atleta2026!';
    component.aceptaTerminos = false;
    component.registrar();

    expect(registrar).not.toHaveBeenCalled();
    expect(component.alerta()?.texto).toContain('términos');
  });

  it('entra con la cuenta nueva, va a inicio y deja la guía pendiente', async () => {
    vi.spyOn(authService, 'registrar').mockReturnValue(of('ok'));
    vi.spyOn(authService, 'me').mockReturnValue(of({ username: 'ana', rol: 'USER' }) as never);
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const pendiente = vi.spyOn(TestBed.inject(RecorridoService), 'marcarPendiente');

    component.username = 'ana';
    component.email = 'ana@digitalfit.com';
    component.password = 'Atleta2026!';
    component.registrar();
    await fixture.whenStable();

    expect(navegar).toHaveBeenCalledWith(['/inicio']);
    expect(pendiente).toHaveBeenCalledWith('ana');
  });

  it('con el captcha visible exige marcarlo y envía su token', async () => {
    let marcar: (token: string) => void = () => undefined;
    const turnstile = {
      render: vi.fn((_: HTMLElement, o: Record<string, unknown>) => {
        marcar = o['callback'] as typeof marcar;
        return 'id';
      }),
      reset: vi.fn(),
      remove: vi.fn(),
    };
    vi.stubGlobal('turnstile', turnstile);
    const registrar = vi
      .spyOn(authService, 'registrar')
      .mockReturnValue(throwError(() => new Error('no')));
    await component.montarCaptcha('clave-publica');

    component.username = 'ana';
    component.email = 'ana@digitalfit.com';
    component.password = 'Atleta2026!';
    component.registrar();
    expect(registrar).not.toHaveBeenCalled();

    marcar('token-1');
    component.registrar();
    expect(registrar).toHaveBeenCalledWith(expect.objectContaining({ turnstile: 'token-1' }));
    expect(turnstile.reset).toHaveBeenCalledWith('id');
    vi.unstubAllGlobals();
  });

  it('debe mostrar alerta de error cuando el servicio de autenticación falla', () => {
    vi.spyOn(authService, 'registrar').mockReturnValue(
      throwError(() => new Error('Error al registrar')),
    );

    component.username = 'nuevoAtleta';
    component.email = 'atleta@digitalfit.com';
    component.password = 'Atleta2026!';
    component.registrar();

    expect(component.alerta()?.tipo).toBe('error');
    expect(component.cargando).toBe(false);
  });

  it('con los códigos activos pide el código por correo y lo envía en el alta', () => {
    const pedir = vi
      .spyOn(authService, 'pedirCodigo')
      .mockReturnValueOnce(throwError(() => ({ status: 429 })))
      .mockReturnValue(of({ solicitud: 'id' }));
    const registrar = vi
      .spyOn(authService, 'registrar')
      .mockReturnValue(throwError(() => new Error('no')));
    component.conCodigo.set(true);

    component.pedirCodigo();
    expect(pedir).not.toHaveBeenCalled();

    component.email = 'ana@digitalfit.com';
    component.pedirCodigo();
    expect(component.alerta()?.texto).toBe(component.i18n.t().auth.errorDemasiadosCodigos);
    component.pedirCodigo();
    expect(pedir).toHaveBeenLastCalledWith('ana@digitalfit.com', 'REGISTRO', '');
    expect(component.alerta()?.tipo).toBe('exito');

    component.username = 'ana';
    component.password = 'Atleta2026!';
    component.registrar();
    expect(registrar).not.toHaveBeenCalled();

    component.codigo = ' 123456 ';
    component.registrar();
    expect(registrar).toHaveBeenCalledWith(expect.objectContaining({ codigo: '123456' }));
    expect(component.alerta()?.texto).toBe(component.i18n.t().auth.errorRegistroCodigo);
  });
});
