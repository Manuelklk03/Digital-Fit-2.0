import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PrivacidadComponent } from './privacidad';
import { TEXTOS_PRIVACIDAD } from '../../i18n/privacidad';

describe('PrivacidadComponent', () => {
  it('explica los datos, el envío de la ubicación y el contacto', () => {
    localStorage.removeItem('digitalfit_lang');
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(PrivacidadComponent);
    fixture.detectChanges();

    const texto = fixture.nativeElement.querySelector('main').textContent as string;
    expect(texto).toContain('routing.openstreetmap.de');
    expect(texto).toContain('borrar tu cuenta');
    expect(texto).toContain('aepd.es');
    expect(fixture.nativeElement.querySelectorAll('main section')).toHaveLength(
      TEXTOS_PRIVACIDAD.es.secciones.length,
    );
  });
});
