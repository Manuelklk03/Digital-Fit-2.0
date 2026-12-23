import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  OnInit,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Detalle } from '../../compartido/estado';
import { ButtonComponent, SkeletonComponent } from '../../components/ui';
import { HeaderComponent } from '../../components/header/header';
import { Footer } from '../../components/footer/footer';
import { I18nService } from '../../i18n/i18n.service';
import { nombrePublico, HistorialEntrenamiento } from '../../models/entrenamiento';
import { EstadoMiSitio, MiSitio } from '../../models/mis-sitio';
import { PaginaResponse } from '../../models/pagina-response';
import { EstadisticaUsuario } from '../../models/progreso';
import { EstadisticasService } from '../../services/estadisticas/estadisticas-service';
import { HistorialEntrenamientosService } from '../../services/entrenamientos/historial-entrenamientos';
import { AuthService } from '../../services/auth-service';
import { MisSitiosService } from '../../services/mis-sitios/mis-sitios-service';
import { QuincenaComponent } from './quincena';

/** Cuántos elementos recientes se enseñan en cada bloque de «Hoy». */
const RECIENTES = 3;

@Component({
  selector: 'app-dashboard',
  imports: [
    RouterLink,
    HeaderComponent,
    Footer,
    ButtonComponent,
    SkeletonComponent,
    QuincenaComponent,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly estadisticasService = inject(EstadisticasService);
  private readonly historial = inject(HistorialEntrenamientosService);
  private readonly misSitios = inject(MisSitiosService);
  private readonly auth = inject(AuthService);
  private readonly usuario = toSignal(this.auth.usuario$, { initialValue: null });
  readonly usuarioDisponible = computed(() => this.usuario()?.rol === 'USER');
  readonly nombre = computed(() => {
    const u = this.usuario();
    return u ? nombrePublico(u) : '';
  });

  readonly estadisticas = new Detalle<EstadisticaUsuario>(() =>
    this.estadisticasService.getEstadisticas(),
  );
  /** Primera página del historial (100, del más nuevo al más antiguo): basta para la quincena. */
  readonly entrenos = new Detalle<HistorialEntrenamiento[]>(() =>
    this.historial.getHistorialReciente().pipe(map((pagina) => pagina.content)),
  );
  readonly entrenosRecientes = computed(() => this.entrenos.item()?.slice(0, RECIENTES) ?? []);
  readonly sitios = new Detalle<PaginaResponse<MiSitio>>(() => this.misSitios.listar());
  readonly sitiosRecientes = computed(() => this.sitios.item()?.content.slice(0, RECIENTES) ?? []);

  /** Sitios guardados; `null` mientras no se sabe (o si la consulta falla). */
  private readonly sitiosGuardados = computed(() => this.sitios.item()?.totalElements ?? null);
  readonly sitiosGuardadosTexto = computed(() => {
    const total = this.sitiosGuardados();
    return total === null ? '—' : String(total);
  });
  private datosPedidos = false;

  private readonly hora = new Date().getHours();
  readonly saludo = computed(() => {
    const t = this.i18n.t().dashboard;
    return this.hora < 13 ? t.saludoManana : this.hora < 20 ? t.saludoTarde : t.saludoNoche;
  });

  /** «Buenos días, ana»: se construye aquí para que el HTML no meta espacios antes de la coma. */
  readonly tituloSaludo = computed(() =>
    this.nombre() ? `${this.saludo()}, ${this.nombre()}` : this.saludo(),
  );

  /** La acción grande de la portada cambia con lo que ya has hecho. */
  readonly accionPrincipal = computed(() => {
    const t = this.i18n.t().dashboard;
    const entrenos = this.estadisticas.item()?.entrenamientosRealizados;
    if (entrenos === 0) return { ruta: '/entrenar', texto: t.accionPrimerEntreno };
    if (entrenos !== undefined && this.sitiosGuardados() === 0) {
      return { ruta: '/explorar', texto: t.accionPrimerSitio };
    }
    return { ruta: '/entrenar', texto: t.accionEntrenar };
  });

  constructor() {
    // Pide entrenos y sitios una sola vez, cuando ya se sabe que la sesión es de un USER.
    effect(() => {
      if (!this.usuarioDisponible() || this.datosPedidos) return;
      this.datosPedidos = true;
      this.entrenos.cargar();
      this.sitios.cargar();
    });
  }

  ngOnInit(): void {
    this.estadisticas.cargar();
  }

  /** «12 dic» en el idioma de la interfaz; si la fecha no se entiende, se deja tal cual. */
  formatoFecha(fecha: string): string {
    const parseada = new Date(fecha.replace(' ', 'T'));
    return Number.isNaN(parseada.getTime())
      ? fecha
      : parseada.toLocaleDateString(this.i18n.idiomaActual(), { day: 'numeric', month: 'short' });
  }

  etiquetaEstado(estado: EstadoMiSitio): string {
    const t = this.i18n.t().misSitios.vista;
    return estado === 'FAVORITO' ? t.favorito : estado === 'HABITUAL' ? t.habitual : t.pendiente;
  }
}
