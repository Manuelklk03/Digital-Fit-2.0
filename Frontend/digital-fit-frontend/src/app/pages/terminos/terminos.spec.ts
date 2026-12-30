import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { TerminosComponent } from './terminos';

describe('TerminosComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('explica que insultar puede acabar en bloqueo o eliminación', () => {
    const vista = TestBed.createComponent(TerminosComponent);
    vista.detectChanges();
    const texto = (vista.nativeElement as HTMLElement).textContent!;

    expect(texto).toContain('insultos');
    expect(texto).toContain('bloquear la cuenta o eliminarla');
  });
});
