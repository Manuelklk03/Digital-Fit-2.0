import { HttpErrorResponse } from '@angular/common/http';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { I18nService } from '../../i18n/i18n.service';
import { MiSitio } from '../../models/mis-sitio';
import { PaginaResponse } from '../../models/pagina-response';
import { MisSitiosService } from '../../services/mis-sitios/mis-sitios-service';
import { MisSitiosComponent } from './mis-sitios';

const sitio = (extra: Partial<MiSitio> = {}): MiSitio =>
  ({
    id: 5,
    tipoReferencia: 'OSM',
    verificado: true,
    estado: 'FAVORITO',
    notaPrivada: 'Abre tarde',
    nombre: 'Pista Norte',
    direccion: 'Calle Mayor 1',
    referenciaObsoleta: false,
    motivoObsolescencia: null,
    fechaActualizacionOsm: '2026-12-01T10:00:00',
    ...extra,
  }) as MiSitio;

const pagina = (content: MiSitio[]): PaginaResponse<MiSitio> => ({
  content,
  page: 0,
  size: 12,
  totalElements: content.length,
  totalPages: 1,
});

describe('MisSitiosComponent', () => {
  let fixture: ComponentFixture<MisSitiosComponent>;
  let component: MisSitiosComponent;
  let servicio: MisSitiosService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MisSitiosComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    TestBed.inject(I18nService).cambiarIdioma('es');
    servicio = TestBed.inject(MisSitiosService);
    vi.spyOn(servicio, 'listar').mockReturnValue(of(pagina([sitio()])));
    fixture = TestBed.createComponent(MisSitiosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => window.localStorage.removeItem('digitalfit_lang'));

  it('carga los sitios guardados al abrir', () => {
    expect(servicio.listar).toHaveBeenCalledWith(undefined, 0);
    expect(component.listado.items().length).toBe(1);
  });

  it('filtra por estado y vuelve a la primera página', () => {
    component.cambiarFiltro('PENDIENTE');

    expect(servicio.listar).toHaveBeenLastCalledWith('PENDIENTE', 0);
    component.cambiarFiltro('TODOS');
    expect(servicio.listar).toHaveBeenLastCalledWith(undefined, 0);
  });

  it('cambia el estado conservando la nota', () => {
    const actualizar = vi.spyOn(servicio, 'actualizar').mockReturnValue(of(sitio()));

    component.cambiarEstado(sitio(), 'HABITUAL');

    expect(actualizar).toHaveBeenCalledWith(5, { estado: 'HABITUAL', notaPrivada: 'Abre tarde' });
    expect(component.aviso.actual()?.tipo).toBe('exito');
    expect(component.ocupado()).toBeNull();
  });

  it('guarda la nota recortada y la borra si queda vacía', () => {
    const actualizar = vi.spyOn(servicio, 'actualizar').mockReturnValue(of(sitio()));

    component.guardarNota(sitio(), '  Mejor por la tarde  ');
    expect(actualizar).toHaveBeenLastCalledWith(5, {
      estado: 'FAVORITO',
      notaPrivada: 'Mejor por la tarde',
    });

    component.guardarNota(sitio(), '   ');
    expect(actualizar).toHaveBeenLastCalledWith(5, { estado: 'FAVORITO', notaPrivada: null });
  });

  it('muestra un error si falla la actualización', () => {
    vi.spyOn(servicio, 'actualizar').mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 429 })),
    );

    component.cambiarEstado(sitio(), 'PENDIENTE');

    expect(component.aviso.actual()?.tipo).toBe('error');
    expect(component.ocupado()).toBeNull();
  });

  it('actualiza los datos de OpenStreetMap con refrescar', () => {
    const refrescar = vi.spyOn(servicio, 'refrescar').mockReturnValue(of(sitio()));

    component.refrescar(sitio());

    expect(refrescar).toHaveBeenCalledWith(5);
    expect(component.aviso.actual()?.tipo).toBe('exito');
  });

  it('quita el sitio solo si se confirma', () => {
    const borrar = vi.spyOn(servicio, 'borrar').mockReturnValue(of(null));
    const confirmar = vi.spyOn(window, 'confirm');

    confirmar.mockReturnValue(false);
    component.borrar(sitio());
    expect(borrar).not.toHaveBeenCalled();

    confirmar.mockReturnValue(true);
    component.borrar(sitio());
    expect(borrar).toHaveBeenCalledWith(5);
  });

  it('marca los avisos sin verificar y los datos desactualizados', () => {
    vi.spyOn(servicio, 'listar').mockReturnValue(
      of(
        pagina([
          sitio({ verificado: false, tipoReferencia: 'AVISO_SIN_VERIFICAR' }),
          sitio({ id: 6, referenciaObsoleta: true, motivoObsolescencia: 'Ya no existe' }),
        ]),
      ),
    );
    component.listado.cargar();
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent;
    expect(texto).toContain('Sin verificar');
    expect(texto).toContain('Datos desactualizados');
    expect(texto?.match(/Actualizar datos/g)?.length).toBe(1);
  });
});
