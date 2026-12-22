import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { I18nService } from '../../i18n/i18n.service';
import { HistorialEntrenamiento } from '../../models/entrenamiento';
import { QuincenaComponent } from './quincena';

function sesion(id: number, fecha: string, minutos: number): HistorialEntrenamiento {
  return {
    id,
    entrenamiento: `Sesión ${id}`,
    tipoEntrenamiento: null,
    ubicacion: null,
    tipoUbicacion: null,
    fecha,
    duracionEnMinutos: minutos,
    notas: null,
  };
}

describe('QuincenaComponent', () => {
  let fixture: ComponentFixture<QuincenaComponent>;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 22, 12));
    await TestBed.configureTestingModule({
      imports: [QuincenaComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    TestBed.inject(I18nService).cambiarIdioma('es');
    fixture = TestBed.createComponent(QuincenaComponent);
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.removeItem('digitalfit_lang');
  });

  function pintar(entrenos: HistorialEntrenamiento[]): HTMLElement {
    fixture.componentRef.setInput('entrenos', entrenos);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const dias = (raiz: HTMLElement) => Array.from(raiz.querySelectorAll<HTMLButtonElement>('.dia'));

  it('suma solo lo que cae en los últimos 14 días y elige el último día con entreno', () => {
    const raiz = pintar([
      sesion(1, '2026-12-20 18:00:00', 40),
      sesion(2, '2026-12-20 09:00:00', 20),
      sesion(3, '2026-12-09 10:00:00', 30),
      sesion(4, '2026-12-08 10:00:00', 90),
    ]);

    expect(dias(raiz).length).toBe(14);
    expect(raiz.querySelector('.quincena-cabecera p')?.textContent).toContain(
      'Entrenos: 3 · 90 min',
    );
    expect(dias(raiz)[11].getAttribute('aria-pressed')).toBe('true');
    expect(raiz.querySelector('.quincena-detalle')?.textContent).toContain('Sesión 2');
  });

  it('al pulsar un día sin entreno lo dice y enlaza al registro', () => {
    const raiz = pintar([sesion(1, '2026-12-20 18:00:00', 40)]);

    dias(raiz)[13].click();
    fixture.detectChanges();

    expect(dias(raiz)[13].getAttribute('aria-pressed')).toBe('true');
    expect(raiz.querySelector('.quincena-detalle')?.textContent).toContain(
      'Sin entreno registrado',
    );
    expect(raiz.querySelector('.quincena-detalle a')?.getAttribute('href')).toBe(
      '/historial-entrenamientos?nuevo=1',
    );
  });

  it('sin historial selecciona hoy', () => {
    const raiz = pintar([]);

    expect(dias(raiz)[13].getAttribute('aria-pressed')).toBe('true');
    expect(raiz.querySelectorAll('.con-entreno').length).toBe(0);
  });

  it('en 90 días no cuenta lo que queda justo fuera', () => {
    fixture.componentRef.setInput('rangos', [7, 90]);
    const raiz = pintar([
      sesion(1, '2026-09-24 10:00:00', 30),
      sesion(2, '2026-09-23 10:00:00', 50),
    ]);

    expect(raiz.querySelector('.quincena-cabecera p')?.textContent).toContain(
      'Entrenos: 1 · 30 min',
    );
  });
});
