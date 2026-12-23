import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../services/auth-service';
import { I18nService } from '../../i18n/i18n.service';
import { RecorridoService } from '../../services/recorrido.service';
import { RecorridoComponent } from './recorrido';

@Component({ template: '' })
class Vacia {}

describe('Recorrido guiado', () => {
  let fixture: ComponentFixture<RecorridoComponent>;
  let recorrido: RecorridoService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [RecorridoComponent],
      providers: [
        provideRouter([{ path: '**', component: Vacia }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
    TestBed.inject(I18nService).cambiarIdioma('es');
    recorrido = TestBed.inject(RecorridoService);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(RecorridoComponent);
  });

  afterEach(() => localStorage.clear());

  const raiz = () => {
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };
  const boton = (texto: string) =>
    Array.from(raiz().querySelectorAll('button')).find((b) => b.textContent?.trim() === texto)!;

  it('avanza, retrocede y al terminar no vuelve a salir para esa cuenta', () => {
    recorrido.iniciarSiEsNuevo('ana');
    expect(raiz().textContent).toContain('1 de 8');

    boton('Siguiente').click();
    expect(recorrido.paso()?.clave).toBe('hoy');
    boton('Atrás').click();
    expect(recorrido.paso()?.clave).toBe('bienvenida');

    for (let i = 0; i < 7; i++) boton('Siguiente').click();
    boton('Terminar').click();
    expect(TestBed.inject(Router).navigate).toHaveBeenLastCalledWith(['/inicio']);
    expect(raiz().querySelector('[role="dialog"]')).toBeNull();

    recorrido.iniciarSiEsNuevo('ana');
    expect(recorrido.paso()).toBeNull();
  });

  it('saltarlo como visitante no lo oculta a una cuenta nueva', () => {
    recorrido.iniciarSiEsNuevo(null);
    expect(recorrido.tipo()).toBe('invitado');
    boton('Saltar').click();

    recorrido.iniciarSiEsNuevo(null);
    expect(recorrido.paso()).toBeNull();
    recorrido.iniciarSiEsNuevo('ana');
    expect(recorrido.tipo()).toBe('usuario');
  });

  it('se puede repetir a propósito y cerrar con Escape', () => {
    recorrido.iniciarSiEsNuevo('ana');
    recorrido.terminar();
    recorrido.empezar('ana');
    expect(raiz().querySelector('[role="dialog"]')).not.toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(raiz().querySelector('[role="dialog"]')).toBeNull();
  });

  const ir = (url: string) => TestBed.inject(Router).navigateByUrl(url);
  const sesion = (usuario: unknown) =>
    vi.spyOn(TestBed.inject(AuthService), 'me').mockReturnValue(usuario as never);

  it('sale solo en la portada sin sesión, no al iniciar sesión', async () => {
    const me = sesion(of({ username: 'ana', rol: 'USER' }));
    await ir('/inicio');
    expect(recorrido.paso()).toBeNull();
    await ir('/dashboard');
    expect(recorrido.paso()).toBeNull();

    me.mockReturnValue(throwError(() => new Error('401')));
    await ir('/');
    await ir('/inicio');
    expect(recorrido.tipo()).toBe('invitado');
  });

  it('sigue a la persona si va a otro paso y se cierra si se marcha', async () => {
    sesion(of(null));
    recorrido.empezar('ana');

    await ir('/progreso');
    expect(recorrido.paso()?.clave).toBe('progreso');

    await ir('/login');
    expect(recorrido.paso()).toBeNull();
    recorrido.iniciarSiEsNuevo('ana');
    expect(recorrido.paso()).not.toBeNull();

    await ir('/mis-sitios');
    expect(recorrido.paso()).toBeNull();
    recorrido.iniciarSiEsNuevo('ana');
    expect(recorrido.paso()).toBeNull();
  });

  it('ilumina el objetivo, sube el bocadillo si está abajo y devuelve el foco al cerrar', () => {
    const objetivo = document.createElement('div');
    objetivo.className = 'anim-hero-cta';
    const principal = document.createElement('main');
    document.body.append(objetivo, principal);
    const abajo = { top: window.innerHeight * 0.8, left: 10, width: 100, height: 40 };
    vi.spyOn(objetivo, 'getBoundingClientRect').mockReturnValue(abajo as DOMRect);
    objetivo.scrollIntoView = vi.fn();
    recorrido.empezar('ana');
    raiz();

    fixture.componentInstance.medir();
    expect(objetivo.scrollIntoView).toHaveBeenCalled();
    fixture.componentInstance.medir();
    fixture.componentInstance.medir();
    expect(fixture.componentInstance.foco()?.left).toBe(2);
    expect(fixture.componentInstance.arriba()).toBe(true);

    objetivo.remove();
    fixture.componentInstance.medir();
    expect(fixture.componentInstance.foco()).toBeNull();

    recorrido.terminar();
    raiz();
    expect(document.activeElement).toBe(principal);
    principal.remove();
  });
});
