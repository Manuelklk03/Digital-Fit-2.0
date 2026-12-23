import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { InicioComponent } from './inicio';
import { AuthService } from '../../services/auth-service';

describe('InicioComponent', () => {
  let component: InicioComponent;
  let fixture: ComponentFixture<InicioComponent>;
  let authServiceSpy: any;

  beforeEach(async () => {
    // Mock de window.matchMedia para entorno de test JSDOM
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    authServiceSpy = {
      usuario$: of({ username: 'atletatest', rol: 'USER' }),
      me: () => of({ username: 'atletatest', rol: 'USER' }),
      logout: () => of(null),
    };

    await TestBed.configureTestingModule({
      imports: [InicioComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(InicioComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('debe crearse correctamente y resolver usuario autenticado', () => {
    expect(component).toBeTruthy();
    expect(component.usuarioActual()).toEqual({ username: 'atletatest', rol: 'USER' });
    expect(component.esAdmin()).toBe(false);
  });

  it('debe manejar error de autenticacion manteniendo la portada publica', () => {
    authServiceSpy.me = () => throwError(() => new Error('401'));
    component.ngOnInit();
    expect(component.usuarioActual()).toBeNull();
  });

  it('debe detectar rol de administrador correctamente', () => {
    component.usuarioActual.set({ username: 'adminmaster', rol: 'ADMIN' });
    expect(component.esAdmin()).toBe(true);
  });

  it('debe ejecutar ngAfterViewInit e inicializar animaciones GSAP', async () => {
    await component.ngAfterViewInit();
    expect(window.matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
  });

  it('debe respetar prefers-reduced-motion sin animar si el usuario lo solicita', async () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: true, // Movimiento reducido activado
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    await component.ngAfterViewInit();
    expect(window.matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
  });
});
