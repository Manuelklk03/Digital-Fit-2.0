import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';

/** Foto de perfil de un usuario; sin foto, su inicial. */
@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: inline-grid;
      flex: none;
      place-items: center;
      width: 32px;
      height: 32px;
      overflow: hidden;
      border: 1px solid var(--df-primary);
      border-radius: 50%;
      background: var(--df-surface);
      color: var(--df-text);
      font-family: var(--df-font-display);
      vertical-align: middle;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  `,
  // El nombre va siempre escrito al lado: para un lector de pantalla esto es decorativo.
  host: { 'aria-hidden': 'true' },
  template: `
    @if (usuarioId() && !sinFoto()) {
      <img [src]="'/api/fotos/' + usuarioId()" alt="" loading="lazy" (error)="sinFoto.set(true)" />
    } @else {
      {{ inicial() }}
    }
  `,
})
export class AvatarComponent {
  readonly usuarioId = input<number | undefined>();
  readonly nombre = input('');

  protected readonly inicial = computed(() => this.nombre().charAt(0).toUpperCase());
  /** Se reinicia si el componente pasa a mostrar a otra persona. */
  protected readonly sinFoto = linkedSignal({ source: this.usuarioId, computation: () => false });
}
