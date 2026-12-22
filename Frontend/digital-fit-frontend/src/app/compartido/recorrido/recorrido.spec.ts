import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { I18nService } from '../../i18n/i18n.service';
import { RecorridoService } from '../../services/recorrido.service';
import { RecorridoComponent } from './recorrido';

describe('Recorrido guiado', () => {
  let fixture: ComponentFixture<RecorridoComponent>;
  let recorrido: RecorridoService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [RecorridoComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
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
    expect(raiz().textContent).toContain('1 de 4');

    boton('Siguiente').click();
    expect(recorrido.paso()?.clave).toBe('sitio');
    boton('Atrás').click();
    expect(recorrido.paso()?.clave).toBe('hoy');

    for (let i = 0; i < 3; i++) boton('Siguiente').click();
    boton('Terminar').click();
    expect(TestBed.inject(Router).navigate).toHaveBeenLastCalledWith(['/dashboard']);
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
});
