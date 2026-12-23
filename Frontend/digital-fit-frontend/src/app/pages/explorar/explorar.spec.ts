import * as L from 'leaflet';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

import { ExplorarComponent, LugarDeportivo } from './explorar';
import { PrivadosService } from '../../services/centros/privados-service';
import { PublicosService } from '../../services/publicos/publicos-service';
import { I18nService } from '../../i18n/i18n.service';
import { ExplorarEstadoService } from '../../services/explorar-estado';
import { GeocodificacionService } from '../../services/geocodificacion/geocodificacion-service';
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
    // La búsqueda automática al entrar se descarta: cada test parte solo de los sitios propios.
    component['peticionBusqueda']?.unsubscribe();
    component['zonaBuscada'] = null;
    component.buscando.set(false);
    TestBed.inject(HttpTestingController).match(() => true);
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

  it('en la primera visita busca en el centro de València', () => {
    const nuevo = TestBed.createComponent(ExplorarComponent);
    const buscar = vi.spyOn(nuevo.componentInstance, 'buscarLugaresEnBackend');

    nuevo.detectChanges();

    expect(buscar).toHaveBeenCalledWith(39.4699, -0.3763, 5, 'TODOS');
  });

  it('ofrece siempre skate y escalada', () => {
    expect(component.actividadesVisibles).toContain('SKATE');
    expect(component.actividadesVisibles).toContain('ESCALADA');
  });

  it('al cambiar de filtro o de radio vuelve a preguntar al servidor por la zona buscada', () => {
    const http = TestBed.inject(HttpTestingController);
    component.buscarLugaresEnBackend(39.5, -0.4, 5, 'TODOS');
    component.cambiarCategoria('ESCALADA');
    component.cambiarRadio(20);

    const peticiones = http.match((r) => r.url === '/api/explorar/lugares');
    const ultima = peticiones.at(-1)!;
    expect(ultima.request.params.get('actividad')).toBe('ESCALADA');
    expect(ultima.request.params.get('radioKm')).toBe('20');
    // las anteriores se cancelan para que no pisen a la nueva
    expect(peticiones.slice(0, -1).every((p) => p.cancelled)).toBe(true);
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

  it('pide las teselas a OpenStreetMap, sin clave, y las atribuye', () => {
    fixture.detectChanges();
    const capas: L.TileLayer[] = [];
    component['map']?.eachLayer((capa) => {
      if (capa instanceof L.TileLayer) capas.push(capa);
    });

    expect(capas.length).toBe(1);
    expect(capas[0].getTileUrl({ x: 1, y: 2, z: 3 } as L.Coords)).toMatch(
      /^https:\/\/tile\.openstreetmap\.org\/\d+\/1\/2\.png$/,
    );
    expect(capas[0].options.attribution).toContain('OpenStreetMap');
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

    expect(component.obtenerSimboloCategoria('GIMNASIO')).toContain('<svg');
    expect(component.obtenerSimboloCategoria('CALISTENIA')).toContain('<svg');
    expect(component.obtenerSimboloCategoria('POLIDEPORTIVO')).toContain('<svg');
    expect(component.obtenerSimboloCategoria('PISCINA')).toContain('<svg');
    expect(component.obtenerSimboloCategoria('OTRO')).toContain('<svg');
  });

  it('debe reaccionar a buscarEnEstaZona recalculando distancias al centro', () => {
    component.buscarEnEstaZona();
    expect(component.mostrarBotonZona()).toBe(false);
  });

  it('debe gestionar la geolocalización cuando no está disponible o falla', () => {
    const originalGeo = navigator.geolocation;
    Object.defineProperty(navigator, 'geolocation', {
      value: undefined,
      configurable: true,
    });

    component.usarMiUbicacion();
    expect(component.errorUbicacion()).toBe('ubicacionNoSoportada');
    expect(component.mensajeErrorUbicacion()).toContain('no soporta geolocalización');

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

  it('distingue permiso de ubicación denegado de ubicación no disponible', () => {
    const originalGeo = navigator.geolocation;
    const simular = (error: { code?: number; message: string }) => {
      Object.defineProperty(navigator, 'geolocation', {
        value: {
          getCurrentPosition: (_ok: unknown, fallo: (err: unknown) => void) => fallo(error),
        },
        configurable: true,
      });
      component.usarMiUbicacion();
    };

    simular({ code: 1, message: 'User denied geolocation' });
    expect(component.errorUbicacion()).toBe('ubicacionDenegada');
    expect(component.mensajeErrorUbicacion()).toContain('denegado el permiso');
    expect(component.geolocalizando()).toBe(false);

    simular({ code: 2, message: 'Position unavailable' });
    expect(component.errorUbicacion()).toBe('ubicacionNoDisponible');

    simular({ code: 3, message: 'Timeout' });
    expect(component.errorUbicacion()).toBe('ubicacionNoDisponible');

    Object.defineProperty(navigator, 'geolocation', { value: originalGeo, configurable: true });
  });

  it('no pide la ubicación al entrar en Explorar', () => {
    const getCurrentPosition = vi.fn();
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    TestBed.createComponent(ExplorarComponent).detectChanges();
    expect(getCurrentPosition).not.toHaveBeenCalled();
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

  describe('buscar por dirección', () => {
    const resultado = {
      nombre: 'Colón',
      direccionCompleta: 'Calle Colón 10, Valencia',
      latitud: 39.47,
      longitud: -0.37,
      tipo: 'road',
    };

    it('rechaza un texto demasiado corto sin llamar al servicio', () => {
      const buscar = vi.spyOn(TestBed.inject(GeocodificacionService), 'buscar');
      component.direccionTexto.set('ab');

      component.buscarDireccion();

      expect(buscar).not.toHaveBeenCalled();
      expect(component.mensajeDireccion()).toContain('al menos 3');
    });

    it('lista los resultados válidos y descarta los de coordenadas inválidas', () => {
      TestBed.inject(I18nService).cambiarIdioma('es');
      vi.spyOn(TestBed.inject(GeocodificacionService), 'buscar').mockReturnValue(
        of([resultado, { ...resultado, latitud: Number.NaN }]),
      );
      component.direccionTexto.set('Calle Colón');

      component.buscarDireccion();

      expect(component.resultadosDireccion()).toEqual([resultado]);
      expect(component.mensajeDireccion()).toBeNull();
      expect(component.buscandoDireccion()).toBe(false);
    });

    it('avisa si no hay resultados o si falla la búsqueda', () => {
      TestBed.inject(I18nService).cambiarIdioma('es');
      const buscar = vi.spyOn(TestBed.inject(GeocodificacionService), 'buscar');
      component.direccionTexto.set('Calle Inexistente');

      buscar.mockReturnValue(of([]));
      component.buscarDireccion();
      expect(component.mensajeDireccion()).toContain('No se encontró');

      buscar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
      component.buscarDireccion();
      expect(component.mensajeDireccion()).toContain('No se pudo buscar');
      expect(component.buscandoDireccion()).toBe(false);
    });

    it('al elegir un resultado busca los sitios de esa zona', () => {
      const buscar = vi.spyOn(component, 'buscarLugaresEnBackend').mockReturnValue(undefined);
      component.resultadosDireccion.set([resultado]);

      component.elegirDireccion(resultado);

      expect(buscar).toHaveBeenCalledWith(39.47, -0.37, component.radioFiltroKm(), 'TODOS');
      expect(component.resultadosDireccion()).toEqual([]);
    });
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
        vista: 'mapa',
        scrollLista: 0,
      };
      const nuevo = TestBed.createComponent(ExplorarComponent);
      const buscar = vi.spyOn(nuevo.componentInstance, 'buscarLugaresEnBackend');

      nuevo.detectChanges();

      expect(nuevo.componentInstance.categoriaFiltro()).toBe('PADEL');
      expect(nuevo.componentInstance.radioFiltroKm()).toBe(3);
      expect(nuevo.componentInstance.textoBusqueda()).toBe('sur');
      expect(nuevo.componentInstance.vista()).toBe('mapa');
      expect(buscar).toHaveBeenCalledWith(39.6, -0.5, 3, 'PADEL');
    });

    it('guarda la vista activa y el desplazamiento de la lista al salir', () => {
      component.cambiarVista('mapa');
      component.listaTarjetas = {
        nativeElement: { clientHeight: 400, scrollTop: 240 },
      } as unknown as typeof component.listaTarjetas;

      fixture.destroy();

      expect(TestBed.inject(ExplorarEstadoService).estado).toMatchObject({
        vista: 'mapa',
        scrollLista: 240,
      });
    });

    it('si la lista está oculta al salir, conserva el desplazamiento que ya tenía', () => {
      component.cambiarVista('mapa');
      component.listaTarjetas = {
        nativeElement: { clientHeight: 0, scrollTop: 0 },
      } as unknown as typeof component.listaTarjetas;
      TestBed.inject(ExplorarEstadoService).estado.scrollLista = 90;
      const nuevo = TestBed.createComponent(ExplorarComponent);
      nuevo.componentInstance.listaTarjetas = component.listaTarjetas;

      nuevo.destroy();

      expect(TestBed.inject(ExplorarEstadoService).estado.scrollLista).toBe(90);
    });

    it('devuelve la lista a su punto una sola vez y solo cuando es visible', () => {
      TestBed.inject(ExplorarEstadoService).estado.scrollLista = 150;
      const nuevo = TestBed.createComponent(ExplorarComponent).componentInstance;
      const oculta = { clientHeight: 0, scrollTop: 0 };
      nuevo.listaTarjetas = { nativeElement: oculta } as unknown as typeof nuevo.listaTarjetas;

      nuevo.restaurarScroll();
      expect(oculta.scrollTop).toBe(0);

      const visible = { clientHeight: 500, scrollTop: 0 };
      nuevo.listaTarjetas = { nativeElement: visible } as unknown as typeof nuevo.listaTarjetas;
      nuevo.restaurarScroll();
      expect(visible.scrollTop).toBe(150);

      visible.scrollTop = 10;
      nuevo.restaurarScroll();
      expect(visible.scrollTop).toBe(10);
    });
  });

  describe('Lista | Mapa y ficha del sitio', () => {
    it('aparta y recupera la lista flotante', () => {
      const boton = fixture.nativeElement.querySelector('.boton-plegar') as HTMLButtonElement;
      boton.click();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.explorar-cuerpo.lista-plegada')).not.toBeNull();
      expect(boton.getAttribute('aria-expanded')).toBe('false');
    });
    const lugarFicha = () => ({ ...component.lugares()[0], distanciaKm: 0.4 });
    const cuerpo = () =>
      (fixture.nativeElement as HTMLElement).querySelector('.explorar-cuerpo') as HTMLElement;

    it('empieza en Lista y el selector marca la vista activa', () => {
      fixture.detectChanges();

      expect(component.vista()).toBe('lista');
      expect(cuerpo().classList).toContain('vista-lista');
      const botones = Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.boton-vista'),
      );
      expect(botones.map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
    });

    it('al pulsar Mapa cambia la vista y avisa de ello con aria-pressed', () => {
      fixture.detectChanges();
      const botones = Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.boton-vista'),
      );

      botones[1].click();
      fixture.detectChanges();

      expect(component.vista()).toBe('mapa');
      expect(cuerpo().classList).toContain('vista-mapa');
      expect(botones.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    });

    it('al volver a Lista devuelve el desplazamiento que tenía al irse', async () => {
      fixture.detectChanges();
      const lista = { clientHeight: 500, scrollTop: 200 };
      component.listaTarjetas = {
        nativeElement: lista,
      } as unknown as typeof component.listaTarjetas;

      component.cambiarVista('mapa');
      lista.scrollTop = 0;
      component.cambiarVista('lista');
      fixture.detectChanges();
      await fixture.whenStable();

      expect(lista.scrollTop).toBe(200);
    });

    it('detecta la vista móvil con el mismo punto de corte que el CSS', () => {
      const original = window.matchMedia;
      const matchMedia = vi.fn().mockReturnValue({ matches: true });
      window.matchMedia = matchMedia as unknown as typeof window.matchMedia;

      expect(component['esVistaMovil']()).toBe(true);
      expect(matchMedia).toHaveBeenCalledWith('(max-width: 840px)');

      matchMedia.mockReturnValue({ matches: false });
      expect(component['esVistaMovil']()).toBe(false);

      window.matchMedia = undefined as unknown as typeof window.matchMedia;
      expect(component['esVistaMovil']()).toBe(false);
      window.matchMedia = original;
    });

    it('en móvil, tocar un pin abre la ficha y cierra el popup repetido', () => {
      fixture.detectChanges();
      const original = window.matchMedia;
      window.matchMedia = vi
        .fn()
        .mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
      const capas = (component['markersLayer']?.getLayers() ?? []) as L.Marker[];
      expect(capas.length).toBeGreaterThan(0);
      const cerrar = vi.spyOn(capas[0], 'closePopup');

      capas[0].fire('click');

      expect(component.lugarSeleccionado()).not.toBeNull();
      expect(cerrar).toHaveBeenCalled();
      window.matchMedia = original;
    });
    it('«Ver en mapa» pasa a la vista Mapa y, al pintarse, selecciona el sitio', async () => {
      const lugar = lugarFicha();

      component.verEnMapa(lugar);
      expect(component.vista()).toBe('mapa');

      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.lugarSeleccionado()?.nombre).toBe(lugar.nombre);
    });

    it('la ficha solo aparece en la vista Mapa y se cierra con el botón', () => {
      component.lugarSeleccionado.set(lugarFicha());
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.ficha-sitio')).toBeNull();

      component.cambiarVista('mapa');
      fixture.detectChanges();
      const ficha = fixture.nativeElement.querySelector('.ficha-sitio') as HTMLElement;
      expect(ficha.textContent).toContain(lugarFicha().nombre);
      expect(ficha.textContent).toContain('0.4 km');

      (ficha.querySelector('.ficha-cerrar') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(component.lugarSeleccionado()).toBeNull();
      expect(fixture.nativeElement.querySelector('.ficha-sitio')).toBeNull();
    });

    it('Escape cierra la ficha, pero solo si se está en la vista Mapa', () => {
      component.lugarSeleccionado.set(lugarFicha());

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(component.lugarSeleccionado()).not.toBeNull();

      component.cambiarVista('mapa');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(component.lugarSeleccionado()).toBeNull();
    });

    it('la ficha ofrece «Guardar» con la misma plantilla que la tarjeta', () => {
      const lugarOsm: LugarDeportivo = {
        osmTipo: 'WAY',
        osmId: 5,
        nombre: 'Pista OSM',
        categoria: 'TENIS',
        tipoOrigen: 'OSM',
        direccion: 'Calle OSM',
        latitud: 39.47,
        longitud: -0.37,
      };
      component.lugares.set([lugarOsm]);
      component.lugarSeleccionado.set(lugarOsm);
      component.cambiarVista('mapa');
      fixture.detectChanges();

      const ficha = fixture.nativeElement.querySelector('.ficha-sitio') as HTMLElement;
      expect(ficha.textContent).toContain('Pista OSM');
      expect(ficha.textContent).toContain(TestBed.inject(I18nService).t().misSitios.iniciaSesion);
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

  describe('estados de la búsqueda', () => {
    let http: HttpTestingController;
    const buscar = () => component.buscarLugaresEnBackend(39.4699, -0.3763, 5);
    const peticion = () => http.expectOne((r) => r.url === '/api/explorar/lugares');
    const texto = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

    beforeEach(() => {
      http = TestBed.inject(HttpTestingController);
      TestBed.inject(I18nService).cambiarIdioma('es');
    });

    it('marca la búsqueda en curso y la termina al llegar la respuesta', () => {
      buscar();
      expect(component.buscando()).toBe(true);
      fixture.detectChanges();
      expect(texto()).toContain('Buscando sitios…');

      peticion().flush([]);

      expect(component.buscando()).toBe(false);
    });

    it('una zona sin resultados vacía la lista y lo dice, sin presentarlo como un error', () => {
      expect(component.lugares().length).toBeGreaterThan(0);
      buscar();
      peticion().flush([]);
      fixture.detectChanges();

      expect(component.lugares()).toEqual([]);
      expect(component.errorBusqueda()).toBeNull();
      expect(texto()).toContain('No hay sitios en esta zona');
      expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    });

    it.each([
      [503, 'errorProveedor', 'OpenStreetMap no responde'],
      [429, 'errorLimite', 'Demasiadas búsquedas seguidas'],
      [500, 'errorProveedor', 'OpenStreetMap no responde'],
    ])('un %i del servidor es un error («%s»), no «cero resultados»', (status, clave, frase) => {
      buscar();
      peticion().flush(null, { status, statusText: 'x' });
      fixture.detectChanges();

      expect(component.errorBusqueda()).toBe(clave);
      expect(component.lugares()).toEqual([]);
      expect(component.buscando()).toBe(false);
      expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(frase);
      expect(texto()).not.toContain('No hay sitios en esta zona');
      expect(texto()).toContain('Reintentar');
    });

    it('sin conexión con el servidor (estado 0) se explica como un fallo de red', () => {
      buscar();
      peticion().error(new ProgressEvent('error'));

      expect(component.errorBusqueda()).toBe('errorRed');
    });

    it('«Reintentar» repite la última zona con los filtros actuales y limpia el error', () => {
      component.cambiarCategoria('PADEL');
      component.buscarLugaresEnBackend(39.1, -0.2, 5, 'PADEL');
      peticion().flush(null, { status: 503, statusText: 'x' });
      fixture.detectChanges();

      const boton = Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button'),
      ).find((b) => b.textContent?.includes('Reintentar'));
      boton?.click();

      const segunda = peticion();
      expect(segunda.request.params.get('lat')).toBe('39.1');
      expect(segunda.request.params.get('actividad')).toBe('PADEL');
      segunda.flush([]);

      expect(component.errorBusqueda()).toBeNull();
    });
  });
});

describe('ExplorarComponent sin datos propios', () => {
  async function crear(privados: unknown, publicos: unknown) {
    await TestBed.configureTestingModule({
      imports: [ExplorarComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: PrivadosService, useValue: { getCentrosPrivados: () => privados } },
        { provide: PublicosService, useValue: { getLugaresPublicos: () => publicos } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ExplorarComponent);
    await fixture.whenStable();
    return fixture.componentInstance;
  }

  it('no inventa sitios de ejemplo cuando las dos fuentes están vacías', async () => {
    const component = await crear(of([]), of([]));

    expect(component.lugares()).toEqual([]);
    expect(component.errorBusqueda()).toBeNull();
  });

  it.each([
    [500, 'errorProveedor'],
    [0, 'errorRed'],
  ])(
    'con las dos fuentes caídas (%i) es un error, no una zona sin sitios',
    async (status, esperado) => {
      const caida = throwError(() => new HttpErrorResponse({ status }));
      const component = await crear(caida, caida);
      // La búsqueda en OpenStreetMap falla igual: el servidor es el mismo.
      const req = TestBed.inject(HttpTestingController).expectOne((r) =>
        r.url.includes('/api/explorar/lugares'),
      );
      if (status) req.flush({}, { status, statusText: 'Error' });
      else req.error(new ProgressEvent('error'));

      expect(component.lugares()).toEqual([]);
      expect(component.errorBusqueda()).toBe(esperado);
    },
  );
});
