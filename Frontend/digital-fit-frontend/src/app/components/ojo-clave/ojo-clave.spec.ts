import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { OjoClaveComponent } from './ojo-clave';

@Component({
  imports: [OjoClaveComponent],
  template: `<div><input type="password" /><app-ojo-clave /></div>`,
})
class Anfitrion {}

describe('OjoClaveComponent', () => {
  it('muestra y vuelve a ocultar la contraseña', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    const campo = html.querySelector('input')!;
    const boton = html.querySelector('button')!;

    boton.click();
    await fixture.whenStable();
    expect(campo.type).toBe('text');
    expect(boton.getAttribute('aria-pressed')).toBe('true');

    boton.click();
    expect(campo.type).toBe('password');
  });
});
