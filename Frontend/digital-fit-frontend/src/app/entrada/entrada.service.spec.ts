import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EntradaService } from './entrada.service';

function movimientoReducido(activo: boolean): void {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: activo } as MediaQueryList));
}

function webgl(disponible: boolean): void {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    disponible ? ({} as RenderingContext) : null,
  );
}

describe('EntradaService', () => {
  beforeEach(() => {
    sessionStorage.clear();
    movimientoReducido(false);
    webgl(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

  function crear(): EntradaService {
    return TestBed.inject(EntradaService);
  }

  it('en la primera visita arranca la entrada', () => {
    const servicio = crear();
    servicio.iniciarSiCorresponde();
    expect(servicio.activa()).toBe(true);
  });

  it('no vuelve a arrancar si el dispositivo ya la vio', () => {
    sessionStorage.setItem('df_entrada_vista', '1');
    const servicio = crear();
    servicio.iniciarSiCorresponde();
    expect(servicio.activa()).toBe(false);
  });

  it('con movimiento reducido no hay entrada, ni siquiera a petición', () => {
    movimientoReducido(true);
    const servicio = crear();
    servicio.iniciarSiCorresponde();
    servicio.reproducirDeNuevo();
    expect(servicio.activa()).toBe(false);
    expect(servicio.puedeMostrar()).toBe(false);
    expect(servicio.ligera()).toBe(false);
  });

  it('sin aceleración gráfica sale la entrada ligera, una sola vez, y no la 3D', () => {
    webgl(false);
    const servicio = crear();
    servicio.iniciarSiCorresponde();
    expect(servicio.activa()).toBe(false);
    expect(servicio.ligera()).toBe(true);
    servicio.terminar();
    servicio.iniciarSiCorresponde();
    expect(servicio.ligera()).toBe(false);
  });

  it('en el servidor (prerender) no hay entrada', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const servicio = crear();
    servicio.iniciarSiCorresponde();
    expect(servicio.activa()).toBe(false);
  });

  it('«volver a ver» la reproduce aunque ya estuviera vista', () => {
    sessionStorage.setItem('df_entrada_vista', '1');
    const servicio = crear();
    servicio.reproducirDeNuevo();
    expect(servicio.activa()).toBe(true);
    servicio.terminar();
    expect(servicio.activa()).toBe(false);
  });

  it('marcarVista guarda la marca del dispositivo', () => {
    crear().marcarVista();
    expect(sessionStorage.getItem('df_entrada_vista')).toBe('1');
  });

  it('con el almacenamiento bloqueado no falla y la entrada se puede ver', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const servicio = crear();
    servicio.iniciarSiCorresponde();
    expect(servicio.activa()).toBe(true);
    expect(() => servicio.marcarVista()).not.toThrow();
  });
});
