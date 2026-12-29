import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { EjercicioRutina } from '../../../models/entrenamiento';
import { EditorEjerciciosComponent } from './editor-ejercicios';

describe('EditorEjerciciosComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('reordena, quita, añade y emite la rutina resultante', () => {
    const vista = TestBed.createComponent(EditorEjerciciosComponent);
    vista.componentRef.setInput('inicial', [
      { ejercicioId: 'uno', series: 3, repeticiones: '12' },
      { ejercicioId: 'dos', series: 2, repeticiones: '8' },
    ]);
    const emitidas: EjercicioRutina[][] = [];
    vista.componentInstance.guardar.subscribe((r) => emitidas.push(r));
    vista.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne('/assets/ejercicios/indice.json')
      .flush({
        ejercicios: ['uno', 'dos', 'tres'].map((id) => ({ id, n: { es: id }, m: [], e: [] })),
      });
    vista.detectChanges();

    const html = vista.nativeElement as HTMLElement;
    const pulsar = (selector: string) => {
      html.querySelector<HTMLButtonElement>(selector)!.click();
      vista.detectChanges();
    };
    const escribir = (selector: string, valor: string) => {
      const campo = html.querySelector<HTMLInputElement>(selector)!;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
      vista.detectChanges();
    };

    pulsar('[aria-label="Subir: dos"]');
    pulsar('[aria-label="Quitar: uno"]');
    escribir('input[type="search"]', 'tr');
    pulsar('.resultado');
    escribir('input[type="number"]', '0');
    expect(html.querySelector<HTMLButtonElement>('.acciones-editor button')!.disabled).toBe(true);
    escribir('input[type="number"]', '5');
    pulsar('.acciones-editor button');

    expect(emitidas).toEqual([
      [
        { ejercicioId: 'dos', series: 5, repeticiones: '8' },
        { ejercicioId: 'tres', series: 3, repeticiones: '10' },
      ],
    ]);
  });
});
