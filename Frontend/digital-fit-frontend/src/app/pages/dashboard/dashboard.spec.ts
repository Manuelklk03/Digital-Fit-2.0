import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { I18nService } from '../../i18n/i18n.service';
import { EstadisticaUsuario } from '../../models/progreso';
import { DashboardComponent } from './dashboard';
import { AuthService } from '../../services/auth-service';
import { GuiaInicialService } from '../../services/guia-inicial.service';

const DATOS: EstadisticaUsuario = {
  entrenamientosRealizados: 12,
  minutosEntrenados: 540,
  promedioMinutosEntrenamiento: 45,
  centrosPrivadosVisitados: 2,
  lugaresPublicosVisitados: 3,
  entrenamientoMasRealizado: 'Fuerza total',
};

describe('DashboardComponent', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let http: HttpTestingController;
  let i18n: I18nService;

  beforeEach(async () => {
    localStorage.removeItem('digitalfit_lang');
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    i18n = TestBed.inject(I18nService);
    i18n.cambiarIdioma('es');
    fixture = TestBed.createComponent(DashboardComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/auth/me').flush(null, { status: 401, statusText: 'Unauthorized' });
  });

  afterEach(() => {
    localStorage.removeItem('digitalfit_lang');
    localStorage.removeItem('digitalfit_guia_inicial_v1:ana');
    localStorage.removeItem('digitalfit_guia_progreso_v1:ana');
    http.verify();
  });

  const actividad = () =>
    fixture.nativeElement.querySelector('.dashboard-actividad') as HTMLElement;

  /** Inicia sesión como USER «ana» y responde a la consulta de sitios guardados. */
  function iniciarSesionComoAna(sitiosGuardados: number): void {
    TestBed.inject(AuthService).me().subscribe();
    http
      .expectOne('/api/auth/me')
      .flush({ username: 'ana', email: 'ana@example.test', rol: 'USER' });
    fixture.detectChanges();
    http
      .expectOne((req) => req.url === '/api/mis-sitios')
      .flush({ content: [], page: 0, size: 100, totalElements: sitiosGuardados, totalPages: 1 });
    fixture.detectChanges();
  }

  const estadoDePasos = () =>
    Array.from(fixture.nativeElement.querySelectorAll('.guia-paso') as NodeListOf<HTMLElement>).map(
      (paso) => paso.querySelector('.guia-paso-estado')?.textContent?.trim(),
    );

  it('muestra carga y después los totales reales del historial', () => {
    expect(actividad().textContent).toContain('Cargando tu actividad');

    http.expectOne('/api/estadisticas').flush(DATOS);
    fixture.detectChanges();

    expect(actividad().querySelectorAll('dd').length).toBe(2);
    expect(actividad().textContent).toContain('12');
    expect(actividad().textContent).toContain('540');
    expect(actividad().textContent).toContain('Totales de tu historial');
    expect(actividad().textContent).not.toContain('esta semana');
  });

  it('muestra un estado vacío cuando no hay entrenamientos', () => {
    http.expectOne('/api/estadisticas').flush({ ...DATOS, entrenamientosRealizados: 0 });
    fixture.detectChanges();

    expect(actividad().textContent).toContain('Todavía no tienes entrenamientos registrados');
    expect(actividad().querySelector('dl')).toBeNull();
  });

  it('permite reintentar tras un error de la API', () => {
    http.expectOne('/api/estadisticas').flush(null, { status: 500, statusText: 'Error' });
    fixture.detectChanges();

    expect(actividad().querySelector('[role="alert"]')).not.toBeNull();
    (actividad().querySelector('button') as HTMLButtonElement).click();
    http.expectOne('/api/estadisticas').flush(DATOS);
    fixture.detectChanges();

    expect(actividad().textContent).toContain('540');
  });

  it('usa rutas funcionales y cambia los textos al seleccionar otro idioma', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    fixture.detectChanges();

    const enlaces = Array.from(
      fixture.nativeElement.querySelectorAll('main a') as NodeListOf<HTMLAnchorElement>,
    );
    expect(enlaces.some((enlace) => enlace.getAttribute('href') === '/entrenar')).toBe(true);
    expect(enlaces.some((enlace) => enlace.getAttribute('href') === '/progreso')).toBe(true);
    expect(enlaces.some((enlace) => enlace.getAttribute('href') === '/mis-entrenamientos')).toBe(
      true,
    );
    expect(
      enlaces.some((enlace) => enlace.getAttribute('href') === '/historial-entrenamientos'),
    ).toBe(true);

    i18n.cambiarIdioma('en');
    fixture.detectChanges();
    expect(actividad().textContent).toContain('Your activity');
    expect(actividad().textContent).toContain('Workouts completed');
  });

  it('muestra la guía opcional a USER y permite omitirla y recuperarla', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    iniciarSesionComoAna(0);

    const guia = fixture.nativeElement.querySelector('.dashboard-guia') as HTMLElement;
    const boton = guia.querySelector('button') as HTMLButtonElement;
    const contenido = guia.querySelector('#dashboard-guia-contenido') as HTMLElement;
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    expect(contenido.hidden).toBe(false);
    expect(Array.from(contenido.querySelectorAll('a')).map((a) => a.getAttribute('href'))).toEqual([
      '/explorar',
      '/entrenar',
      '/progreso',
    ]);

    boton.click();
    fixture.detectChanges();
    expect(contenido.hidden).toBe(true);
    expect(boton.getAttribute('aria-expanded')).toBe('false');

    boton.click();
    fixture.detectChanges();
    expect(contenido.hidden).toBe(false);
    expect(boton.getAttribute('aria-expanded')).toBe('true');
  });

  it('tacha cada paso de la guía con datos reales y muestra el avance', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    iniciarSesionComoAna(0);

    // Con 12 entrenos hecho el segundo paso; sin sitios guardados ni Progreso abierto, quedan dos pendientes.
    expect(estadoDePasos()).toEqual(['Pendiente', 'Hecho', 'Pendiente']);
    expect(
      fixture.nativeElement.querySelector('.dashboard-guia-avance span').textContent,
    ).toContain('1 de 3 pasos');
    expect(fixture.nativeElement.querySelector('.dashboard-guia-completada')).toBeNull();
  });

  it('avisa cuando se completan los tres pasos', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    iniciarSesionComoAna(2);
    TestBed.inject(GuiaInicialService).marcarProgresoVisto('ana');
    fixture.detectChanges();

    expect(estadoDePasos()).toEqual(['Hecho', 'Hecho', 'Hecho']);
    const completada = fixture.nativeElement.querySelector(
      '.dashboard-guia-completada',
    ) as HTMLElement;
    expect(completada.textContent).toContain('tres pasos');
    expect(
      (fixture.nativeElement.querySelector('.dashboard-guia progress') as HTMLProgressElement)
        .value,
    ).toBe(3);
  });
});
