import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { FiltroEntrenamientosComponent } from './filtro-entrenamientos';

describe('FiltroEntrenamientosComponent', () => {
  it('emite un único campo con valor y null si está vacío o se limpia', () => {
    const c = TestBed.createComponent(FiltroEntrenamientosComponent).componentInstance;
    const emitido = vi.spyOn(c.filtrar, 'emit');

    c.cambiarCampo('nivel');
    c.valor = 'AVANZADO';
    c.aplicar();
    c.valor = '  ';
    c.aplicar();
    c.limpiar();

    expect(emitido.mock.calls).toEqual([[{ campo: 'nivel', valor: 'AVANZADO' }], [null], [null]]);
    expect(c.campo()).toBe('nombre');
  });

  it('filtra al pulsar una ficha de nivel y la marca', () => {
    const fixture = TestBed.createComponent(FiltroEntrenamientosComponent);
    const emitido = vi.spyOn(fixture.componentInstance.filtrar, 'emit');
    fixture.detectChanges();
    const fichas = fixture.nativeElement.querySelectorAll('.fichas button');

    fichas[1].click();
    fixture.detectChanges();

    expect(emitido).toHaveBeenLastCalledWith({ campo: 'nivel', valor: 'PRINCIPIANTE' });
    expect(fichas[1].getAttribute('aria-pressed')).toBe('true');
    expect(fichas[0].getAttribute('aria-pressed')).toBe('false');
  });
  it('muestra un select con las opciones del campo elegido', () => {
    const fixture = TestBed.createComponent(FiltroEntrenamientosComponent);
    fixture.componentInstance.cambiarCampo('categoria');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('select#filtro-valor').options.length).toBe(26);
  });
});
