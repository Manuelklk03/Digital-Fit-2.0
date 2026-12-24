import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AvisoCookiesComponent } from './aviso-cookies';

describe('AvisoCookiesComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('se muestra hasta que se cierra y no vuelve a salir', () => {
    const fixture = TestBed.createComponent(AvisoCookiesComponent);
    fixture.detectChanges();
    const aviso = () => fixture.nativeElement.querySelector('.aviso-cookies') as HTMLElement | null;
    expect(aviso()?.textContent).toContain('cookies');

    aviso()?.querySelector('button')?.click();
    fixture.detectChanges();
    expect(aviso()).toBeNull();

    const otra = TestBed.createComponent(AvisoCookiesComponent);
    otra.detectChanges();
    expect(otra.nativeElement.querySelector('.aviso-cookies')).toBeNull();
  });

  it('espera a que termine la entrada', () => {
    const fixture = TestBed.createComponent(AvisoCookiesComponent);
    fixture.componentInstance.entrada.activa.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.aviso-cookies')).toBeNull();

    fixture.componentInstance.entrada.terminar();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.aviso-cookies')).not.toBeNull();
  });
});
