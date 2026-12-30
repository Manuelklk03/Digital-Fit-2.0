import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { Footer } from '../../components/footer/footer';
import { HeaderComponent } from '../../components/header/header';
import { I18nService } from '../../i18n/i18n.service';
import { URL_CONTACTO } from '../../i18n/privacidad';
import { TEXTOS_TERMINOS } from '../../i18n/terminos';

@Component({
  selector: 'app-terminos',
  imports: [HeaderComponent, Footer],
  template: `
    @let t = textos();
    <app-header />
    <main class="vista" id="contenido-principal">
      <header>
        <h1>{{ t.titulo }}</h1>
        <p class="vista-intro">{{ t.intro }}</p>
        <div class="df-greca" style="height: 12px" aria-hidden="true"></div>
      </header>
      @for (seccion of t.secciones; track seccion.titulo) {
        <section>
          <h2>{{ seccion.titulo }}</h2>
          <ul>
            @for (punto of seccion.puntos; track punto) {
              <li>{{ punto }}</li>
            }
          </ul>
        </section>
      }
      <p>
        <a [href]="urlContacto" rel="noopener noreferrer">{{ t.contacto }}</a>
      </p>
    </main>
    <app-footer />
  `,
  styleUrls: ['../vistas.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TerminosComponent {
  private readonly i18n = inject(I18nService);
  readonly textos = computed(() => TEXTOS_TERMINOS[this.i18n.idiomaActual()]);
  readonly urlContacto = URL_CONTACTO;
}
