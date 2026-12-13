import { TestBed } from '@angular/core/testing';
import { MarcaComponent } from './marca';

describe('MarcaComponent', () => {
  it('muestra el nombre completo y oculta la columna decorativa a los lectores de pantalla', () => {
    const fixture = TestBed.createComponent(MarcaComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent?.replace(/\s+/g, '')).toBe('Digital-FIT');
    expect(el.querySelector('.marca-icono')?.getAttribute('aria-hidden')).toBe('true');
  });
});
