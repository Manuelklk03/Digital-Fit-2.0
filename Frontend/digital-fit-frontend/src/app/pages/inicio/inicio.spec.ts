import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';

import { InicioComponent } from './inicio';
import { AuthService } from '../../services/auth-service';

describe('InicioComponent', () => {
  let fixture: ComponentFixture<InicioComponent>;
  let me: () => unknown;

  const enlaces = () =>
    [...(fixture.nativeElement as HTMLElement).querySelectorAll('.anim-hero-cta a')].map((a) =>
      a.getAttribute('href'),
    );

  const crear = () => {
    fixture = TestBed.createComponent(InicioComponent);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InicioComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: { usuario$: of(null), me: () => me(), logout: () => of(null) },
        },
      ],
    }).compileComponents();
  });

  it('a un visitante le ofrece crear cuenta o entrar', () => {
    me = () => throwError(() => new Error('401'));
    crear();
    expect(enlaces()).toEqual(['/register', '/login']);
    expect(fixture.nativeElement.querySelector('.cierre')).not.toBeNull();
  });

  it('con sesión lleva al espacio propio y no repite el registro', () => {
    me = () => of({ username: 'atleta', rol: 'USER' });
    crear();
    expect(enlaces()).toEqual(['/dashboard', '/explorar']);
    expect(fixture.nativeElement.textContent).toContain('atleta');
    expect(fixture.nativeElement.querySelector('.cierre')).toBeNull();
  });

  it('a un administrador le añade el acceso a crear administradores', () => {
    me = () => of({ username: 'jefe', rol: 'ADMIN' });
    crear();
    expect(enlaces()).toEqual(['/dashboard', '/admin/crear-admin']);
  });

  it('las estaciones que señala el recorrido siguen en su sitio', () => {
    me = () => throwError(() => new Error('401'));
    crear();
    const main = fixture.nativeElement.querySelector('main') as HTMLElement;
    expect(main.querySelector('.hero-section + section h2')).not.toBeNull();
    expect(main.querySelector('.hero-section + section + section h2')).not.toBeNull();
  });
});
