import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

import { ExplorarComponent } from './explorar';
import { PrivadosService } from '../../services/centros/privados-service';
import { PublicosService } from '../../services/publicos/publicos-service';
import { I18nService } from '../../i18n/i18n.service';
import { ExplorarEstadoService } from '../../services/explorar-estado';
import { MisSitiosService } from '../../services/mis-sitios/mis-sitios-service';
import { MiSitio } from '../../models/mis-sitio';

describe('ExplorarComponent', () => {
  let component: ExplorarComponent;
  let fixture: ComponentFixture<ExplorarComponent>;

  const mockPrivados = [
    {
      id: 1,
      nombre: 'Gym Test Privado',
      direccion: 'Calle Test 1, Valencia',
      latitud: 39.469,
      longitud: -0.376,
      precioMensual: 40,
    },
  ];

  const mockPublicos = [
    {
      id: 2,
      nombre: 'Calistenia Test',
      tipo: 'CALISTENIA',
      direccion: 'Parque Test, Valencia',
      latitud: 39.471,
      longitud: -0.372,
    },
  ];

  beforeEach(async () => {
    const fakePrivadosService = {
      getCentrosPrivados: () => of(mockPrivados),
    };
    const fakePublicosService = {
      getLugaresPublicos: () => of(mockPublicos),
    };

    await TestBed.configureTestingModule({
      imports: [ExplorarComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: PrivadosService, useValue: fakePrivadosService },
        { provide: PublicosService, useValue: fakePublicosService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ExplorarComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => window.localStorage.removeItem('digitalfit_lang'));

  it('debe crearse correctamente y cargar lugares combinados', () => {
    expect(component).toBeTruthy();
    expect(component.lugares().length).toBe(2);
    expect(component.lugaresFiltrados().length).toBe(2);
  });

  it('debe filtrar correctamente por categoría', () => {
    component.cambiarCategoria('CALISTENIA');
    expect(component.categoriaFiltro()).toBe('CALISTENIA');
    expect(component.lugaresFiltrados().length).toBe(1);
    expect(component.lugaresFiltrados()[0].categoria).toBe('CALISTENIA');

    component.cambiarCategoria('GIMNASIO');
    expect(component.lugaresFiltrados().length).toBe(1);
    expect(component.lugaresFiltrados()[0].categoria).toBe('GIMNASIO');

    component.cambiarCategoria('TODOS');
    expect(component.lugaresFiltrados().length).toBe(2);
  });

  it('debe filtrar por una actividad que solo aparece en actividades[]', () => {
    const base = component.lugares()[0];
    component.lugares.set([
      { ...base, id: 10, categoria: 'POLIDEPORTIVO', actividades: ['POLIDEPORTIVO', 'PADEL'] },
      { ...base, id: 11, categoria: 'GIMNASIO', actividades: ['GIMNASIO'] },
    ]);

    component.cambiarCategoria('PADEL');

    expect(component.lugaresFiltrados().map((l) => l.id)).toEqual([10]);
  });

  it('solo ofrece skate y escalada si hay resultados con esa actividad', () => {
    expect(component.actividadesVisibles()).not.toContain('SKATE');
    expect(component.actividadesVisibles()).not.toContain('ESCALADA');
    expect(component.actividadesVisibles()).toContain('PING_PONG');

    const base = component.lugares()[0];
    component.lugares.set([{ ...base, categoria: 'OTRO', actividades: ['SKATE'] }]);

    expect(component.actividadesVisibles()).toContain('SKATE');
    expect(component.actividadesVisibles()).not.toContain('ESCALADA');
  });

  it('debe filtrar por texto de búsqueda', () => {
    component.textoBusqueda.set('Calistenia');
    expect(component.lugaresFiltrados().length).toBe(1);
    expect(component.lugaresFiltrados()[0].nombre).toContain('Calistenia');

    component.textoBusqueda.set('');
    expect(component.lugaresFiltrados().length).toBe(2);
  });

  it('debe calcular distancias geodésicas con fórmula Haversine', () => {
    // Distancia entre Valencia Centro (39.4699, -0.3763) y La Petxina (39.4729, -0.3895) ~ 1.2 km
    const dist = component.calcularDistanciaKm(39.4699, -0.3763, 39.4729, -0.3895);
    expect(dist).toBeGreaterThan(1.0);
    expect(dist).toBeLessThan(1.5);
  });

  it('debe seleccionar un lugar al hacer clic', () => {
    const lugar = component.lugares()[0];
    component.seleccionarLugar(lugar);
    expect(component.lugarSeleccionado()?.id).toBe(lugar.id);
  });

  it('debe permitir cambiar de radio y actualizar el filtro', () => {
    component.cambiarRadio(3);
    expect(component.radioFiltroKm()).toBe(3);
    component.cambiarRadio(10);
    expect(component.radioFiltroKm()).toBe(10);
  });

  it('no ofrece un radio mayor que el límite de 20 km del backend', () => {
    const opciones = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLOptionElement>(
        'select[aria-label="Filtrar por radio de distancia"] option',
      ),
    ).map((o) => Number(o.value.replace(/^\d+: /, '')));

    expect(opciones.length).toBeGreaterThan(0);
    expect(Math.max(...opciones)).toBe(20);
  });

  it('«Restablecer filtros» vuelve a un radio válido para el backend', () => {
    component.lugares.set([]);
    component.cambiarRadio(1);
    fixture.detectChanges();

    const boton = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button'),
    ).find((b) => b.textContent?.includes('Restablecer filtros'));
    boton?.click();

    expect(boton).toBeTruthy();
    expect(component.radioFiltroKm()).toBe(20);
  });

  it('debe retornar las clases y símbolos correctos para cada categoría', () => {
    expect(component.obtenerClaseIcono('GIMNASIO')).toBe('pin-gimnasio');
    expect(component.obtenerClaseIcono('CALISTENIA')).toBe('pin-calistenia');
    expect(component.obtenerClaseIcono('POLIDEPORTIVO')).toBe('pin-polideportivo');
    expect(component.obtenerClaseIcono('PISCINA')).toBe('pin-piscina');
    expect(component.obtenerClaseIcono('OTRO')).toBe('pin-neutral');

    expect(component.obtenerSimboloCategoria('GIMNASIO')).toBe('🏋️');
    expect(component.obtenerSimboloCategoria('CALISTENIA')).toBe('🤸');
    expect(component.obtenerSimboloCategoria('POLIDEPORTIVO')).toBe('🏟️');
    expect(component.obtenerSimboloCategoria('PISCINA')).toBe('🏊');
    expect(component.obtenerSimboloCategoria('OTRO')).toBe('📍');
  });

  it('debe reaccionar a buscarEnEstaZona recalculando distancias al centro', () => {
    component.buscarEnEstaZona();
    expect(component.mostrarBotonZona()).toBe(false);
  });

  it('debe usar fallback de datos de Valencia si los servicios están vacíos', () => {
    const fallback = component.obtenerLugaresBaseValencia();
    expect(fallback.length).toBeGreaterThan(0);
    expect(fallback.some((l) => l.categoria === 'CALISTENIA')).toBe(true);
  });

  it('debe gestionar la geolocalización cuando no está disponible o falla', () => {
    const originalGeo = navigator.geolocation;
    Object.defineProperty(navigator, 'geolocation', {
      value: undefined,
      configurable: true,
    });

    component.usarMiUbicacion();
    expect(component.mensajeError()).toContain('no soporta geolocalización');

    Object.defineProperty(navigator, 'geolocation', {
      value: originalGeo,
      configurable: true,
    });
  });

  it('debe actualizar ubicación y recalcular distancias cuando la geolocalización es exitosa', () => {
    const fakeGeolocation = {
      getCurrentPosition: (success: (pos: unknown) => void) => {
        success({
          coords: { latitude: 39.47, longitude: -0.37 },
        });
      },
    };
    Object.defineProperty(navigator, 'geolocation', {
      value: fakeGeolocation,
      configurable: true,
    });

    component.usarMiUbicacion();
    expect(component.ubicacionUsuario()).toEqual({ lat: 39.47, lng: -0.37 });
    expect(component.geolocalizando()).toBe(false);
  });

  it('debe registrar error cuando la geolocalización es denegada', () => {
    const fakeGeolocation = {
      getCurrentPosition: (_success: unknown, error: (err: unknown) => void) => {
        error({ message: 'User denied geolocation' });
      },
    };
    Object.defineProperty(navigator, 'geolocation', {
      value: fakeGeolocation,
      configurable: true,
    });

    component.usarMiUbicacion();
    expect(component.mensajeError()).toContain('No se pudo acceder a tu ubicación');
    expect(component.geolocalizando()).toBe(false);
  });

  it('debe mapear tipos públicos a categorías unificadas', () => {
    const compAny = component as unknown as {
      mapearTipoPublico: (tipo?: string) => string;
    };
    expect(compAny.mapearTipoPublico('PISCINA_MUNICIPAL')).toBe('PISCINA');
    expect(compAny.mapearTipoPublico('POLIDEPORTIVO')).toBe('POLIDEPORTIVO');
    expect(compAny.mapearTipoPublico('DESCONOCIDO')).toBe('OTRO');
    expect(compAny.mapearTipoPublico(undefined)).toBe('OTRO');
  });

  it('debe consultar lugares en el backend y actualizar la lista', () => {
    const mockLugaresBackend = [
      {
        osmId: 999,
        osmTipo: 'NODE',
        nombre: 'Gimnasio Backend OSM',
        categoria: 'GIMNASIO',
        tipoOrigen: 'OSM',
        direccion: 'Calle Test, Valencia',
        latitud: 39.469,
        longitud: -0.376,
        distanciaKm: 0.3,
      },
      {
        osmId: 999,
        osmTipo: 'WAY',
        nombre: 'Gimnasio Backend OSM',
        categoria: 'GIMNASIO',
        tipoOrigen: 'OSM',
        direccion: 'Otra ubicación',
        latitud: 39.47,
        longitud: -0.377,
      },
      {
        id: 4,
        nombre: 'Centro de la app',
        categoria: 'GIMNASIO',
        tipoOrigen: 'LOCAL_PRIVADO',
        direccion: 'Calle Colón 1',
        latitud: 39.47,
        longitud: -0.375,
        precioMensual: 0,
      },
    ];

    const httpTesting = TestBed.inject(HttpTestingController);
    component.buscarLugaresEnBackend(39.4699, -0.3763, 5, 'GIMNASIO');

    const req = httpTesting.expectOne((r) => r.url.includes('/api/explorar/lugares'));
    expect(req.request.method).toBe('GET');
    req.flush(mockLugaresBackend);

    expect(component.lugares().some((l) => l.nombre === 'Gimnasio Backend OSM')).toBe(true);
    const lugaresOsm = component.lugares().filter((l) => l.tipoOrigen === 'OSM');
    expect(lugaresOsm).toHaveLength(2);
    expect(component.claveLugar(lugaresOsm[0])).toBe('OSM:NODE:999');
    expect(component.claveLugar(lugaresOsm[1])).toBe('OSM:WAY:999');
    component.lugarSeleccionado.set(lugaresOsm[0]);
    expect(component.claveSeleccionada()).toBe('OSM:NODE:999');
    expect(component.claveSeleccionada()).not.toBe(component.claveLugar(lugaresOsm[1]));
    // El backend marca los sitios de la app como LOCAL_PRIVADO / LOCAL_PUBLICO.
    expect(component.lugares().find((l) => l.nombre === 'Centro de la app')?.tipoOrigen).toBe(
      'PRIVADO',
    );
    const i18n = TestBed.inject(I18nService);
    i18n.cambiarIdioma('es');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.tarjeta-lugar-item')).toHaveLength(3);
    expect(fixture.nativeElement.querySelectorAll('.tarjeta-seleccionada')).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('Precio no indicado');
    expect(fixture.nativeElement.textContent).toContain('Gratis');
    expect(fixture.nativeElement.textContent).not.toContain('Acceso público gratuito');
    for (const [idioma, precioDesconocido, gratis] of [
      ['ca', 'Preu no indicat', 'Gratuït'],
      ['en', 'Price not specified', 'Free'],
      ['fr', 'Prix non indiqué', 'Gratuit'],
    ] as const) {
      i18n.cambiarIdioma(idioma);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain(precioDesconocido);
      expect(fixture.nativeElement.textContent).toContain(gratis);
    }
  });

  it('debe diferenciar dos registros locales con el mismo ID y un OSM antiguo sin tipo', () => {
    const privado = component.lugares()[0];
    const publico = { ...privado, tipoOrigen: 'PUBLICO' as const };
    const osmAntiguo = { ...privado, tipoOrigen: 'OSM' as const, id: undefined, osmId: 123 };
    const otroOsmAntiguo = { ...osmAntiguo, osmId: 124 };

    expect(component.claveLugar(privado)).not.toBe(component.claveLugar(publico));
    expect(component.claveLugar(osmAntiguo)).toContain('OSM:');
    expect(component.claveLugar(osmAntiguo)).not.toBe(component.claveLugar(privado));
    expect(component.claveLugar(osmAntiguo)).not.toBe(component.claveLugar(otroOsmAntiguo));
  });

  it('debe mostrar texto OSM en el popup sin interpretarlo como HTML ni inventar un precio', () => {
    TestBed.inject(I18nService).cambiarIdioma('es');
    const lugar = component.lugares()[0];
    const nombre = '<img src=x onerror=alert(1)>';
    const direccion = '<script>alert(1)</script>';

    const popup = component.crearContenidoPopup({
      ...lugar,
      nombre,
      direccion,
      precioMensual: undefined,
    });

    expect(popup.querySelector('img')).toBeNull();
    expect(popup.querySelector('script')).toBeNull();
    expect(popup.textContent).toContain(nombre);
    expect(popup.textContent).toContain(direccion);
    expect(popup.textContent).toContain('Precio no indicado');
    expect(popup.textContent).not.toContain('Acceso libre');
  });

  it('debe distinguir precio cero de precio positivo en el popup', () => {
    TestBed.inject(I18nService).cambiarIdioma('es');
    const lugar = component.lugares()[0];

    expect(component.crearContenidoPopup({ ...lugar, precioMensual: 0 }).textContent).toContain(
      'Gratis',
    );
    expect(component.crearContenidoPopup({ ...lugar, precioMensual: 25 }).textContent).toContain(
      '25 €/mes',
    );
  });

  describe('recordar filtros y zona al volver', () => {
    it('guarda los filtros y la zona al salir', () => {
      component.cambiarCategoria('TENIS');
      component.cambiarRadio(10);
      component.textoBusqueda.set('norte');
      component.buscarLugaresEnBackend(39.5, -0.4, 10, 'TENIS');

      fixture.destroy();

      expect(TestBed.inject(ExplorarEstadoService).estado).toMatchObject({
        categoria: 'TENIS',
        radioKm: 10,
        texto: 'norte',
        zona: { lat: 39.5, lon: -0.4 },
      });
    });

    it('recupera los filtros guardados y vuelve a buscar la última zona', () => {
      TestBed.inject(ExplorarEstadoService).estado = {
        categoria: 'PADEL',
        radioKm: 3,
        texto: 'sur',
        zona: { lat: 39.6, lon: -0.5 },
        mapa: null,
      };
      const nuevo = TestBed.createComponent(ExplorarComponent);
      const buscar = vi.spyOn(nuevo.componentInstance, 'buscarLugaresEnBackend');

      nuevo.detectChanges();

      expect(nuevo.componentInstance.categoriaFiltro()).toBe('PADEL');
      expect(nuevo.componentInstance.radioFiltroKm()).toBe(3);
      expect(nuevo.componentInstance.textoBusqueda()).toBe('sur');
      expect(buscar).toHaveBeenCalledWith(39.6, -0.5, 3, 'PADEL');
    });
  });

  describe('guardar en «Mis sitios»', () => {
    const lugarOsm = {
      nombre: 'Pista OSM',
      categoria: 'OTRO' as const,
      tipoOrigen: 'OSM' as const,
      direccion: 'Calle Mayor 1',
      latitud: 39.47,
      longitud: -0.37,
      osmTipo: 'WAY' as const,
      osmId: 77,
    };

    it('solo permite guardar sitios de OSM con referencia completa', () => {
      expect(component.puedeGuardar(lugarOsm)).toBe(true);
      expect(component.puedeGuardar({ ...lugarOsm, osmTipo: undefined })).toBe(false);
      expect(component.puedeGuardar({ ...lugarOsm, tipoOrigen: 'PRIVADO' })).toBe(false);
    });

    it('marca el sitio como guardado y avisa cuando el servidor responde 201', () => {
      TestBed.inject(I18nService).cambiarIdioma('es');
      const servicio = TestBed.inject(MisSitiosService);
      const guardar = vi.spyOn(servicio, 'guardar').mockReturnValue(of({} as MiSitio));

      component.guardarLugar(lugarOsm);

      expect(guardar).toHaveBeenCalledWith({ osmTipo: 'WAY', osmId: 77, estado: 'FAVORITO' });
      expect(component.estaGuardado(lugarOsm)).toBe(true);
      expect(component.guardando()).toBeNull();
      expect(component.avisoGuardado()).toEqual({
        texto: 'Sitio guardado en «Mis sitios».',
        error: false,
      });
    });

    it('trata un 409 como ya guardado, sin error', () => {
      TestBed.inject(I18nService).cambiarIdioma('es');
      vi.spyOn(TestBed.inject(MisSitiosService), 'guardar').mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 409 })),
      );

      component.guardarLugar(lugarOsm);

      expect(component.estaGuardado(lugarOsm)).toBe(true);
      expect(component.avisoGuardado()?.error).toBe(false);
    });

    it('explica el límite con un 429 y no marca el sitio', () => {
      TestBed.inject(I18nService).cambiarIdioma('es');
      vi.spyOn(TestBed.inject(MisSitiosService), 'guardar').mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 429 })),
      );

      component.guardarLugar(lugarOsm);

      expect(component.estaGuardado(lugarOsm)).toBe(false);
      expect(component.guardando()).toBeNull();
      expect(component.avisoGuardado()?.error).toBe(true);
      expect(component.avisoGuardado()?.texto).toContain('Espera un momento');
    });

    it.each([
      [503, 'no responde'],
      [404, 'ya no existe'],
      [500, 'No se pudo guardar'],
    ])('con un %i muestra un aviso de error', (status, fragmento) => {
      TestBed.inject(I18nService).cambiarIdioma('es');
      vi.spyOn(TestBed.inject(MisSitiosService), 'guardar').mockReturnValue(
        throwError(() => new HttpErrorResponse({ status })),
      );

      component.guardarLugar(lugarOsm);

      expect(component.avisoGuardado()?.error).toBe(true);
      expect(component.avisoGuardado()?.texto).toContain(fragmento);
    });

    it('carga los sitios ya guardados y descarta los avisos sin verificar', () => {
      vi.spyOn(TestBed.inject(MisSitiosService), 'todos').mockReturnValue(
        of([
          { tipoReferencia: 'OSM', osmTipo: 'WAY', osmId: 77 },
          { tipoReferencia: 'AVISO_SIN_VERIFICAR', osmTipo: null, osmId: null },
        ] as MiSitio[]),
      );

      component.cargarGuardados();

      expect(component.estaGuardado(lugarOsm)).toBe(true);
      expect(component.guardados().size).toBe(1);
    });

    it('vacía los guardados si falla la carga', () => {
      vi.spyOn(TestBed.inject(MisSitiosService), 'todos').mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 500 })),
      );

      component.cargarGuardados();

      expect(component.guardados().size).toBe(0);
    });
  });
});
