import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LoginComponent } from './login';
import { AuthService } from '../../services/auth-service';
import { EntradaService } from '../../entrada/entrada.service';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authService: AuthService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    authService = TestBed.inject(AuthService);
    await fixture.whenStable();
  });

  afterEach(() => vi.useRealTimers());

  it('debe crearse correctamente', () => {
    expect(component).toBeTruthy();
  });

  it('sin WebGL (como en los tests) no hay entrada: el formulario no queda bloqueado ni se ofrece repetirla', () => {
    fixture.detectChanges();
    const html = fixture.nativeElement as HTMLElement;

    expect(component.bloqueado()).toBe(false);
    expect(html.querySelector('app-entrada-templo')).toBeNull();
    expect(html.querySelector('.repetir-entrada')).toBeNull();
    expect(html.querySelector('.pagina-login')?.hasAttribute('inert')).toBe(false);
  });

  it('es un acceso inmersivo: sin cabecera ni pie de la app, solo marca e idioma', () => {
    fixture.detectChanges();
    const html = fixture.nativeElement as HTMLElement;

    expect(html.querySelector('app-header')).toBeNull();
    expect(html.querySelector('app-footer')).toBeNull();
    expect(html.querySelector('app-marca')).not.toBeNull();
    expect(html.querySelectorAll('.idiomas button').length).toBeGreaterThan(1);
  });

  it('sin escena de fondo no hay botón de sonido, y al salir de la página la entrada se libera', () => {
    fixture.detectChanges();
    const html = fixture.nativeElement as HTMLElement;

    expect(html.querySelector('.boton-sonido')).toBeNull();
    expect(html.querySelector('.fondo-templo')?.classList.contains('con-escena')).toBe(false);

    const entrada = TestBed.inject(EntradaService);
    entrada.activa.set(true);
    fixture.destroy();

    expect(entrada.activa()).toBe(false);
  });

  it('el botón de sonido alterna el estado del ambiente', () => {
    expect(component.sonidoActivo()).toBe(true);

    component.alternarSonido();
    expect(component.sonidoActivo()).toBe(false);

    component.alternarSonido();
    expect(component.sonidoActivo()).toBe(true);
  });

  it('«Volver a ver la entrada» libera la escena actual y crea otra en el turno siguiente', () => {
    vi.useFakeTimers();
    const entrada = TestBed.inject(EntradaService);
    const terminar = vi.spyOn(entrada, 'terminar');
    const reproducir = vi.spyOn(entrada, 'reproducirDeNuevo').mockImplementation(() => undefined);
    component.sonidoActivo.set(false);

    component.verEntradaDeNuevo();

    expect(component.sonidoActivo()).toBe(true);
    expect(terminar).toHaveBeenCalledTimes(1);
    expect(reproducir).not.toHaveBeenCalled();

    vi.runAllTimers();
    expect(reproducir).toHaveBeenCalledTimes(1);
  });

  it('el botón de ojo alterna entre ocultar y mostrar la contraseña', () => {
    fixture.detectChanges();
    const html = fixture.nativeElement as HTMLElement;
    const campo = html.querySelector<HTMLInputElement>('#contrasena')!;
    const ojo = html.querySelector<HTMLButtonElement>('.campo-ojo')!;

    expect(campo.type).toBe('password');
    expect(ojo.getAttribute('aria-pressed')).toBe('false');

    ojo.click();
    fixture.detectChanges();

    expect(campo.type).toBe('text');
    expect(ojo.getAttribute('aria-pressed')).toBe('true');
  });

  it('avisa de Bloq Mayús mientras se escribe la contraseña y lo quita al salir del campo', () => {
    fixture.detectChanges();
    const html = fixture.nativeElement as HTMLElement;
    const campo = html.querySelector<HTMLInputElement>('#contrasena')!;

    campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'A', modifierCapsLock: true }));
    fixture.detectChanges();
    expect(html.querySelector('.aviso-mayus')).not.toBeNull();

    campo.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(html.querySelector('.aviso-mayus')).toBeNull();
  });

  it('el selector de idioma cambia el idioma y marca el botón activo', () => {
    localStorage.clear();
    fixture.detectChanges();
    const html = fixture.nativeElement as HTMLElement;
    const botones = Array.from(html.querySelectorAll<HTMLButtonElement>('.idiomas button'));
    const ingles = botones.find((b) => b.getAttribute('lang') === 'en')!;

    ingles.click();
    fixture.detectChanges();

    expect(ingles.getAttribute('aria-pressed')).toBe('true');
    expect(html.querySelector('.titulo-login')?.textContent).toContain('Sign in');
    localStorage.clear();
  });

  it('debe mostrar alerta de error si se envía el formulario vacío', () => {
    component.username = '';
    component.password = '';
    component.iniciarSesion();

    expect(component.alerta()).not.toBeNull();
    expect(component.alerta()?.tipo).toBe('error');
  });

  it('debe gestionar el inicio de sesión exitoso', () => {
    vi.useFakeTimers();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    vi.spyOn(authService, 'login').mockReturnValue(of('ok'));
    vi.spyOn(authService, 'me').mockReturnValue(
      of({ username: 'usuario1', email: 'u@u.es', rol: 'USER' }),
    );

    component.username = 'usuario1';
    component.password = 'Usuario123!';
    component.iniciarSesion();

    expect(authService.login).toHaveBeenCalledWith('usuario1', 'Usuario123!', '');
    expect(component.alerta()?.tipo).toBe('exito');
    vi.runAllTimers();
    expect(navegar).toHaveBeenCalledWith('/dashboard');
  });

  it('debe mostrar error de credenciales si login falla', () => {
    vi.spyOn(authService, 'login').mockReturnValue(
      throwError(() => new Error('Credenciales inválidas')),
    );

    component.username = 'usuario1';
    component.password = 'incorrecta';
    component.iniciarSesion();

    expect(component.alerta()?.tipo).toBe('error');
    expect(component.cargando).toBe(false);
  });

  it('con 429 avisa del límite de intentos en lugar de decir que la clave es incorrecta', () => {
    vi.spyOn(authService, 'login').mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 429 })),
    );

    component.username = 'usuario1';
    component.password = 'Usuario123!';
    component.iniciarSesion();

    expect(component.alerta()?.texto).toContain('Demasiados intentos');
    expect(component.alerta()?.texto).not.toContain('incorrectos');
    expect(component.cargando).toBe(false);
  });

  it.each([
    [0, 'sin conexión'],
    [403, 'rechazo de CSRF'],
    [500, 'error del servidor'],
  ])('con %i (%s) no culpa a la contraseña', (status) => {
    vi.spyOn(authService, 'login').mockReturnValue(
      throwError(() => new HttpErrorResponse({ status })),
    );

    component.username = 'usuario1';
    component.password = 'Usuario123!';
    component.iniciarSesion();

    expect(component.alerta()?.texto).toContain('No se pudo iniciar sesión');
    expect(component.alerta()?.texto).not.toContain('incorrectos');
  });

  it('con 401 sigue diciendo que usuario o contraseña son incorrectos', () => {
    vi.spyOn(authService, 'login').mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401 })),
    );

    component.username = 'usuario1';
    component.password = 'mala';
    component.iniciarSesion();

    expect(component.alerta()?.texto).toContain('incorrectos');
  });

  it('con captcha no envía el acceso hasta tener la verificación', async () => {
    let entregar: (token: string) => void = () => undefined;
    (window as unknown as { turnstile: unknown }).turnstile = {
      render: (_caja: HTMLElement, o: { callback: (t: string) => void }) => {
        entregar = o.callback;
        return 'id';
      },
      reset: () => undefined,
      remove: () => undefined,
    };
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    const login = vi.spyOn(authService, 'login').mockReturnValue(of('ok'));
    vi.spyOn(authService, 'me').mockReturnValue(of({ rol: 'USER' }) as never);
    await componente.montarCaptcha('clave');
    componente.username = 'usuario1';
    componente.password = 'Usuario123!';

    componente.iniciarSesion();
    expect(login).not.toHaveBeenCalled();

    entregar('token');
    componente.iniciarSesion();
    expect(login).toHaveBeenCalledWith('usuario1', 'Usuario123!', 'token');
    delete (window as unknown as { turnstile?: unknown }).turnstile;
  });
});
