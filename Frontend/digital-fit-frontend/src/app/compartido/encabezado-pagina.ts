import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { BadgeComponent } from '../components/ui';
import { MigasComponent } from '../components/migas/migas';

/** Cabecera de página: etiqueta, título, subtítulo, acciones proyectadas e ilustración. */
@Component({
  selector: 'app-encabezado-pagina',
  imports: [BadgeComponent, MigasComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './pagina.css',
  template: `
    <header class="encabezado">
      <div class="encabezado-texto">
        <app-migas />
        <span df-badge variant="primary" [dot]="true">{{ badge() }}</span>
        <h1>{{ titulo() }}</h1>
        <p>{{ subtitulo() }}</p>
      </div>
      <ng-content />
      <span class="encabezado-lamina" aria-hidden="true">
        <img [src]="'/assets/griego/img/' + lamina() + '.webp'" alt="" />
      </span>
      <div class="df-greca encabezado-greca" aria-hidden="true"></div>
    </header>
  `,
})
export class EncabezadoPaginaComponent {
  readonly badge = input.required<string>();
  readonly titulo = input.required<string>();
  readonly subtitulo = input.required<string>();
  /** Ilustración del apartado, en su hornacina. */
  readonly lamina = input('lamina-hoy');
}
