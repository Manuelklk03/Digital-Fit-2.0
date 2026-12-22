import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HistorialEntrenamiento } from '../../models/entrenamiento';
import { EntrenarComponent } from './entrenar';

const ENTRENO = {
  id: 7,
  entrenamiento: 'Fuerza total',
  tipoEntrenamiento: null,
  ubicacion: null,
  tipoUbicacion: null,
  fecha: '2026-12-10 18:30:00',
  duracionEnMinutos: 45,
  notas: null,
} satisfies HistorialEntrenamiento;

const pagina = (content: HistorialEntrenamiento[]) => ({
  content,
  page: 0,
  size: 12,
  totalElements: content.length,
  totalPages: 1,
});

describe('EntrenarComponent', () => {
  let fixture: ComponentFixture<EntrenarComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.removeItem('digitalfit_lang');
    await TestBed.configureTestingModule({
      imports: [EntrenarComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(EntrenarComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/auth/me').flush(null, { status: 401, statusText: 'Unauthorized' });
  });

  afterEach(() => {
    localStorage.removeItem('digitalfit_lang');
    http.verify();
  });

  const main = () => fixture.nativeElement.querySelector('main') as HTMLElement;
  const peticion = () => http.expectOne((r) => r.url === '/api/entrenamientos/mi-historial');
  const rutas = () => Array.from(main().querySelectorAll('a')).map((a) => a.getAttribute('href'));

  it('ofrece registrar un entreno con enlace directo al formulario y enlaza a las tres vías', () => {
    peticion().flush(pagina([]));
    fixture.detectChanges();

    const principal = main().querySelector('.vista-acciones a') as HTMLAnchorElement;
    expect(principal.textContent).toContain('Registrar un entreno');
    expect(principal.getAttribute('href')).toBe('/historial-entrenamientos?nuevo=1');
    for (const ruta of ['/entrenamientos', '/mis-entrenamientos', '/entrenamientos-comunidad']) {
      expect(rutas()).toContain(ruta);
    }
    expect(main().textContent).not.toContain('EN VIVO');
  });

  it('muestra carga y después el último entreno con su fecha y duración', () => {
    expect(main().textContent).toContain('Cargando tu último entreno');

    peticion().flush(pagina([ENTRENO]));
    fixture.detectChanges();

    const ultimo = main().querySelector('.entrenar-fila') as HTMLAnchorElement;
    expect(ultimo.getAttribute('href')).toBe('/historial-entrenamientos/7');
    expect(ultimo.textContent).toContain('Fuerza total');
    expect(ultimo.textContent).toContain('45 min');
    expect(main().querySelector('.entrenar-repetir')?.getAttribute('href')).toBe(
      '/historial-entrenamientos?nuevo=1&repetir=Fuerza%20total',
    );
    expect(main().querySelector('.entrenar-vacio')).toBeNull();
  });

  it('enseña un estado vacío con estatua cuando no hay entrenos', () => {
    peticion().flush(pagina([]));
    fixture.detectChanges();

    expect(main().querySelector('.entrenar-fila')).toBeNull();
    expect(main().querySelector('.entrenar-vacio')?.textContent).toContain(
      'Aún no has registrado ningún entreno.',
    );
    expect(main().querySelector('.entrenar-vacio .df-nicho')).not.toBeNull();
  });

  it('avisa si falla la carga y permite reintentar', () => {
    peticion().flush(null, { status: 500, statusText: 'Error' });
    fixture.detectChanges();

    expect(main().querySelector('[role="alert"]')?.textContent).toContain(
      'No se pudo cargar tu último entreno.',
    );
    (main().querySelector('[role="alert"] button') as HTMLButtonElement).click();
    peticion().flush(pagina([ENTRENO]));
    fixture.detectChanges();

    expect(main().querySelector('[role="alert"]')).toBeNull();
    expect(main().textContent).toContain('Fuerza total');
  });
});
