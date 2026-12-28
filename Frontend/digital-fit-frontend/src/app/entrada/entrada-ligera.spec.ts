import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { EntradaLigeraComponent } from './entrada-ligera';
import { EntradaService } from './entrada.service';

describe('EntradaLigeraComponent', () => {
  function crear() {
    const entrada = TestBed.inject(EntradaService);
    entrada.ligera.set(true);
    const vista = TestBed.createComponent(EntradaLigeraComponent);
    vista.detectChanges();
    const capa = (vista.nativeElement as HTMLElement).querySelector('.ligera')!;
    return { entrada, capa };
  }

  it('se retira al acabar su fundido, no el del rótulo', () => {
    const { entrada, capa } = crear();
    capa.querySelector('p')!.dispatchEvent(new Event('animationend', { bubbles: true }));
    expect(entrada.ligera()).toBe(true);
    capa.dispatchEvent(new Event('animationend'));
    expect(entrada.ligera()).toBe(false);
  });

  it('se cierra con una tecla o al tocarla', () => {
    const { entrada, capa } = crear();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    expect(entrada.ligera()).toBe(false);
    entrada.ligera.set(true);
    capa.dispatchEvent(new Event('pointerdown'));
    expect(entrada.ligera()).toBe(false);
  });
});
