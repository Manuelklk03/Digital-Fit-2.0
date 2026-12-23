import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { vi } from 'vitest';
import { HistorialEntrenamientosComponent } from './historial-entrenamientos';

const VACIA = { content: [], page: 0, size: 12, totalElements: 0, totalPages: 0 };

describe('HistorialEntrenamientosComponent', () => {
  let fixture: ComponentFixture<HistorialEntrenamientosComponent>;
  let component: HistorialEntrenamientosComponent;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HistorialEntrenamientosComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(HistorialEntrenamientosComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('muestra el vacío cuando no hay registros', () => {
    http.expectOne((r) => r.url === '/api/entrenamientos/mi-historial').flush(VACIA);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Aún no has registrado ninguna sesión.');
  });

  it('busca por texto desde la página 0 y avisa si no hay coincidencias', () => {
    http.expectOne((r) => r.url === '/api/entrenamientos/mi-historial').flush(VACIA);
    component.busqueda = ' Turia ';
    component.buscar();
    const req = http.expectOne((r) => r.url === '/api/entrenamientos/mi-historial');
    expect(req.request.params.get('q')).toBe('Turia');
    expect(req.request.params.get('page')).toBe('0');
    req.flush(VACIA);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Ningún registro coincide con la búsqueda.',
    );

    component.limpiarBusqueda();
    const limpia = http.expectOne((r) => r.url === '/api/entrenamientos/mi-historial');
    expect(limpia.request.params.has('q')).toBe(false);
    limpia.flush(VACIA);
    expect(component.hayBusqueda()).toBe(false);
  });

  it('«Repetir» deja elegida la rutina al llegar las opciones', () => {
    const ruta = TestBed.inject(ActivatedRoute);
    Object.defineProperty(ruta.snapshot, 'queryParamMap', {
      value: convertToParamMap({ repetir: 'Fuerza', tipo: 'MI_ENTRENAMIENTO' }),
    });
    component.cargarOpciones();
    for (const peticion of http.match((r) => !r.url.endsWith('mi-historial'))) {
      const mias = peticion.request.url.includes('mis-entrenamientos');
      const content = mias ? [{ id: 4, nombre: 'Fuerza' }] : [];
      peticion.flush({ content, page: 0, size: 100, totalElements: content.length, totalPages: 1 });
    }
    expect(component.entrenamientoSeleccionado).toBe('MIS-4');
  });

  it('agrupa las sesiones por mes', () => {
    const registro = (id: number, fecha: string) => ({ id, entrenamiento: 'Fuerza', fecha });
    const content = [
      registro(3, '2026-12-05 10:00:00'),
      registro(2, '2026-12-01 10:00:00'),
      registro(1, '2026-11-20 10:00:00'),
    ];
    http
      .expectOne((r) => r.url === '/api/entrenamientos/mi-historial')
      .flush({ content, page: 0, size: 12, totalElements: 3, totalPages: 1 });
    fixture.detectChanges();
    expect(component.meses().map((g) => g.registros.length)).toEqual([2, 1]);
    expect(fixture.nativeElement.querySelectorAll('h3.mes').length).toBe(2);
  });
  it('valida el formulario sin enviar nada', () => {
    http.expectOne((r) => r.url === '/api/entrenamientos/mi-historial').flush(VACIA);
    component.crearRegistro();
    expect(component.errores()).toEqual(['entrenamiento', 'fecha']);
    http.expectNone((r) => r.method === 'POST');
  });

  it('traduce las opciones elegidas al cuerpo que espera el backend', () => {
    http.expectOne((r) => r.url === '/api/entrenamientos/mi-historial').flush(VACIA);
    component.entrenamientoSeleccionado = 'MIS-7';
    component.ubicacionSeleccionada = 'CPB-3';
    component.fecha = '2026-11-09T18:30';
    component.duracionEnMinutos = 50;
    component.notas = ' Buen ritmo ';

    component.crearRegistro();

    const req = http.expectOne((r) => r.method === 'POST');
    expect(req.request.body).toEqual({
      entrenamientoBaseId: null,
      entrenamientoUsuarioId: 7,
      lugarPublicoBaseId: null,
      lugarPublicoUsuarioId: null,
      centroPrivadoBaseId: 3,
      centroPrivadoUsuarioId: null,
      misSitioId: null,
      fecha: '2026-11-09 18:30:00',
      duracionEnMinutos: 50,
      notas: 'Buen ritmo',
    });
  });

  it('ofrece los sitios guardados y filtra por nombre sin perder el elegido', () => {
    component.abrirFormulario();
    for (const peticion of http.match((r) => !r.url.endsWith('mi-historial'))) {
      const url = peticion.request.url;
      const content = url.includes('mis-sitios')
        ? [{ id: 9, nombre: 'Barras del río' }]
        : url.includes('centros')
          ? [{ id: 3, nombre: 'Gimnasio Centro' }]
          : [];
      peticion.flush({ content, page: 0, size: 100, totalElements: content.length, totalPages: 1 });
    }
    const o = component.opciones()!;
    expect(o.sitios).toEqual([{ clave: 'SITIO-9', nombre: 'Barras del río' }]);
    component.ubicacionSeleccionada = 'SITIO-9';
    component.filtroLugar = 'gimnasio';
    expect(component.filtrarLugares(o.catalogo)).toHaveLength(1);
    expect(component.filtrarLugares(o.sitios)).toHaveLength(1);
    component.ubicacionSeleccionada = '';
    expect(component.filtrarLugares(o.sitios)).toHaveLength(0);
  });

  it('borra un registro tras confirmar y recarga la página', () => {
    const r = {
      id: 5,
      entrenamiento: 'Core',
      tipoEntrenamiento: 'MI_ENTRENAMIENTO',
      ubicacion: null,
      tipoUbicacion: null,
      fecha: '2026-11-09 10:00:00',
      duracionEnMinutos: 20,
      notas: null,
    };
    http
      .expectOne((q) => q.url === '/api/entrenamientos/mi-historial')
      .flush({ ...VACIA, content: [r], totalElements: 1, totalPages: 1 });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('li.registro').length).toBe(1);
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    component.borrarRegistro(r as never);
    http.expectOne('/api/entrenamientos/mi-historial/5').flush(null);
    http.expectOne((q) => q.url === '/api/entrenamientos/mi-historial').flush(VACIA);

    expect(component.aviso.actual()?.tipo).toBe('exito');
  });

  it('carga las opciones al abrir el formulario y permite reintentar si alguna falla', () => {
    http.expectOne((r) => r.url === '/api/entrenamientos/mi-historial').flush(VACIA);
    component.abrirFormulario();
    const urls = [
      '/api/entrenamientos',
      '/api/mis-entrenamientos',
      '/api/lugares-publicos',
      '/api/centros-privados',
      '/api/mis-sitios',
    ];
    for (const url of urls) {
      const req = http.expectOne((r) => r.url === url);
      if (url === '/api/mis-entrenamientos') {
        req.flush(null, { status: 500, statusText: 'Error' });
      } else {
        req.flush({ ...VACIA, content: [{ id: 1, nombre: 'X', duracionEnMinutos: 10 }] });
      }
    }
    fixture.detectChanges();
    expect(component.errorOpciones()).toBe(true);
    expect(component.opciones()?.base.length).toBe(1);

    component.cerrarFormulario();
    component.abrirFormulario();
    for (const url of urls) {
      http.expectOne((r) => r.url === url).flush(VACIA);
    }
    expect(component.errorOpciones()).toBe(false);
  });
});

describe('HistorialEntrenamientosComponent con ?nuevo=1', () => {
  it('abre el formulario de registro y pide sus opciones nada más entrar', async () => {
    await TestBed.configureTestingModule({
      imports: [HistorialEntrenamientosComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ nuevo: '1' }) } },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(HistorialEntrenamientosComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.formAbierto()).toBe(true);
    // El historial más las listas de rutinas y ubicaciones del formulario.
    const peticiones = TestBed.inject(HttpTestingController).match(() => true);
    expect(peticiones.length).toBeGreaterThan(1);
  });
});
