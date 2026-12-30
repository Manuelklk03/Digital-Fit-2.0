import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EncabezadoPaginaComponent } from '../../compartido/encabezado-pagina';
import { EstadoListadoComponent } from '../../compartido/estado-listado';
import { Aviso, ejecutarAccion, ListadoPaginado } from '../../compartido/estado';
import { urlComoLlegar } from '../../compartido/datos-osm';
import { Footer } from '../../components/footer/footer';
import { HeaderComponent } from '../../components/header/header';
import {
  AlertComponent,
  BadgeComponent,
  ButtonComponent,
  CardComponent,
} from '../../components/ui';
import { I18nService } from '../../i18n/i18n.service';
import { EstadoMiSitio, MiSitio } from '../../models/mis-sitio';
import { MisSitiosService } from '../../services/mis-sitios/mis-sitios-service';

export type FiltroEstado = EstadoMiSitio | 'TODOS';

const ESTADOS: EstadoMiSitio[] = ['FAVORITO', 'HABITUAL', 'PENDIENTE'];

/** Lista de los sitios guardados por el usuario: cambiar estado, editar la nota, actualizar los datos o quitarlos. */
@Component({
  selector: 'app-mis-sitios',
  imports: [
    DatePipe,
    RouterLink,
    HeaderComponent,
    Footer,
    AlertComponent,
    BadgeComponent,
    ButtonComponent,
    CardComponent,
    EncabezadoPaginaComponent,
    EstadoListadoComponent,
  ],
  styleUrls: ['../../compartido/pagina.css', './mis-sitios.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let t = i18n.t().misSitios.vista;
    <app-header />

    <main class="pagina" id="contenido-principal">
      <app-encabezado-pagina
        lamina="templo-columnas"
        [badge]="t.badge"
        [titulo]="t.titulo"
        [subtitulo]="t.subtitulo"
      >
        <a df-button variant="outline" routerLink="/explorar">{{ t.irAExplorar }}</a>
      </app-encabezado-pagina>

      @if (aviso.actual(); as a) {
        <app-alert [tipo]="a.tipo" (cerrar)="aviso.cerrar()">{{ a.texto }}</app-alert>
      }

      <section class="listado" aria-labelledby="titulo-listado">
        <h2 id="titulo-listado" class="sr-only">{{ t.titulo }}</h2>
        <div class="listado-cabecera">
          <div class="filtro-estado" role="group" [attr.aria-label]="t.filtroAria">
            @for (opcion of opciones; track opcion) {
              <button
                type="button"
                class="chip-estado"
                [class.activo]="filtro() === opcion"
                [attr.aria-pressed]="filtro() === opcion"
                (click)="cambiarFiltro(opcion)"
              >
                {{ etiquetaEstado(opcion) }}
              </button>
            }
          </div>
          <p class="total" aria-live="polite">
            @if (listado.pagina(); as p) {
              {{ t.total }}: <strong>{{ p.totalElements }}</strong>
            }
          </p>
        </div>

        <app-estado-listado
          [listado]="listado"
          [vacio]="filtro() === 'TODOS' ? t.vacio : t.vacioFiltro"
        >
          @if (filtro() === 'TODOS') {
            <a vacio df-button variant="outline" size="sm" routerLink="/explorar">{{
              t.irAExplorar
            }}</a>
          }
          <div class="rejilla" [attr.aria-busy]="listado.recargando()">
            @for (sitio of listado.items(); track sitio.id) {
              <article df-card class="sitio">
                <h3>{{ sitio.nombre }}</h3>
                @if (sitio.direccion) {
                  <p class="direccion">{{ sitio.direccion }}</p>
                }
                <div class="marcas">
                  @if (!sitio.verificado) {
                    <span df-badge variant="warning">{{ t.sinVerificar }}</span>
                  }
                  @if (sitio.referenciaObsoleta) {
                    <span df-badge variant="danger" [title]="sitio.motivoObsolescencia ?? ''">{{
                      t.obsoleto
                    }}</span>
                  }
                </div>
                <p class="fecha">
                  {{ t.actualizadoEl }} {{ sitio.fechaActualizacionOsm | date: 'dd/MM/yyyy' }}
                </p>

                <label class="campo" [for]="'estado-' + sitio.id">{{ t.estadoEtiqueta }}</label>
                <select
                  [id]="'estado-' + sitio.id"
                  [value]="sitio.estado"
                  [disabled]="ocupado() === sitio.id"
                  (change)="cambiarEstado(sitio, $any($event.target).value)"
                >
                  @for (e of estados; track e) {
                    <option [value]="e" [selected]="e === sitio.estado">
                      {{ etiquetaEstado(e) }}
                    </option>
                  }
                </select>

                <label class="campo" [for]="'nota-' + sitio.id">{{ t.notaEtiqueta }}</label>
                <textarea
                  #nota
                  [id]="'nota-' + sitio.id"
                  rows="2"
                  maxlength="1000"
                  [value]="sitio.notaPrivada ?? ''"
                ></textarea>

                <div class="acciones">
                  <a
                    df-button
                    size="sm"
                    target="_blank"
                    rel="noopener noreferrer"
                    [href]="urlComoLlegar(sitio.latitud, sitio.longitud)"
                  >
                    {{ i18n.t().fichaSitio.abrirGoogle }}
                  </a>
                  <button
                    df-button
                    variant="secondary"
                    size="sm"
                    type="button"
                    [disabled]="ocupado() === sitio.id"
                    (click)="guardarNota(sitio, nota.value)"
                  >
                    {{ t.guardarNota }}
                  </button>
                  @if (sitio.tipoReferencia === 'OSM') {
                    <button
                      df-button
                      variant="outline"
                      size="sm"
                      type="button"
                      [disabled]="ocupado() === sitio.id"
                      (click)="refrescar(sitio)"
                    >
                      {{ t.refrescar }}
                    </button>
                  }
                  <button
                    df-button
                    variant="danger"
                    size="sm"
                    type="button"
                    [disabled]="ocupado() === sitio.id"
                    (click)="borrar(sitio)"
                  >
                    {{ t.borrar }}
                  </button>
                </div>
              </article>
            }
          </div>
        </app-estado-listado>
      </section>
    </main>
    <app-footer />
  `,
})
export class MisSitiosComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly servicio = inject(MisSitiosService);

  readonly estados = ESTADOS;
  protected readonly urlComoLlegar = urlComoLlegar;
  readonly opciones: FiltroEstado[] = ['TODOS', ...ESTADOS];
  readonly filtro = signal<FiltroEstado>('TODOS');
  readonly ocupado = signal<number | null>(null);
  readonly aviso = new Aviso();
  readonly listado = new ListadoPaginado<MiSitio>((page) =>
    this.servicio.listar(
      this.filtro() === 'TODOS' ? undefined : (this.filtro() as EstadoMiSitio),
      page,
    ),
  );

  ngOnInit(): void {
    this.listado.cargar();
  }

  etiquetaEstado(estado: FiltroEstado): string {
    const t = this.i18n.t().misSitios.vista;
    const etiquetas: Record<FiltroEstado, string> = {
      TODOS: t.filtroTodos,
      FAVORITO: t.favorito,
      HABITUAL: t.habitual,
      PENDIENTE: t.pendiente,
    };
    return etiquetas[estado];
  }

  cambiarFiltro(filtro: FiltroEstado): void {
    this.filtro.set(filtro);
    this.listado.cargar(0);
  }

  cambiarEstado(sitio: MiSitio, estado: EstadoMiSitio): void {
    this.actualizar(
      sitio,
      { estado, notaPrivada: sitio.notaPrivada },
      this.i18n.t().misSitios.vista.okEstado,
    );
  }

  guardarNota(sitio: MiSitio, texto: string): void {
    this.actualizar(
      sitio,
      { estado: sitio.estado, notaPrivada: texto.trim() || null },
      this.i18n.t().misSitios.vista.okNota,
    );
  }

  refrescar(sitio: MiSitio): void {
    const t = this.i18n.t().misSitios.vista;
    this.ocupado.set(sitio.id);
    ejecutarAccion(this.servicio.refrescar(sitio.id), {
      aviso: this.aviso,
      exito: t.okRefrescar,
      error: t.error,
      alExito: () => this.listado.recargar(),
      alTerminar: () => this.ocupado.set(null),
    });
  }

  borrar(sitio: MiSitio): void {
    const t = this.i18n.t().misSitios.vista;
    if (!confirm(t.confirmarBorrar)) {
      return;
    }
    this.ocupado.set(sitio.id);
    ejecutarAccion(this.servicio.borrar(sitio.id), {
      aviso: this.aviso,
      exito: t.okBorrar,
      error: t.error,
      alExito: () => this.listado.recargar(),
      alTerminar: () => this.ocupado.set(null),
    });
  }

  private actualizar(
    sitio: MiSitio,
    cambios: { estado: EstadoMiSitio; notaPrivada: string | null },
    exito: string,
  ): void {
    this.ocupado.set(sitio.id);
    ejecutarAccion(this.servicio.actualizar(sitio.id, cambios), {
      aviso: this.aviso,
      exito,
      error: this.i18n.t().misSitios.vista.error,
      alExito: () => this.listado.recargar(),
      alTerminar: () => this.ocupado.set(null),
    });
  }
}
