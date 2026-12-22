import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { EstadisticasComponent } from './estadisticas';

const DATOS = {
  entrenamientosRealizados: 12,
  minutosEntrenados: 540,
  promedioMinutosEntrenamiento: 45,
  centrosPrivadosVisitados: 2,
  lugaresPublicosVisitados: 3,
  entrenamientoMasRealizado: 'Fuerza total',
};

describe('EstadisticasComponent', () => {
  let fixture: ComponentFixture<EstadisticasComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EstadisticasComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(EstadisticasComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  const texto = () => fixture.nativeElement.textContent as string;
  const historial = () => http.expectOne((r) => r.url === '/api/entrenamientos/mi-historial');
  const sesion = (id: number, entrenamiento: string, fecha: string) => ({
    id,
    entrenamiento,
    fecha,
    duracionEnMinutos: 30,
  });

  it('cuenta los días de la semana y ordena las tres rutinas más repetidas', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    historial().flush({
      content: [
        sesion(1, 'Movilidad', '2026-12-07 10:00:00'),
        sesion(2, 'Fuerza', '2026-12-14 10:00:00'),
        sesion(3, 'Fuerza', '2026-12-13 10:00:00'),
        sesion(4, 'Carrera', '2026-12-09 10:00:00'),
        sesion(5, 'Yoga', '2026-12-09 12:00:00'),
        { ...sesion(6, 'Movilidad', '2026-12-09 13:00:00'), tipoEntrenamiento: 'PROPIO' },
      ],
    });
    fixture.detectChanges();
    const c = fixture.componentInstance;
    expect(c.semana().map((d) => d.total)).toEqual([2, 0, 3, 0, 0, 0, 1]);
    expect(c.repetidos().map((r) => r.nombre)).toEqual(['Fuerza', 'Carrera', 'Movilidad']);
    expect(texto()).toContain('tus últimas 6 sesiones');
  });

  it('si falla el historial mantiene los totales y deja reintentar', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    historial().flush(null, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(texto()).toContain('540');
    expect(texto()).toContain('Fuerza total');
    fixture.nativeElement.querySelector('.estado-error button').click();
    historial().flush({ content: [] });
  });

  it('muestra las cifras del usuario', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.kpi').length).toBe(5);
    expect(texto()).toContain('540');
    expect(texto()).toContain('Fuerza total');
  });

  it('trata "N/A" como sin datos', () => {
    http.expectOne('/api/estadisticas').flush({ ...DATOS, entrenamientoMasRealizado: 'N/A' });
    fixture.detectChanges();
    expect(texto()).toContain('Aún sin datos');
  });

  it('sin sesiones invita a ir al historial', () => {
    http.expectOne('/api/estadisticas').flush({ ...DATOS, entrenamientosRealizados: 0 });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.kpi')).toBeNull();
    expect(texto()).toContain('Ir al historial');
  });

  it('muestra el error y reintenta', () => {
    http.expectOne('/api/estadisticas').flush(null, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(texto()).toContain('No se pudieron cargar las estadísticas.');
    fixture.nativeElement.querySelector('.estado-error button').click();
    http.expectOne('/api/estadisticas').flush(DATOS);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.kpi').length).toBe(5);
  });
});
