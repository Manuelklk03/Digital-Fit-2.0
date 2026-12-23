import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { I18nService } from '../../i18n/i18n.service';
import { HistorialEntrenamiento } from '../../models/entrenamiento';
import { MiSitio } from '../../models/mis-sitio';
import { EstadisticaUsuario } from '../../models/progreso';
import { DashboardComponent } from './dashboard';
import { AuthService } from '../../services/auth-service';

const DATOS: EstadisticaUsuario = {
  entrenamientosRealizados: 12,
  minutosEntrenados: 540,
  promedioMinutosEntrenamiento: 45,
  centrosPrivadosVisitados: 2,
  lugaresPublicosVisitados: 3,
  entrenamientoMasRealizado: 'Fuerza total',
};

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

const SITIO = { id: 3, nombre: 'Parque del Turia', estado: 'FAVORITO' } as MiSitio;

interface Sesion {
  entrenos?: HistorialEntrenamiento[];
  sitios?: MiSitio[];
  /** Total de sitios guardados que informa la API; por defecto, los de la lista. */
  total?: number;
  falloEntrenos?: boolean;
  falloSitios?: boolean;
}

function pagina<T>(content: T[], total = content.length) {
  return { content, page: 0, size: 100, totalElements: total, totalPages: 1 };
}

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
    http.verify();
  });

  const actividad = () =>
    fixture.nativeElement.querySelector('.dashboard-actividad') as HTMLElement;
  const bloques = () =>
    Array.from(fixture.nativeElement.querySelectorAll('.hoy-bloque') as NodeListOf<HTMLElement>);
  const peticion = (url: string) => http.expectOne((req) => req.url === url);

  /** Inicia sesión como USER «ana» y responde a las consultas de historial y sitios. */
  function iniciarSesionComoAna(sesion: Sesion = {}): void {
    const sitios = sesion.sitios ?? [];
    TestBed.inject(AuthService).me().subscribe();
    http
      .expectOne('/api/auth/me')
      .flush({ username: 'ana', email: 'ana@example.test', rol: 'USER' });
    fixture.detectChanges();

    const errorHttp = { status: 500, statusText: 'Error' };
    const respuestaSitios = peticion('/api/mis-sitios');
    if (sesion.falloSitios) respuestaSitios.flush(null, errorHttp);
    else respuestaSitios.flush(pagina(sitios, sesion.total ?? sitios.length));
    const respuestaEntrenos = peticion('/api/entrenamientos/mi-historial');
    if (sesion.falloEntrenos) respuestaEntrenos.flush(null, errorHttp);
    else respuestaEntrenos.flush(pagina(sesion.entrenos ?? []));
    fixture.detectChanges();
  }

  const enlaces = () =>
    Array.from(
      fixture.nativeElement.querySelectorAll('main a') as NodeListOf<HTMLAnchorElement>,
    ).map((enlace) => enlace.getAttribute('href'));

  it('muestra carga y después las tres cifras reales', () => {
    expect(actividad().textContent).toContain('Cargando tu actividad');

    http.expectOne('/api/estadisticas').flush(DATOS);
    fixture.detectChanges();

    const cifras = Array.from(actividad().querySelectorAll('dd')).map((dd) =>
      dd.textContent?.trim(),
    );
    // Sin sesión no hay consulta de sitios: la tercera cifra queda sin dato.
    expect(cifras).toEqual(['12', '540', '—']);
    expect(actividad().textContent).toContain('La suma de todo lo que has apuntado');
    expect(actividad().textContent).not.toContain('esta semana');
  });

  it('muestra ceros reales, no un mensaje de vacío, cuando no hay entrenamientos', () => {
    http.expectOne('/api/estadisticas').flush({ ...DATOS, entrenamientosRealizados: 0 });
    fixture.detectChanges();

    expect(actividad().querySelector('dd')?.textContent?.trim()).toBe('0');
    expect(actividad().querySelector('[role="alert"]')).toBeNull();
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
    iniciarSesionComoAna({ sitios: [SITIO] });

    const rutas = enlaces();
    for (const ruta of ['/entrenar', '/explorar', '/estadisticas']) {
      expect(rutas).toContain(ruta);
    }

    i18n.cambiarIdioma('en');
    fixture.detectChanges();
    expect(actividad().textContent).toContain('Your activity');
    expect(actividad().textContent).toContain('Workouts completed');
  });

  it('sin sesión no pide listas ni propone una acción principal', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    fixture.detectChanges();

    expect(bloques().length).toBe(0);
    expect(fixture.nativeElement.querySelector('.hoy-acciones')).toBeNull();
  });

  it('saluda por el nombre y propone registrar el primer entreno si no hay ninguno', () => {
    http.expectOne('/api/estadisticas').flush({ ...DATOS, entrenamientosRealizados: 0 });
    iniciarSesionComoAna();

    const titulo = fixture.nativeElement.querySelector('h1') as HTMLElement;
    expect(titulo.textContent).toMatch(/^(Buenos días|Buenas tardes|Buenas noches), ana$/);
    const principal = fixture.nativeElement.querySelector('.hoy-acciones a') as HTMLAnchorElement;
    expect(principal.textContent).toContain('Registrar tu primer entreno');
    expect(principal.getAttribute('href')).toBe('/entrenar');
  });

  it('propone buscar un sitio cuando ya hay entrenos pero ningún sitio guardado', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    iniciarSesionComoAna({ entrenos: [ENTRENO], sitios: [] });

    const principal = fixture.nativeElement.querySelector('.hoy-acciones a') as HTMLAnchorElement;
    expect(principal.textContent).toContain('Buscar un sitio donde entrenar');
    expect(principal.getAttribute('href')).toBe('/explorar');
  });

  it('propone registrar un entreno cuando ya hay entrenos y sitios', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    iniciarSesionComoAna({ entrenos: [ENTRENO], sitios: [SITIO] });

    const principal = fixture.nativeElement.querySelector('.hoy-acciones a') as HTMLAnchorElement;
    expect(principal.textContent).toContain('Registrar un entreno');
    expect(principal.getAttribute('href')).toBe('/entrenar');
  });

  it('lista los últimos entrenos y sitios en bloques desplegables con enlaces', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    iniciarSesionComoAna({ entrenos: [ENTRENO], sitios: [SITIO], total: 5 });

    expect(bloques().map((bloque) => bloque.hasAttribute('open'))).toEqual([true, true]);
    const [entrenos, sitios] = bloques();
    expect(entrenos.textContent).toContain('Fuerza total');
    expect(entrenos.textContent).toContain('45 min');
    expect(sitios.textContent).toContain('Parque del Turia');
    expect(sitios.textContent).toContain(i18n.t().misSitios.vista.favorito);
    // La cifra de sitios usa el total de la API, no el largo de la lista mostrada.
    expect(actividad().querySelectorAll('dd')[2].textContent?.trim()).toBe('5');

    const rutas = enlaces();
    expect(rutas).toContain('/historial-entrenamientos/7');
    expect(rutas).toContain('/historial-entrenamientos');
    expect(rutas).toContain('/mis-sitios');
  });

  it('enseña un estado vacío con texto propio en cada lista', () => {
    http.expectOne('/api/estadisticas').flush({ ...DATOS, entrenamientosRealizados: 0 });
    iniciarSesionComoAna();

    const [entrenos, sitios] = bloques();
    expect(entrenos.textContent).toContain('Aún no has registrado ningún entreno.');
    expect(sitios.textContent).toContain('Aún no has guardado ningún sitio.');
    expect(entrenos.querySelector('.df-nicho')).not.toBeNull();
  });

  it('permite reintentar una lista que falla sin afectar a la otra', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    iniciarSesionComoAna({ falloEntrenos: true, sitios: [SITIO] });

    const [entrenos, sitios] = bloques();
    expect(entrenos.querySelector('[role="alert"]')).not.toBeNull();
    expect(sitios.textContent).toContain('Parque del Turia');

    (entrenos.querySelector('button') as HTMLButtonElement).click();
    peticion('/api/entrenamientos/mi-historial').flush(pagina([ENTRENO]));
    fixture.detectChanges();

    expect(bloques()[0].querySelector('[role="alert"]')).toBeNull();
    expect(bloques()[0].textContent).toContain('Fuerza total');
  });

  it('muestra el error de sitios, deja la cifra sin dato y permite reintentar', () => {
    http.expectOne('/api/estadisticas').flush(DATOS);
    iniciarSesionComoAna({ falloSitios: true, entrenos: [ENTRENO] });

    expect(actividad().querySelectorAll('dd')[2].textContent?.trim()).toBe('—');
    (bloques()[1].querySelector('button') as HTMLButtonElement).click();
    peticion('/api/mis-sitios').flush(pagina([SITIO]));
    fixture.detectChanges();

    expect(bloques()[1].textContent).toContain('Parque del Turia');
    expect(actividad().querySelectorAll('dd')[2].textContent?.trim()).toBe('1');
  });
});
