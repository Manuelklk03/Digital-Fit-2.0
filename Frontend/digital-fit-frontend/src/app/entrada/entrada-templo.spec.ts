import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EntradaTemploComponent } from './entrada-templo';

/**
 * La escena real necesita WebGL, así que aquí no se carga: el componente se marca como destruido antes de que `arrancar()`
 * termine el `import()` y los fotogramas se simulan llamando a `alFotograma` (privado, accesible con corchetes).
 */
describe('EntradaTemploComponent: transición al login', () => {
  let fixture: ComponentFixture<EntradaTemploComponent>;
  let componente: EntradaTemploComponent;
  let html: HTMLElement;

  const fotograma = (t: number, fundido = 0): void => {
    componente['alFotograma'](t, fundido);
    fixture.detectChanges();
  };
  const opacidadDestello = (): number =>
    Number(html.querySelector<HTMLElement>('.destello')!.style.opacity);
  const capa = (): Element => html.querySelector('.entrada')!;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [EntradaTemploComponent] }).compileComponents();
    fixture = TestBed.createComponent(EntradaTemploComponent);
    componente = fixture.componentInstance;
    componente['destruido'] = true;
    html = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('al cruzar la puerta el destello es un resplandor suave: nunca tapa la pantalla', () => {
    let maximo = 0;
    for (let t = 0; t <= 8; t += 0.05) {
      fotograma(t);
      maximo = Math.max(maximo, opacidadDestello());
    }

    expect(maximo).toBeGreaterThan(0);
    expect(maximo).toBeLessThanOrEqual(0.3);
  });

  it('el destello ya se apagó cuando aparece el login', () => {
    fotograma(7);

    expect(opacidadDestello()).toBe(0);
  });

  it('al cruzar la puerta la escena pasa a fondo del login, sin esperar al final y sin retirarse', () => {
    const revelar = vi.fn();
    const terminada = vi.fn();
    componente.revelar.subscribe(revelar);
    componente.terminada.subscribe(terminada);

    fotograma(6.5);
    expect(capa().classList.contains('revelado')).toBe(false);
    expect(revelar).not.toHaveBeenCalled();

    fotograma(7.1);
    expect(capa().classList.contains('revelado')).toBe(true);
    expect(revelar).toHaveBeenCalledTimes(1);
    expect(revelar).toHaveBeenCalledWith(false);

    // La capa sigue en el DOM (es el fondo vivo) y no avisa de que se retire.
    fotograma(8);
    expect(html.querySelector('canvas.lienzo')).not.toBeNull();
    expect(revelar).toHaveBeenCalledTimes(1);
    expect(terminada).not.toHaveBeenCalled();
  });

  it('al saltar con el fundido completo el destello cubre la pantalla y el login se revela igualmente', () => {
    fotograma(7.2, 1);

    expect(opacidadDestello()).toBe(1);
    expect(capa().classList.contains('revelado')).toBe(true);
  });

  it('silenciar o activar el ambiente se lo pasa a la escena', () => {
    const fijarSonido = vi.fn();
    componente['escena'] = { fijarSonido, destruir: vi.fn() } as never;

    componente.fijarSonido(false);
    componente.fijarSonido(true);

    expect(fijarSonido.mock.calls).toEqual([[false], [true]]);
  });

  it('sin WebGL utilizable la entrada se da por revelada y avisa de que termina', async () => {
    const revelar = vi.fn();
    const terminada = vi.fn();
    componente.revelar.subscribe(revelar);
    componente.terminada.subscribe(terminada);
    componente['destruido'] = false;

    await componente['arrancar']();

    expect(revelar).toHaveBeenCalledTimes(1);
    // El arranque que lanza el propio componente al crearse puede fallar también: `terminada` se emite una o dos veces, `revelar` una.
    expect(terminada).toHaveBeenCalled();
    componente['destruido'] = true;
  });
});
