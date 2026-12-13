import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { BadgeComponent, ButtonComponent, InputDirective } from '../../components/ui';
import { I18nService } from '../../i18n/i18n.service';
import { AvisoSitioPublico } from '../../models/aviso-sitio';
import { AvisosSitiosService } from '../../services/avisos-sitios/avisos-sitios-service';
import { MisSitiosService } from '../../services/mis-sitios/mis-sitios-service';

/** Códigos de actividad que acepta el backend al crear un aviso (todos menos TODOS y JUEGOS_MESA). */
export const ACTIVIDADES_AVISO = [
  'GIMNASIO',
  'CALISTENIA',
  'POLIDEPORTIVO',
  'PISCINA',
  'PING_PONG',
  'PADEL',
  'TENIS',
  'SKATE',
  'ESCALADA',
  'OTRO',
] as const;

/**
 * Avisos «Sin verificar» de la zona que se está viendo en Explorar: sitios que faltan en OpenStreetMap.
 * Van aparte de los resultados de OSM y siempre marcados como no verificados.
 */
@Component({
  selector: 'app-avisos-zona',
  imports: [FormsModule, BadgeComponent, ButtonComponent, InputDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './avisos-zona.css',
  template: `
    @let t = i18n.t().avisosZona;
    <section class="avisos" aria-labelledby="titulo-avisos">
      <h3 id="titulo-avisos">{{ t.titulo }}</h3>
      <p class="intro">{{ t.descripcion }}</p>

      @switch (estado()) {
        @case ('cargando') {
          <p role="status">{{ t.cargando }}</p>
        }
        @case ('error') {
          <div role="alert">
            <p>{{ t.error }}</p>
            <button df-button variant="outline" size="sm" type="button" (click)="cargar()">
              {{ t.reintentar }}
            </button>
          </div>
        }
        @default {
          @if (avisos().length === 0) {
            <p>{{ t.vacio }}</p>
          }
          <ul class="lista-avisos">
            @for (aviso of avisos(); track aviso.id) {
              <li class="aviso">
                <strong>{{ aviso.nombre }}</strong>
                <span df-badge variant="warning">{{ aviso.marca }}</span>
                <span class="actividad">{{ etiquetaActividad(aviso.actividad) }}</span>
                @if (aviso.direccionAproximada) {
                  <span class="direccion">{{ aviso.direccionAproximada }}</span>
                }
                @if (aviso.distanciaKm !== null) {
                  <span class="distancia">{{
                    t.distancia.replace('{km}', aviso.distanciaKm.toFixed(1))
                  }}</span>
                }
                @if (sesion()) {
                  <button
                    df-button
                    variant="secondary"
                    size="sm"
                    type="button"
                    [disabled]="guardando() === aviso.id || estaGuardado(aviso)"
                    (click)="guardar(aviso)"
                  >
                    {{ estaGuardado(aviso) ? t.guardado : t.guardar }}
                  </button>
                  <button
                    df-button
                    variant="outline"
                    size="sm"
                    type="button"
                    (click)="abrirReporte(aviso.id)"
                  >
                    {{ t.reportar }}
                  </button>
                }
                @if (reportando() === aviso.id) {
                  <form class="form-reporte" (ngSubmit)="reportar(aviso)">
                    <label [for]="'motivo-' + aviso.id">{{ t.motivoReporte }}</label>
                    <textarea
                      [id]="'motivo-' + aviso.id"
                      name="motivo"
                      rows="2"
                      minlength="5"
                      maxlength="300"
                      [ngModel]="motivo()"
                      (ngModelChange)="motivo.set($event)"
                    ></textarea>
                    <div class="acciones">
                      <button
                        df-button
                        variant="danger"
                        size="sm"
                        type="submit"
                        [disabled]="motivo().trim().length < 5"
                      >
                        {{ t.enviarReporte }}
                      </button>
                      <button
                        df-button
                        variant="outline"
                        size="sm"
                        type="button"
                        (click)="reportando.set(null)"
                      >
                        {{ t.cancelar }}
                      </button>
                    </div>
                  </form>
                }
              </li>
            }
          </ul>
        }
      }

      <output class="mensaje" aria-live="polite">
        @if (mensaje(); as m) {
          <span [class.error]="m.error">{{ m.texto }}</span>
        }
      </output>

      @if (sesion()) {
        @if (!formAbierto()) {
          <button df-button variant="outline" size="sm" type="button" (click)="abrirForm()">
            {{ t.anadir }}
          </button>
        } @else {
          <form class="form-aviso" (ngSubmit)="enviar()" #form="ngForm">
            <h4>{{ t.formTitulo }}</h4>
            <label for="aviso-nombre">{{ t.nombre }}</label>
            <input
              df-input
              id="aviso-nombre"
              name="nombre"
              required
              minlength="3"
              maxlength="120"
              [ngModel]="nombre()"
              (ngModelChange)="nombre.set($event)"
            />
            <label for="aviso-actividad">{{ t.actividad }}</label>
            <select
              df-input
              id="aviso-actividad"
              name="actividad"
              [ngModel]="actividad()"
              (ngModelChange)="actividad.set($event)"
            >
              @for (a of actividades; track a) {
                <option [value]="a">{{ etiquetaActividad(a) }}</option>
              }
            </select>
            <label for="aviso-direccion">{{ t.direccion }}</label>
            <input
              df-input
              id="aviso-direccion"
              name="direccion"
              maxlength="255"
              [ngModel]="direccion()"
              (ngModelChange)="direccion.set($event)"
            />
            <label for="aviso-nota">{{ t.nota }}</label>
            <textarea
              id="aviso-nota"
              name="nota"
              rows="2"
              maxlength="500"
              [ngModel]="nota()"
              (ngModelChange)="nota.set($event)"
            ></textarea>
            <p class="ayuda">{{ t.ayudaUbicacion }}</p>
            <div class="acciones">
              <button
                df-button
                variant="primary"
                size="sm"
                type="submit"
                [loading]="enviando()"
                [disabled]="enviando() || nombre().trim().length < 3"
              >
                {{ t.enviar }}
              </button>
              <button df-button variant="outline" size="sm" type="button" (click)="cerrarForm()">
                {{ t.cancelar }}
              </button>
            </div>
          </form>
        }
      }
    </section>
  `,
})
export class AvisosZonaComponent {
  readonly i18n = inject(I18nService);
  private readonly avisosService = inject(AvisosSitiosService);
  private readonly misSitiosService = inject(MisSitiosService);

  readonly lat = input.required<number>();
  readonly lon = input.required<number>();
  readonly radioKm = input.required<number>();
  /** Código de actividad o `TODOS`. */
  readonly filtroActividad = input<string>('TODOS');
  readonly sesion = input(false);

  readonly actividades = ACTIVIDADES_AVISO;
  readonly avisos = signal<AvisoSitioPublico[]>([]);
  readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  readonly guardadosIds = signal<ReadonlySet<number>>(new Set());
  readonly guardando = signal<number | null>(null);
  readonly mensaje = signal<{ texto: string; error: boolean } | null>(null);

  readonly reportando = signal<number | null>(null);
  readonly motivo = signal('');
  readonly formAbierto = signal(false);
  readonly enviando = signal(false);
  readonly nombre = signal('');
  readonly actividad = signal<string>('OTRO');
  readonly direccion = signal('');
  readonly nota = signal('');

  constructor() {
    effect(() => {
      this.lat();
      this.lon();
      this.radioKm();
      this.filtroActividad();
      this.cargar();
    });
    effect(() => {
      if (this.sesion()) {
        this.cargarGuardados();
      }
    });
  }

  etiquetaActividad(codigo: string): string {
    const t = this.i18n.t().actividades as Record<string, string>;
    const claves: Record<string, string> = {
      PING_PONG: 'pingPong',
      PADEL: 'padel',
      TENIS: 'tenis',
      SKATE: 'skate',
      ESCALADA: 'escalada',
      GIMNASIO: 'gimnasio',
      CALISTENIA: 'calistenia',
      POLIDEPORTIVO: 'polideportivo',
      PISCINA: 'piscina',
      OTRO: 'otro',
    };
    return t[claves[codigo]] ?? codigo;
  }

  cargar(): void {
    this.estado.set('cargando');
    const filtro = this.filtroActividad();
    this.avisosService
      .cercanos(this.lat(), this.lon(), this.radioKm(), filtro === 'TODOS' ? undefined : filtro)
      .subscribe({
        next: (avisos) => {
          this.avisos.set(avisos);
          this.estado.set('listo');
        },
        error: () => this.estado.set('error'),
      });
  }

  estaGuardado(aviso: AvisoSitioPublico): boolean {
    return this.guardadosIds().has(aviso.id);
  }

  private cargarGuardados(): void {
    // shortcut: solo los 100 primeros guardados marcan «Guardado»
    this.misSitiosService.todos().subscribe({
      next: (sitios) =>
        this.guardadosIds.set(
          new Set(
            sitios
              .filter((s) => s.tipoReferencia === 'AVISO_SIN_VERIFICAR' && s.avisoId !== null)
              .map((s) => s.avisoId as number),
          ),
        ),
      error: () => this.guardadosIds.set(new Set()),
    });
  }

  guardar(aviso: AvisoSitioPublico): void {
    if (this.guardando() !== null) return;
    const t = this.i18n.t().avisosZona;
    this.guardando.set(aviso.id);
    this.misSitiosService.guardar({ avisoId: aviso.id, estado: 'FAVORITO' }).subscribe({
      next: () => this.alGuardar(aviso.id, t.okGuardar),
      error: (err: HttpErrorResponse) => {
        if (err.status === 409) {
          this.alGuardar(aviso.id, t.okGuardar);
          return;
        }
        this.guardando.set(null);
        this.mensaje.set({
          texto: err.status === 429 ? t.errorLimite : t.errorGenerico,
          error: true,
        });
      },
    });
  }

  private alGuardar(id: number, texto: string): void {
    this.guardadosIds.update((s) => new Set(s).add(id));
    this.guardando.set(null);
    this.mensaje.set({ texto, error: false });
  }

  abrirReporte(id: number): void {
    this.mensaje.set(null);
    this.motivo.set('');
    this.reportando.set(id);
  }

  reportar(aviso: AvisoSitioPublico): void {
    const motivo = this.motivo().trim();
    if (motivo.length < 5) return;
    const t = this.i18n.t().avisosZona;
    this.avisosService.reportar(aviso.id, motivo).subscribe({
      next: () => {
        this.reportando.set(null);
        this.mensaje.set({ texto: t.okReporte, error: false });
      },
      error: (err: HttpErrorResponse) => {
        const porEstado: Record<number, string> = { 409: t.errorYaReportado, 429: t.errorLimite };
        this.reportando.set(null);
        this.mensaje.set({ texto: porEstado[err.status] ?? t.errorGenerico, error: true });
      },
    });
  }

  abrirForm(): void {
    this.mensaje.set(null);
    this.formAbierto.set(true);
  }

  cerrarForm(): void {
    this.formAbierto.set(false);
  }

  enviar(): void {
    const nombre = this.nombre().trim();
    if (nombre.length < 3 || this.enviando()) return;
    const t = this.i18n.t().avisosZona;
    this.enviando.set(true);
    this.avisosService
      .crear({
        nombre,
        actividad: this.actividad(),
        latitud: this.lat(),
        longitud: this.lon(),
        direccionAproximada: this.direccion().trim() || null,
        notaAutor: this.nota().trim() || null,
      })
      .subscribe({
        next: () => {
          this.enviando.set(false);
          this.nombre.set('');
          this.direccion.set('');
          this.nota.set('');
          this.formAbierto.set(false);
          this.mensaje.set({ texto: t.okCrear, error: false });
          this.cargar();
        },
        error: (err: HttpErrorResponse) => {
          this.enviando.set(false);
          const porEstado: Record<number, string> = { 409: t.errorDuplicado, 429: t.errorLimite };
          this.mensaje.set({ texto: porEstado[err.status] ?? t.errorGenerico, error: true });
        },
      });
  }
}
