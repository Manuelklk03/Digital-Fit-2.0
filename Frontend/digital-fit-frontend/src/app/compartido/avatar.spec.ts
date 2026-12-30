import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { AvatarComponent } from './avatar';

describe('AvatarComponent', () => {
  it('pide la foto del usuario y, si no tiene, enseña su inicial', () => {
    const vista = TestBed.createComponent(AvatarComponent);
    vista.componentRef.setInput('usuarioId', 5);
    vista.componentRef.setInput('nombre', 'ana');
    vista.detectChanges();
    const html = vista.nativeElement as HTMLElement;
    const img = html.querySelector('img')!;
    expect(img.getAttribute('src')).toBe('/api/fotos/5');

    img.dispatchEvent(new Event('error'));
    vista.detectChanges();
    expect(html.querySelector('img')).toBeNull();
    expect(html.textContent!.trim()).toBe('A');

    vista.componentRef.setInput('usuarioId', 6);
    vista.detectChanges();
    expect(html.querySelector('img')!.getAttribute('src')).toBe('/api/fotos/6');
  });
});
