import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthService } from './auth-service';
import { cargarTurnstile } from './turnstile';

describe('Turnstile', () => {
  afterEach(() => vi.unstubAllGlobals());

  const guion = () => document.querySelector<HTMLScriptElement>('script[src*="turnstile"]')!;

  it('carga el guion de Cloudflare y entrega su API', async () => {
    const carga = cargarTurnstile(document);
    const api = { render: vi.fn() };
    vi.stubGlobal('turnstile', api);
    guion().onload!(new Event('load'));

    expect(await carga).toBe(api);
    expect(await cargarTurnstile(document)).toBe(api);
    guion().remove();
  });

  it('si el guion no carga, lo retira y avisa', async () => {
    const carga = cargarTurnstile(document);
    guion().onerror!(new Event('error'));

    await expect(carga).rejects.toThrow('turnstile');
    expect(guion()).toBeNull();
  });

  it('pide al servidor la clave pública, o null si no está activado', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const claves: (string | null)[] = [];
    const servicio = TestBed.inject(AuthService);

    servicio.claveTurnstile().subscribe((c) => claves.push(c));
    http.expectOne((r) => r.url.endsWith('/reto')).flush({ turnstile: 'publica' });
    servicio.claveTurnstile().subscribe((c) => claves.push(c));
    http.expectOne((r) => r.url.endsWith('/reto')).flush({});

    expect(claves).toEqual(['publica', null]);
  });
});
