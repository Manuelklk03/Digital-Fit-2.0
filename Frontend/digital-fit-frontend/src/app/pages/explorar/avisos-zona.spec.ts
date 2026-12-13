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

  describe('plantilla', () => {
    const raiz = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const boton = (texto: string): HTMLButtonElement =>
      Array.from(raiz().querySelectorAll('button')).find((b) =>
        b.textContent?.includes(texto),
      ) as HTMLButtonElement;

    it('muestra el error y reintenta al pulsar el botón', () => {
      const cercanos = vi.spyOn(avisos, 'cercanos');
      cercanos.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
      component.cargar();
      fixture.detectChanges();
      expect(raiz().querySelector('[role="alert"]')?.textContent).toContain('No se pudieron');

      cercanos.mockReturnValue(of([]));
      boton('Reintentar').click();
      fixture.detectChanges();

      expect(raiz().textContent).toContain('No hay avisos en esta zona.');
    });

    it('guarda desde el botón de la lista y muestra el mensaje', () => {
      vi.spyOn(misSitios, 'guardar').mockReturnValue(of({} as MiSitio));

      boton('Guardar en «Mis sitios»').click();
      fixture.detectChanges();

      expect(raiz().querySelector('output')?.textContent).toContain('Aviso guardado');
      expect(boton('Guardado').disabled).toBe(true);
    });

    it('abre el formulario, lo envía desde el DOM y se puede cancelar', async () => {
      const crear = vi.spyOn(avisos, 'crear').mockReturnValue(of({}));

      boton('Avisar de un sitio que falta').click();
      fixture.detectChanges();
      await fixture.whenStable();
      const nombre = raiz().querySelector<HTMLInputElement>('#aviso-nombre') as HTMLInputElement;
      nombre.value = 'Pista Oeste';
      nombre.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      raiz().querySelector('form')?.dispatchEvent(new Event('submit'));
      fixture.detectChanges();

      expect(crear).toHaveBeenCalledTimes(1);

      boton('Avisar de un sitio que falta').click();
      fixture.detectChanges();
      boton('Cancelar').click();
      fixture.detectChanges();
      expect(component.formAbierto()).toBe(false);
    });

    it('muestra un mensaje de error en rojo', () => {
      component.mensaje.set({ texto: 'Fallo', error: true });
      fixture.detectChanges();

      expect(raiz().querySelector('output .error')?.textContent).toBe('Fallo');
    });

    it('vacía los guardados si falla la carga de Mis sitios', () => {
      vi.spyOn(misSitios, 'todos').mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 500 })),
      );
      fixture.componentRef.setInput('sesion', false);
      fixture.detectChanges();
      fixture.componentRef.setInput('sesion', true);
      fixture.detectChanges();

      expect(component.guardadosIds().size).toBe(0);
    });
  });

  describe('reportar abuso', () => {
    it('envía el motivo recortado y cierra el formulario', () => {
      const reportar = vi.spyOn(avisos, 'reportar').mockReturnValue(of({}));
      component.abrirReporte(3);
      component.motivo.set('  Es publicidad  ');

      component.reportar(aviso());

      expect(reportar).toHaveBeenCalledWith(3, 'Es publicidad');
      expect(component.reportando()).toBeNull();
      expect(component.mensaje()?.error).toBe(false);
    });

    it('no envía un motivo demasiado corto', () => {
      const reportar = vi.spyOn(avisos, 'reportar');
      component.motivo.set('mal');

      component.reportar(aviso());

      expect(reportar).not.toHaveBeenCalled();
    });

    it.each([
      [409, 'Ya has reportado'],
      [429, 'demasiados'],
      [500, 'No se pudo enviar'],
    ])('con un %i explica el error', (status, fragmento) => {
      vi.spyOn(avisos, 'reportar').mockReturnValue(
        throwError(() => new HttpErrorResponse({ status })),
      );
      component.motivo.set('Motivo válido');

      component.reportar(aviso());

      expect(component.mensaje()?.error).toBe(true);
      expect(component.mensaje()?.texto).toContain(fragmento);
    });

    it('abre el formulario desde el botón Reportar y lo cancela', () => {
      const raiz = fixture.nativeElement as HTMLElement;
      const boton = (t: string) =>
        Array.from(raiz.querySelectorAll('button')).find((b) =>
          b.textContent?.includes(t),
        ) as HTMLButtonElement;

      boton('Reportar').click();
      fixture.detectChanges();
      expect(raiz.querySelector('.form-reporte')).not.toBeNull();

      boton('Cancelar').click();
      fixture.detectChanges();
      expect(raiz.querySelector('.form-reporte')).toBeNull();
    });
  });
});
