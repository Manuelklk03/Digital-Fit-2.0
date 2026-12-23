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
});
