import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HistorialEntrenamiento } from '../../models/entrenamiento';
import { EstadisticaUsuario } from '../../models/progreso';
import { ProgresoComponent } from './progreso';

const DATOS: EstadisticaUsuario = {
  entrenamientosRealizados: 4,
  minutosEntrenados: 120,
  promedioMinutosEntrenamiento: 30.4,
  centrosPrivadosVisitados: 0,
  lugaresPublicosVisitados: 0,
  entrenamientoMasRealizado: 'Fuerza total',
};

const entreno = (id: number, nombre: string, minutos: number): HistorialEntrenamiento => ({
  id,
  entrenamiento: nombre,
  tipoEntrenamiento: null,
  ubicacion: null,
  tipoUbicacion: null,
  fecha: `2026-12-${String(10 + id).padStart(2, '0')} 18:30:00`,
  duracionEnMinutos: minutos,
  notas: null,
});

const pagina = (content: HistorialEntrenamiento[]) => ({
  content,
  page: 0,
  size: 12,
  totalElements: content.length,
  totalPages: 1,
});

describe('ProgresoComponent', () => {
  let fixture: ComponentFixture<ProgresoComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.removeItem('digitalfit_lang');
    await TestBed.configureTestingModule({
      imports: [ProgresoComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ProgresoComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/auth/me').flush(null, { status: 401, statusText: 'Unauthorized' });
  });

  afterEach(() => {
    localStorage.removeItem('digitalfit_lang');
    http.verify();
  });

  const main = () => fixture.nativeElement.querySelector('main') as HTMLElement;
  const historial = () => http.expectOne((r) => r.url === '/api/entrenamientos/mi-historial');
  const cifras = () =>
    Array.from(main().querySelectorAll('.progreso-cifras dd')).map((dd) => dd.textContent?.trim());

  it('muestra las cifras reales, con la media redondeada y el entreno más repetido', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    historial().flush(pagina([]));
    fixture.detectChanges();

    expect(cifras()).toEqual(['4', '120', '30 min', 'Fuerza total']);
  });

  it('omite la media y el entreno más repetido cuando el backend no los da', () => {
    http
      .expectOne('/api/estadisticas')
      .flush({ ...DATOS, promedioMinutosEntrenamiento: null, entrenamientoMasRealizado: 'N/A' });
    historial().flush(pagina([]));
    fixture.detectChanges();

    expect(cifras()).toEqual(['4', '120']);
  });

  it('ofrece registrar un entreno con enlace directo al formulario y ver el historial', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    historial().flush(pagina([]));
    fixture.detectChanges();

    const [principal, secundario] = Array.from(
      main().querySelectorAll('.vista-acciones a'),
    ) as HTMLAnchorElement[];
    expect(principal.getAttribute('href')).toBe('/historial-entrenamientos?nuevo=1');
    expect(principal.textContent).toContain('Registrar un entreno');
    expect(secundario.getAttribute('href')).toBe('/historial-entrenamientos');
  });

  it('dibuja una barra por sesión, proporcional a la más larga, con el dato en texto', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    historial().flush(pagina([entreno(3, 'Cardio', 60), entreno(2, 'Fuerza total', 30)]));
    fixture.detectChanges();

    const filas = Array.from(main().querySelectorAll('.progreso-barra')) as HTMLAnchorElement[];
    expect(filas.map((f) => f.getAttribute('href'))).toEqual([
      '/historial-entrenamientos/3',
      '/historial-entrenamientos/2',
    ]);
    expect(filas[0].textContent).toContain('Cardio');
    expect(filas[0].textContent).toContain('60 min');
    const anchos = filas.map(
      (f) => (f.querySelector('.progreso-barra-relleno') as HTMLElement).style.width,
    );
    expect(anchos).toEqual(['100%', '50%']);
    // La barra es decorativa: el lector de pantalla lee el texto.
    expect(filas[0].querySelector('.progreso-barra-pista')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
  });

  it('limita el gráfico a las ocho sesiones más recientes', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    historial().flush(
      pagina(Array.from({ length: 12 }, (_, i) => entreno(i + 1, `Sesión ${i + 1}`, 20 + i))),
    );
    fixture.detectChanges();

    expect(main().querySelectorAll('.progreso-barra').length).toBe(8);
  });

  it('enseña un vacío con estatua cuando no hay entrenos', () => {
    http.expectOne('/api/estadisticas').flush({ ...DATOS, entrenamientosRealizados: 0 });
    historial().flush(pagina([]));
    fixture.detectChanges();

    expect(main().querySelector('.progreso-barra')).toBeNull();
    expect(main().querySelector('.progreso-vacio')?.textContent).toContain('Registra un entreno');
    expect(main().querySelector('.progreso-vacio .df-nicho')).not.toBeNull();
    expect(main().textContent).toContain('Todavía no tienes entrenamientos registrados.');
  });

  it('permite reintentar el gráfico y las cifras de forma independiente', () => {
    http.expectOne('/api/estadisticas').flush(null, { status: 500, statusText: 'Error' });
    historial().flush(null, { status: 500, statusText: 'Error' });
    fixture.detectChanges();

    const alertas = Array.from(main().querySelectorAll('[role="alert"]')) as HTMLElement[];
    expect(alertas.length).toBe(2);

    (alertas[1].querySelector('button') as HTMLButtonElement).click();
    historial().flush(pagina([entreno(1, 'Cardio', 40)]));
    fixture.detectChanges();

    expect(main().querySelectorAll('[role="alert"]').length).toBe(1);
    expect(main().textContent).toContain('Cardio');

    (main().querySelector('[role="alert"] button') as HTMLButtonElement).click();
    http.expectOne('/api/estadisticas').flush(DATOS);
    fixture.detectChanges();
    expect(cifras()).toContain('120');
  });

  it('mantiene los enlaces al detalle existente', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    historial().flush(pagina([]));
    fixture.detectChanges();

    const rutas = Array.from(main().querySelectorAll('nav a')).map((a) => a.getAttribute('href'));
    expect(rutas).toEqual(['/historial-entrenamientos', '/estadisticas', '/valoraciones']);
  });
});
