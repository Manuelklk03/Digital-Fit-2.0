import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FichaDetalleComponent } from './ficha-detalle';

describe('FichaDetalleComponent', () => {
  let fixture: ComponentFixture<FichaDetalleComponent>;
  let ficha: FichaDetalleComponent;
  let http: HttpTestingController;
  let trazados: ([number, number][] | null)[];

  const conUbicacion = (concedida: boolean) =>
    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (si: PositionCallback, no: PositionErrorCallback) =>
          concedida
            ? si({ coords: { latitude: 39.4, longitude: -0.3 } } as GeolocationPosition)
            : no({} as GeolocationPositionError),
      },
    });

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(FichaDetalleComponent);
    ficha = fixture.componentInstance;
    fixture.componentRef.setInput('sitio', {
      direccion: 'Calle Colón 1',
      latitud: 39.5,
      longitud: -0.4,
      precioMensual: 0,
      horario: '24 h',
      equipamiento: 'barras',
    });
    http = TestBed.inject(HttpTestingController);
    trazados = [];
    ficha.trazado.subscribe((t) => trazados.push(t));
    fixture.detectChanges();
  });

  afterEach(() => vi.unstubAllGlobals());

  const texto = () => {
    fixture.detectChanges();
    return fixture.nativeElement.textContent as string;
  };

  it('enseña solo los datos que hay y el botón para llegar', () => {
    expect(texto()).not.toContain('Teléfono');
    expect(texto()).not.toContain('No indicado');
    expect(texto()).toContain('Gratis');
    const llegar = fixture.nativeElement.querySelector('a.llegar') as HTMLAnchorElement;
    expect(llegar.href).toContain('destination=39.5,-0.4');
  });

  it('calcula la ruta desde la ubicación, la manda al mapa y la quita', () => {
    conUbicacion(true);
    ficha.comoLlegar('bike');
    http
      .expectOne((p) => p.url.includes('/routed-bike/route/v1/driving/-0.3,39.4;-0.4,39.5'))
      .flush({
        routes: [{ distance: 1500, duration: 240, geometry: { coordinates: [[-0.3, 39.4]] } }],
      });

    expect(texto()).toContain('1.5 km · 4 min');
    expect(trazados).toEqual([[[39.4, -0.3]]]);

    ficha.quitarRuta();
    expect(trazados.at(-1)).toBeNull();
  });

  it('avisa si no hay permiso de ubicación', () => {
    conUbicacion(false);
    ficha.comoLlegar('foot');
    expect(texto()).toContain('Activa la ubicación');
  });

  it('avisa si el servicio no devuelve ruta', () => {
    conUbicacion(true);
    ficha.comoLlegar('car');
    http.expectOne((p) => p.url.includes('/routed-car/')).flush({ routes: [] });
    expect(texto()).toContain('No se ha podido calcular');
  });
});
