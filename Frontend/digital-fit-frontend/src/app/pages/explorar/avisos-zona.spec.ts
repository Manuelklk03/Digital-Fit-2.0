import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { I18nService } from '../../i18n/i18n.service';
import { AvisoSitioPublico } from '../../models/aviso-sitio';
import { MiSitio } from '../../models/mis-sitio';
import { AvisosSitiosService } from '../../services/avisos-sitios/avisos-sitios-service';
import { MisSitiosService } from '../../services/mis-sitios/mis-sitios-service';
import { AvisosZonaComponent } from './avisos-zona';

const aviso = (id = 3): AvisoSitioPublico =>
  ({
    id,
    tipoOrigen: 'AVISO_SIN_VERIFICAR',
    marca: 'Sin verificar',
    nombre: 'Pista Sur',
    actividad: 'PADEL',
    direccionAproximada: 'Calle Sol',
    distanciaKm: 1.234,
  }) as AvisoSitioPublico;

describe('AvisosZonaComponent', () => {
  let fixture: ComponentFixture<AvisosZonaComponent>;
  let component: AvisosZonaComponent;
  let avisos: AvisosSitiosService;
  let misSitios: MisSitiosService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AvisosZonaComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    TestBed.inject(I18nService).cambiarIdioma('es');
    avisos = TestBed.inject(AvisosSitiosService);
    misSitios = TestBed.inject(MisSitiosService);
    vi.spyOn(avisos, 'cercanos').mockReturnValue(of([aviso()]));
    vi.spyOn(misSitios, 'todos').mockReturnValue(of([]));
    fixture = TestBed.createComponent(AvisosZonaComponent);
    fixture.componentRef.setInput('lat', 39.47);
    fixture.componentRef.setInput('lon', -0.37);
    fixture.componentRef.setInput('radioKm', 5);
    fixture.componentRef.setInput('sesion', true);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => window.localStorage.removeItem('digitalfit_lang'));

  it('carga los avisos de la zona y los marca como sin verificar', () => {
    expect(avisos.cercanos).toHaveBeenCalledWith(39.47, -0.37, 5, undefined);
    expect(component.estado()).toBe('listo');
    const texto = (fixture.nativeElement as HTMLElement).textContent;
    expect(texto).toContain('Pista Sur');
    expect(texto).toContain('Sin verificar');
    expect(texto).toContain('a 1.2 km');
  });

  it('pasa la actividad filtrada al backend', () => {
    fixture.componentRef.setInput('filtroActividad', 'PADEL');
    fixture.detectChanges();

    expect(avisos.cercanos).toHaveBeenLastCalledWith(39.47, -0.37, 5, 'PADEL');
  });

  it('muestra el error con reintento si falla la carga', () => {
    vi.spyOn(avisos, 'cercanos').mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );

    component.cargar();

    expect(component.estado()).toBe('error');
  });

  it('guarda un aviso por avisoId y lo marca guardado', () => {
    const guardar = vi.spyOn(misSitios, 'guardar').mockReturnValue(of({} as MiSitio));

    component.guardar(aviso());

    expect(guardar).toHaveBeenCalledWith({ avisoId: 3, estado: 'FAVORITO' });
    expect(component.estaGuardado(aviso())).toBe(true);
    expect(component.mensaje()?.error).toBe(false);
  });

  it('trata 409 como ya guardado y 429 como límite', () => {
    const guardar = vi.spyOn(misSitios, 'guardar');

    guardar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    component.guardar(aviso());
    expect(component.estaGuardado(aviso())).toBe(true);

    guardar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 429 })));
    component.guardar(aviso(4));
    expect(component.estaGuardado(aviso(4))).toBe(false);
    expect(component.mensaje()?.texto).toContain('demasiados');
  });

  it('marca como guardados los avisos que ya estaban en Mis sitios', () => {
    vi.spyOn(misSitios, 'todos').mockReturnValue(
      of([
        { tipoReferencia: 'AVISO_SIN_VERIFICAR', avisoId: 3 },
        { tipoReferencia: 'OSM', avisoId: null },
      ] as MiSitio[]),
    );

    fixture.componentRef.setInput('sesion', false);
    fixture.detectChanges();
    fixture.componentRef.setInput('sesion', true);
    fixture.detectChanges();

    expect(component.guardadosIds().has(3)).toBe(true);
    expect(component.guardadosIds().size).toBe(1);
  });

  it('envía un aviso en el centro de la zona y recarga la lista', () => {
    const crear = vi.spyOn(avisos, 'crear').mockReturnValue(of({}));
    component.abrirForm();
    component.nombre.set('  Pista Norte ');
    component.actividad.set('TENIS');
    component.direccion.set('  ');

    component.enviar();

    expect(crear).toHaveBeenCalledWith({
      nombre: 'Pista Norte',
      actividad: 'TENIS',
      latitud: 39.47,
      longitud: -0.37,
      direccionAproximada: null,
      notaAutor: null,
    });
    expect(component.formAbierto()).toBe(false);
    expect(component.mensaje()?.error).toBe(false);
  });

  it('no envía con un nombre demasiado corto y explica los errores 409 y 429', () => {
    const crear = vi.spyOn(avisos, 'crear');
    component.nombre.set('ab');
    component.enviar();
    expect(crear).not.toHaveBeenCalled();

    component.nombre.set('Pista Norte');
    crear.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    component.enviar();
    expect(component.mensaje()?.texto).toContain('parecido');

    crear.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 429 })));
    component.enviar();
    expect(component.mensaje()?.texto).toContain('demasiados');
    expect(component.enviando()).toBe(false);
  });
});
