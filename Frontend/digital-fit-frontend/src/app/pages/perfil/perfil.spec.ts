import { FotoPerfilService } from '../../services/foto-perfil.service';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { I18nService } from '../../i18n/i18n.service';
import { RecorridoService } from '../../services/recorrido.service';
import { TemaService } from '../../services/tema.service';
import { PerfilComponent } from './perfil';

describe('PerfilComponent', () => {
  beforeEach(async () => {
    localStorage.removeItem('digitalfit_lang');
    await TestBed.configureTestingModule({
      imports: [PerfilComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-tema');
  });

  it('muestra los datos de la sesión y cambia el idioma', () => {
    const fixture = TestBed.createComponent(PerfilComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    for (const peticion of http.match('/api/auth/me')) {
      peticion.flush({ username: 'ana', email: 'ana@example.test', rol: 'USER' });
    }
    fixture.detectChanges();
    const main = fixture.nativeElement.querySelector('main') as HTMLElement;
    expect(main.textContent).toContain('ana@example.test');
    expect(main.querySelectorAll('dd').length).toBe(2);
    const ingles = Array.from(main.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('English'),
    );
    ingles?.click();
    fixture.detectChanges();
    expect(TestBed.inject(I18nService).idiomaActual()).toBe('en');
    expect(main.querySelector('h1')?.textContent).toBe('Profile');
    expect(ingles?.getAttribute('aria-pressed')).toBe('true');
    http.match('/api/estadisticas');
    http.match('/api/cuenta/foto');
    http.match('/api/chat/privados/sin-leer');
    http.verify();
  });

  it('repite el recorrido desde Perfil y vuelve a inicio', () => {
    const fixture = TestBed.createComponent(PerfilComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    for (const peticion of http.match('/api/auth/me')) {
      peticion.flush({ username: 'ana', email: 'ana@example.test', rol: 'USER' });
    }
    fixture.detectChanges();

    const recorrido = TestBed.inject(RecorridoService);
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const boton = Array.from(
      fixture.nativeElement.querySelectorAll('main button') as NodeListOf<HTMLButtonElement>,
    ).find((item) => item.textContent?.includes('Repetir el recorrido'));
    expect(boton).toBeDefined();
    boton?.click();
    expect(recorrido.paso()?.clave).toBe('bienvenida');
    expect(navegar).toHaveBeenCalledWith(['/inicio']);
    http.match('/api/estadisticas');
    http.match('/api/cuenta/foto');
    http.match('/api/chat/privados/sin-leer');
    http.verify();
  });

  it('permite elegir el tema, marca la opción activa y lo aplica al documento', () => {
    const fixture = TestBed.createComponent(PerfilComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    for (const peticion of http.match('/api/auth/me')) {
      peticion.flush({ username: 'ana', email: 'ana@example.test', rol: 'USER' });
    }
    fixture.detectChanges();

    const botones = () =>
      Array.from(
        fixture.nativeElement.querySelectorAll(
          '[aria-labelledby="apariencia-perfil"] button',
        ) as NodeListOf<HTMLButtonElement>,
      );
    expect(botones().map((b) => b.textContent?.trim())).toEqual([
      'Como el dispositivo',
      'Claro',
      'Oscuro',
    ]);
    expect(botones().map((b) => b.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
      'false',
    ]);

    botones()[2].click();
    fixture.detectChanges();

    expect(TestBed.inject(TemaService).preferencia()).toBe('oscuro');
    expect(document.documentElement.getAttribute('data-tema')).toBe('oscuro');
    expect(botones().map((b) => b.getAttribute('aria-pressed'))).toEqual([
      'false',
      'false',
      'true',
    ]);
    http.match('/api/estadisticas');
    http.match('/api/cuenta/foto');
    http.match('/api/chat/privados/sin-leer');
    http.verify();
  });

  it('muestra la estatua elegida en el pedestal y la recuerda', () => {
    const fixture = TestBed.createComponent(PerfilComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    for (const peticion of http.match('/api/auth/me')) {
      peticion.flush({ username: 'ana', email: 'ana@example.test', rol: 'USER' });
    }
    fixture.detectChanges();

    const avatar = fixture.nativeElement.querySelector('.perfil-avatar') as HTMLElement;
    expect(avatar.getAttribute('aria-hidden')).toBe('true');
    expect(fixture.nativeElement.querySelector('.perfil-datos')).not.toBeNull();

    http
      .expectOne('/api/estadisticas')
      .flush({ entrenamientosRealizados: 3, minutosEntrenados: 90 });
    const ella = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((b) => b.textContent?.trim() === 'Ella')!;
    ella.click();
    fixture.detectChanges();
    expect(avatar.querySelector('img')?.getAttribute('src')).toContain('estatua-mujer');
    expect(localStorage.getItem('digitalfit_estatua')).toBe('estatua-mujer');
    expect(fixture.nativeElement.textContent).toContain('Entrenos: 3 · 90 min');
    http.match('/api/estadisticas');
    http.match('/api/cuenta/foto');
    http.match('/api/chat/privados/sin-leer');
    http.verify();
  });

  it('avisa si falla la carga de la cuenta y permite reintentar', () => {
    const fixture = TestBed.createComponent(PerfilComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    for (const peticion of http.match('/api/auth/me')) {
      peticion.flush(null, { status: 500, statusText: 'Error' });
    }
    fixture.detectChanges();

    const main = fixture.nativeElement.querySelector('main') as HTMLElement;
    expect(main.querySelector('[role="alert"]')?.textContent).toContain(
      'No se pudieron cargar los datos de tu cuenta.',
    );
    (main.querySelector('[role="alert"] button') as HTMLButtonElement).click();
    for (const peticion of http.match('/api/auth/me')) {
      peticion.flush({ username: 'ana', email: 'ana@example.test', rol: 'USER' });
    }
    fixture.detectChanges();

    expect(main.querySelector('[role="alert"]')).toBeNull();
    expect(main.textContent).toContain('ana@example.test');
    http.match('/api/estadisticas');
    http.match('/api/cuenta/foto');
    http.match('/api/chat/privados/sin-leer');
    http.verify();
  });

  it('no ofrece la guía de usuario a una cuenta ADMIN', () => {
    const fixture = TestBed.createComponent(PerfilComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    for (const peticion of http.match('/api/auth/me')) {
      peticion.flush({ username: 'admin', email: 'admin@example.test', rol: 'ADMIN' });
    }
    fixture.detectChanges();

    const main = fixture.nativeElement.querySelector('main') as HTMLElement;
    expect(main.textContent).toContain('admin@example.test');
    expect(main.querySelector('#guia-perfil')).toBeNull();
    http.match('/api/estadisticas');
    http.match('/api/cuenta/foto');
    http.match('/api/chat/privados/sin-leer');
    http.verify();
  });

  describe('mi cuenta', () => {
    function abrir() {
      const fixture = TestBed.createComponent(PerfilComponent);
      const http = TestBed.inject(HttpTestingController);
      const perfil = fixture.componentInstance;
      const sesion = {
        username: 'ana',
        email: 'ana@example.test',
        rol: 'USER',
        nombreVisible: 'Atleta',
        avatar: 'atleta-lanzador',
      };
      fixture.detectChanges();
      for (const peticion of http.match('/api/auth/me')) peticion.flush(sesion);
      http.match('/api/estadisticas');
      http.match('/api/cuenta/foto');
      return { fixture, http, perfil, sesion };
    }

    it('carga el nombre visible y la estatua, y los guarda', () => {
      const { http, perfil, sesion } = abrir();
      expect(perfil.nombreVisible).toBe('Atleta');
      expect(perfil.estatua()).toBe('atleta-lanzador');
      expect(perfil.estatuas.map((e) => perfil.nombreEstatua(e))).toHaveLength(4);

      perfil.nombreVisible = ' Nueva ';
      perfil.guardarPerfil();
      const put = http.expectOne('/api/cuenta/perfil');
      expect(put.request.body).toEqual({ nombreVisible: 'Nueva', avatar: 'atleta-lanzador' });
      put.flush(null);
      for (const peticion of http.match('/api/auth/me')) peticion.flush(sesion);
      expect(perfil.aviso.actual()?.tipo).toBe('exito');
    });

    it('cambia la contraseña solo si la nueva es válida', () => {
      const { http, perfil } = abrir();
      perfil.claveActual = 'actual1';
      perfil.claveNueva = '123';
      perfil.cambiarClave();
      expect(perfil.aviso.actual()?.tipo).toBe('error');
      http.expectNone('/api/cuenta/password');

      perfil.claveNueva = 'nueva123';
      perfil.cambiarClave();
      http.expectOne('/api/cuenta/password').flush(null);
      expect(perfil.claveActual).toBe('');
      expect(perfil.claveNueva).toBe('');
    });

    it('borra la cuenta solo tras confirmar', () => {
      const { http, perfil } = abrir();
      const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      perfil.claveBorrado = 'actual1';

      vi.spyOn(window, 'confirm').mockReturnValueOnce(false);
      perfil.borrarCuenta();
      http.expectNone('/api/cuenta');

      vi.spyOn(window, 'confirm').mockReturnValueOnce(true);
      perfil.borrarCuenta();
      const borrado = http.expectOne('/api/cuenta');
      expect(borrado.request.method).toBe('DELETE');
      expect(borrado.request.body).toEqual({ password: 'actual1' });
      borrado.flush(null);
      expect(navegar).toHaveBeenCalledWith(['/inicio']);
    });
  });

  it('muestra la foto propia y la quita', () => {
    const fixture = TestBed.createComponent(PerfilComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/cuenta/foto').flush({ foto: 'data:image/jpeg;base64,AAAA' });
    fixture.detectChanges();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('.perfil-foto')).not.toBeNull();

    fixture.componentInstance.quitarFoto();
    http.expectOne({ method: 'DELETE', url: '/api/cuenta/foto' }).flush(null);
    fixture.detectChanges();
    expect(html.querySelector('.perfil-foto')).toBeNull();
  });

  it('sube la foto elegida y avisa si no se puede leer', async () => {
    const fixture = TestBed.createComponent(PerfilComponent);
    const http = TestBed.inject(HttpTestingController);
    const fotos = TestBed.inject(FotoPerfilService);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    const campo = { files: [new File([], 'f.png')], value: 'f.png' };
    const evento = { target: campo } as unknown as Event;

    vi.spyOn(fotos, 'reducir').mockRejectedValueOnce(new Error('no es una imagen'));
    await componente.elegirFoto(evento);
    http.expectNone({ method: 'PUT', url: '/api/cuenta/foto' });

    vi.spyOn(fotos, 'reducir').mockResolvedValueOnce('data:image/jpeg;base64,AAAA');
    await componente.elegirFoto(evento);
    http.expectOne({ method: 'PUT', url: '/api/cuenta/foto' }).flush(null);
    expect(componente.foto()).toBe('data:image/jpeg;base64,AAAA');
  });
});
