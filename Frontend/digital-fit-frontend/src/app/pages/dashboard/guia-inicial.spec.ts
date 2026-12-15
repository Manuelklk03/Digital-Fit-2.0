import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { I18nService } from '../../i18n/i18n.service';
import { EstadoPaso, GuiaInicialComponent, PasoGuia } from './guia-inicial';

function pasos(...estados: EstadoPaso[]): PasoGuia[] {
  return estados.map((estado, i) => ({
    id: `p${i}`,
    ruta: `/ruta-${i}`,
    titulo: `Paso ${i}`,
    detalle: `Detalle ${i}`,
    estado,
  }));
}

describe('GuiaInicialComponent', () => {
  let fixture: ComponentFixture<GuiaInicialComponent>;

  beforeEach(async () => {
    localStorage.removeItem('digitalfit_lang');
    await TestBed.configureTestingModule({
      imports: [GuiaInicialComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    TestBed.inject(I18nService).cambiarIdioma('es');
    fixture = TestBed.createComponent(GuiaInicialComponent);
  });

  afterEach(() => localStorage.removeItem('digitalfit_lang'));

  function pintar(lista: PasoGuia[], visible = true): HTMLElement {
    fixture.componentRef.setInput('pasos', lista);
    fixture.componentRef.setInput('visible', visible);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }
  const textos = (raiz: HTMLElement, selector: string) =>
    Array.from(raiz.querySelectorAll(selector)).map((e) => e.textContent?.trim());

  it('señala como siguiente solo el primer paso pendiente, con aria-current', () => {
    const raiz = pintar(pasos('hecho', 'pendiente', 'pendiente'));

    expect(textos(raiz, '.guia-paso-estado')).toEqual(['Hecho', 'Siguiente', 'Pendiente']);
    const actuales = Array.from(raiz.querySelectorAll('.guia-paso')).map((a) =>
      a.getAttribute('aria-current'),
    );
    expect(actuales).toEqual([null, 'step', null]);
    expect(raiz.querySelectorAll('.guia-fila.siguiente').length).toBe(1);
  });

  it('el estado de un paso pendiente que no es el siguiente solo se anuncia a lectores', () => {
    const raiz = pintar(pasos('pendiente', 'pendiente', 'pendiente'));

    const ultimo = raiz.querySelectorAll('.guia-paso-estado')[2];
    expect(ultimo.querySelector('.solo-lectores')?.textContent).toBe('Pendiente');
  });

  it('no señala ninguno mientras un paso anterior se está comprobando', () => {
    const raiz = pintar(pasos('comprobando', 'pendiente', 'pendiente'));

    expect(raiz.querySelector('.guia-fila.siguiente')).toBeNull();
    expect(textos(raiz, '.guia-paso-estado')[0]).toBe('Comprobando…');
    expect(raiz.querySelector('.dashboard-guia')?.getAttribute('aria-busy')).toBe('true');
  });

  it('un paso con error ofrece reintentar, avisa con su id y devuelve el foco al paso', () => {
    const raiz = pintar(pasos('error', 'hecho', 'pendiente'));
    const avisos: string[] = [];
    fixture.componentInstance.reintentar.subscribe((id) => avisos.push(id));
    const boton = raiz.querySelector('.guia-reintentar') as HTMLButtonElement;

    expect(textos(raiz, '.guia-paso-estado')[0]).toBe('No se pudo comprobar');
    expect(boton.getAttribute('aria-describedby')).toBe('guia-titulo-p0');
    expect(raiz.querySelector('#guia-titulo-p0')).not.toBeNull();
    const foco = vi.spyOn(raiz.querySelector('.guia-paso') as HTMLElement, 'focus');
    boton.click();

    expect(avisos).toEqual(['p0']);
    expect(foco).toHaveBeenCalledTimes(1);
  });

  it('el botón omite mientras falta algo y pasa a ser «Ocultar guía» al completarla', () => {
    const raiz = pintar(pasos('hecho', 'pendiente', 'hecho'));
    const boton = raiz.querySelector('.guia-alternar') as HTMLButtonElement;
    expect(boton.textContent?.trim()).toBe('Omitir guía');
    expect(boton.classList).not.toContain('principal');

    pintar(pasos('hecho', 'hecho', 'hecho'));
    expect(boton.textContent?.trim()).toBe('Ocultar guía');
    expect(boton.classList).toContain('principal');
    expect(raiz.querySelector('.dashboard-guia-completada')?.textContent).toContain('tres pasos');
    expect(raiz.querySelector('.guia-descripcion')).toBeNull();
  });

  it('el botón avisa para alternar y, plegada, deja el contenido inerte con un resumen', () => {
    const raiz = pintar(pasos('hecho', 'pendiente', 'pendiente'), false);
    let avisos = 0;
    fixture.componentInstance.alternar.subscribe(() => avisos++);

    const boton = raiz.querySelector('.guia-alternar') as HTMLButtonElement;
    expect(boton.textContent?.trim()).toBe('Mostrar guía');
    expect(boton.getAttribute('aria-expanded')).toBe('false');
    expect(raiz.querySelector('#dashboard-guia-contenido')?.hasAttribute('inert')).toBe(true);
    expect(raiz.querySelector('.guia-resumen')?.textContent).toContain('1 de 3 pasos');

    boton.click();
    expect(avisos).toBe(1);
  });

  it('marca un paso como «recién» solo si se completa con la guía ya pintada', () => {
    vi.useFakeTimers();
    try {
      const raiz = pintar(pasos('hecho', 'pendiente', 'pendiente'));
      expect(raiz.querySelector('.guia-fila.recien')).toBeNull();

      pintar(pasos('hecho', 'hecho', 'pendiente'));
      expect(raiz.querySelectorAll('.guia-fila.recien').length).toBe(1);
      expect(raiz.querySelectorAll('.guia-fila')[1].classList).toContain('recien');

      vi.advanceTimersByTime(1000);
      fixture.detectChanges();
      expect(raiz.querySelector('.guia-fila.recien')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('no marca como «recién» un paso que solo pasa de comprobando a hecho al llegar los datos', () => {
    vi.useFakeTimers();
    try {
      const raiz = pintar(pasos('comprobando', 'comprobando', 'pendiente'));
      pintar(pasos('hecho', 'hecho', 'pendiente'));

      expect(raiz.querySelector('.guia-fila.recien')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('marca como «recién» el paso que pasa de error a hecho tras reintentar', () => {
    vi.useFakeTimers();
    try {
      const raiz = pintar(pasos('error', 'hecho', 'pendiente'));
      pintar(pasos('comprobando', 'hecho', 'pendiente'));
      expect(raiz.querySelector('.guia-fila.recien')).toBeNull();

      pintar(pasos('hecho', 'hecho', 'pendiente'));
      expect(raiz.querySelectorAll('.guia-fila')[0].classList).toContain('recien');
      expect(raiz.querySelectorAll('.guia-fila.recien').length).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });
  it('el avance sale en el idioma de la interfaz', () => {
    TestBed.inject(I18nService).cambiarIdioma('en');
    const raiz = pintar(pasos('hecho', 'pendiente', 'pendiente'));

    expect(raiz.querySelector('.dashboard-guia-avance span')?.textContent).toContain(
      '1 of 3 steps',
    );
    expect(textos(raiz, '.guia-paso-estado')).toEqual(['Done', 'Next', 'To do']);
  });
});
