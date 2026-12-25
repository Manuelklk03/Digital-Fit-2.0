import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { RecorridoService } from './recorrido.service';

describe('RecorridoService: guía de una cuenta nueva', () => {
  beforeEach(() => localStorage.clear());

  it('queda pendiente, empieza por la bienvenida y no vuelve tras saltarla', () => {
    const servicio = TestBed.inject(RecorridoService);
    servicio.marcarPendiente('nueva');
    expect(servicio.paso()).toBeNull();

    servicio.iniciarSiPendiente('nueva');
    expect(servicio.paso()?.clave).toBe('bienvenida');

    servicio.terminar();
    expect(servicio.pendiente('nueva')).toBe(false);
    servicio.iniciarSiPendiente('nueva');
    expect(servicio.paso()).toBeNull();
  });
});
