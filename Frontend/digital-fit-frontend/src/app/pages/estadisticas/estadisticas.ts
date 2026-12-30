import { ChangeDetectionStrategy, Component, computed, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { HeaderComponent } from '../../components/header/header';
import { Footer } from '../../components/footer/footer';
import { ButtonComponent } from '../../components/ui';
import { I18nService } from '../../i18n/i18n.service';
import { EstadisticasService } from '../../services/estadisticas/estadisticas-service';
import { Detalle } from '../../compartido/estado';
import { EncabezadoPaginaComponent } from '../../compartido/encabezado-pagina';
import { EstadisticaUsuario } from '../../models/progreso';
import { HistorialEntrenamiento } from '../../models/entrenamiento';
import { HistorialEntrenamientosService } from '../../services/entrenamientos/historial-entrenamientos';

/** Totales del usuario y, con sus últimas sesiones, en qué días entrena y qué repite. */
@Component({
  selector: 'app-estadisticas',
  imports: [RouterLink, HeaderComponent, Footer, ButtonComponent, EncabezadoPaginaComponent],
  styleUrls: ['../../compartido/pagina.css', './estadisticas.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let t = i18n.t().progreso.estadisticas;
    <app-header />

    <main class="pagina" id="contenido-principal">
      <app-encabezado-pagina
        lamina="lamina-progreso"
        [badge]="t.badge"
        [titulo]="t.titulo"
        [subtitulo]="t.subtitulo"
      >
        <a df-button variant="outline" routerLink="/valoraciones">{{ t.irValoraciones }}</a>
      </app-encabezado-pagina>

      @switch (estadisticas.estado()) {
        @case ('cargando') {
          <div class="totales" role="status">
            <span class="sr-only">{{ i18n.t().comun.cargando }}</span>
            @for (i of [1, 2, 3]; track i) {
              <div class="esqueleto esqueleto-kpi" aria-hidden="true"></div>
            }
          </div>
        }
        @case ('error') {
          <div class="estado estado-error" role="alert">
            <p>{{ t.errorCarga }}</p>
            <button
              df-button
              variant="outline"
              size="sm"
              type="button"
              (click)="estadisticas.cargar()"
            >
              {{ i18n.t().entrenamientos.reintentar }}
            </button>
          </div>
        }
        @default {
          @if (estadisticas.item(); as e) {
            @if (e.entrenamientosRealizados === 0) {
              <div class="estado">
                <p>{{ t.vacio }}</p>
                <a df-button variant="primary" size="sm" routerLink="/historial-entrenamientos">{{
                  t.irHistorial
                }}</a>
              </div>
            } @else {
              <dl class="totales">
                <div class="kpi">
                  <dt>{{ t.entrenamientos }}</dt>
                  <dd class="num">{{ e.entrenamientosRealizados }}</dd>
                </div>
                <div class="kpi">
                  <dt>{{ t.minutos }}</dt>
                  <dd class="num">
                    {{ e.minutosEntrenados }} <span class="unidad">{{ t.minutosAbrev }}</span>
                  </dd>
                </div>
                <div class="kpi">
                  <dt>{{ t.promedio }}</dt>
                  <dd class="num">
                    {{ promedio() }} <span class="unidad">{{ t.minutosAbrev }}</span>
                  </dd>
                </div>
              </dl>

              @if (historial.estado() === 'error') {
                <div class="estado estado-error" role="alert">
                  <p>{{ t.errorCarga }}</p>
                  <button
                    df-button
                    variant="outline"
                    size="sm"
                    type="button"
                    (click)="historial.cargar()"
                  >
                    {{ i18n.t().entrenamientos.reintentar }}
                  </button>
                </div>
              }

              <div class="paneles">
                @if (sesiones().length) {
                  <section class="panel" aria-labelledby="titulo-ritmo">
                    <h2 id="titulo-ritmo">{{ t.ritmoTitulo }}</h2>
                    <ul class="semana">
                      @for (d of semana(); track d.nombre) {
                        <li>
                          <span class="num">{{ d.total }}</span>
                          <span class="hueco" aria-hidden="true">
                            @if (d.total) {
                              <span class="columna" [style.height.%]="d.alto"></span>
                            }
                          </span>
                          <abbr [title]="d.nombre">{{ d.corto }}</abbr>
                        </li>
                      }
                    </ul>
                  </section>
                }

                <section class="panel" aria-labelledby="titulo-repite">
                  <h2 id="titulo-repite">{{ t.repiteTitulo }}</h2>
                  @if (repetidos().length) {
                    <ol class="repetidos">
                      @for (r of repetidos(); track r.clave) {
                        <li>
                          <span class="nombre">{{ r.nombre }}</span>
                          <span class="num">{{ r.total }}</span>
                          <span class="barra" aria-hidden="true">
                            <span [style.width.%]="r.ancho"></span>
                          </span>
                        </li>
                      }
                    </ol>
                  } @else {
                    <p class="destacado">{{ masRealizado() ?? t.sinDatos }}</p>
                  }
                </section>

                <section class="panel" aria-labelledby="titulo-donde">
                  <h2 id="titulo-donde">{{ t.dondeTitulo }}</h2>
                  <dl class="donde">
                    <div class="kpi">
                      <dt>{{ t.centros }}</dt>
                      <dd class="num">{{ e.centrosPrivadosVisitados }}</dd>
                    </div>
                    <div class="kpi">
                      <dt>{{ t.lugares }}</dt>
                      <dd class="num">{{ e.lugaresPublicosVisitados }}</dd>
                    </div>
                  </dl>
                </section>
              </div>

              @if (sesiones().length) {
                <p class="muestra">{{ t.muestra.replace('{n}', '' + sesiones().length) }}</p>
              }
            }
          }
        }
      }
    </main>

    <app-footer />
  `,
})
export class EstadisticasComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly estadisticasService = inject(EstadisticasService);
  private readonly historialService = inject(HistorialEntrenamientosService);

  readonly estadisticas = new Detalle<EstadisticaUsuario>(() =>
    this.estadisticasService.getEstadisticas(),
  );
  /** El backend usa "N/A" cuando no hay un entrenamiento más repetido. */
  readonly masRealizado = computed(() => {
    const valor = this.estadisticas.item()?.entrenamientoMasRealizado?.trim();
    return valor && valor !== 'N/A' ? valor : null;
  });

  /** Con el separador decimal del idioma elegido (12,5 en español; 12.5 en inglés). */
  readonly promedio = computed(() =>
    new Intl.NumberFormat(this.i18n.idiomaActual(), { maximumFractionDigits: 1 }).format(
      this.estadisticas.item()?.promedioMinutosEntrenamiento ?? 0,
    ),
  );

  readonly historial = new Detalle<HistorialEntrenamiento[]>(() =>
    this.historialService.getHistorialReciente().pipe(map((pagina) => pagina.content)),
  );
  readonly sesiones = computed(() => this.historial.item() ?? []);

  /** Sesiones por día de la semana, de lunes a domingo. */
  readonly semana = computed(() => {
    const totales = [0, 0, 0, 0, 0, 0, 0];
    for (const s of this.sesiones()) {
      const [a, m, d] = s.fecha.slice(0, 10).split('-').map(Number);
      totales[(new Date(a, m - 1, d).getDay() + 6) % 7]++;
    }
    const maximo = Math.max(...totales, 1);
    const idioma = this.i18n.idiomaActual();
    const corto = new Intl.DateTimeFormat(idioma, { weekday: 'short' });
    const largo = new Intl.DateTimeFormat(idioma, { weekday: 'long' });
    return totales.map((total, i) => {
      const fecha = new Date(2024, 0, 1 + i); // 1 de enero de 2024 fue lunes
      return {
        total,
        alto: (total / maximo) * 100,
        corto: corto.format(fecha),
        nombre: largo.format(fecha),
      };
    });
  });

  /** Las tres rutinas más repetidas en esas sesiones. */
  readonly repetidos = computed(() => {
    // Una rutina propia y una del catálogo pueden llamarse igual: se cuentan aparte.
    const totales = new Map<string, { clave: string; nombre: string; total: number }>();
    for (const { entrenamiento: nombre, tipoEntrenamiento } of this.sesiones()) {
      if (!nombre) continue;
      const clave = `${tipoEntrenamiento}|${nombre}`;
      totales.set(clave, { clave, nombre, total: (totales.get(clave)?.total ?? 0) + 1 });
    }
    const orden = [...totales.values()]
      .sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre))
      .slice(0, 3);
    return orden.map((r) => ({ ...r, ancho: (r.total / orden[0].total) * 100 }));
  });

  ngOnInit(): void {
    this.estadisticas.cargar();
    this.historial.cargar();
  }
}
