import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { filter, map, take } from 'rxjs';
import { Detalle } from '../../compartido/estado';
import { HeaderComponent } from '../../components/header/header';
import { Footer } from '../../components/footer/footer';
import { ButtonComponent, SkeletonComponent } from '../../components/ui';
import { I18nService } from '../../i18n/i18n.service';
import { HistorialEntrenamiento } from '../../models/entrenamiento';
import { EstadisticaUsuario } from '../../models/progreso';
import { EstadisticasService } from '../../services/estadisticas/estadisticas-service';
import { HistorialEntrenamientosService } from '../../services/entrenamientos/historial-entrenamientos';
import { AuthService } from '../../services/auth-service';
import { GuiaInicialService } from '../../services/guia-inicial.service';

/** Cuántas sesiones recientes se comparan en el gráfico de barras. */
const SESIONES_EN_GRAFICO = 8;

@Component({
  selector: 'app-progreso',
  imports: [DecimalPipe, RouterLink, HeaderComponent, Footer, ButtonComponent, SkeletonComponent],
  templateUrl: './progreso.html',
  styleUrls: ['../vistas.css', './progreso.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgresoComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly estadisticasService = inject(EstadisticasService);
  private readonly historial = inject(HistorialEntrenamientosService);
  readonly estadisticas = new Detalle<EstadisticaUsuario>(() =>
    this.estadisticasService.getEstadisticas(),
  );
  /** Las últimas sesiones salen del mismo historial que ya consulta el usuario: sin series inventadas. */
  readonly entrenos = new Detalle<HistorialEntrenamiento[]>(() =>
    this.historial
      .getPaginaHistorial(0)
      .pipe(map((pagina) => pagina.content.slice(0, SESIONES_EN_GRAFICO))),
  );

  private readonly auth = inject(AuthService);
  private readonly guia = inject(GuiaInicialService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly maxMinutos = computed(() =>
    Math.max(1, ...(this.entrenos.item() ?? []).map((entreno) => entreno.duracionEnMinutos)),
  );

  ngOnInit(): void {
    this.estadisticas.cargar();
    this.entrenos.cargar();
    // Tacha el tercer paso de la guía inicial cuando se abre esta pantalla con sesión de USER.
    // El usuario puede tardar en llegar: se espera al primero que no sea nulo y se cancela al salir.
    this.auth.usuario$
      .pipe(
        filter((usuario) => usuario !== null),
        take(1),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((usuario) => {
        if (usuario.rol === 'USER') this.guia.marcarProgresoVisto(usuario.username);
      });
  }

  /** Ancho de la barra respecto a la sesión más larga; mínimo visible para que una sesión corta no desaparezca. */
  ancho(entreno: HistorialEntrenamiento): number {
    return Math.max(4, Math.round((entreno.duracionEnMinutos / this.maxMinutos()) * 100));
  }

  formatoFecha(fecha: string): string {
    const parseada = new Date(fecha.replace(' ', 'T'));
    return Number.isNaN(parseada.getTime())
      ? fecha
      : parseada.toLocaleDateString(this.i18n.idiomaActual(), { day: 'numeric', month: 'short' });
  }

  /** El backend manda `null` o «N/A» cuando todavía no hay historial. */
  masRealizado(datos: EstadisticaUsuario): string | null {
    const nombre = datos.entrenamientoMasRealizado;
    return nombre && nombre !== 'N/A' ? nombre : null;
  }
}
