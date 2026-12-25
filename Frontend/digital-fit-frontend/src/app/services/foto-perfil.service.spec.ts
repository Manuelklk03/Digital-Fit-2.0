import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FotoPerfilService } from './foto-perfil.service';

describe('FotoPerfilService', () => {
  let servicio: FotoPerfilService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(FotoPerfilService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('lee, guarda y quita la foto', () => {
    servicio.leer().subscribe();
    http.expectOne({ method: 'GET', url: '/api/cuenta/foto' }).flush({ foto: null });
    servicio.guardar('data:image/jpeg;base64,AAAA').subscribe();
    http.expectOne({ method: 'PUT', url: '/api/cuenta/foto' }).flush(null);
    servicio.quitar().subscribe();
    http.expectOne({ method: 'DELETE', url: '/api/cuenta/foto' }).flush(null);
    http.verify();
  });

  it('recorta al centro y reduce a 256 px', async () => {
    const drawImage = vi.fn();
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', () => Promise.resolve({ width: 1600, height: 900, close }));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage } as never);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,BB');

    await expect(servicio.reducir(new File([], 'f.png'))).resolves.toBe(
      'data:image/jpeg;base64,BB',
    );
    expect(drawImage.mock.calls[0].slice(1)).toEqual([350, 0, 900, 900, 0, 0, 256, 256]);
    expect(close).toHaveBeenCalled();
  });
});
