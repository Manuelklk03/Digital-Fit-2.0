import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { I18nService } from '../../i18n/i18n.service';
import { GuiaInicialService } from '../../services/guia-inicial.service';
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
    http.verify();
  });

  it('recupera la guía desde Perfil y abre el Dashboard', () => {
    const fixture = TestBed.createComponent(PerfilComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    for (const peticion of http.match('/api/auth/me')) {
      peticion.flush({ username: 'ana', email: 'ana@example.test', rol: 'USER' });
    }
    fixture.detectChanges();

    const guia = TestBed.inject(GuiaInicialService);
    guia.establecerVisible('ana', false);
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const boton = Array.from(
      fixture.nativeElement.querySelectorAll('main button') as NodeListOf<HTMLButtonElement>,
    ).find((item) => item.textContent?.includes('Abrir guía'));
    expect(boton).toBeDefined();
    boton?.click();
    expect(guia.estaVisible('ana')).toBe(true);
    expect(navegar).toHaveBeenCalledWith(['/dashboard']);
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
    http.verify();
  });

  it('muestra la estatua como avatar junto a los datos de la cuenta', () => {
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
    http.verify();
  });
});
