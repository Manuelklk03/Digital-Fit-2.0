import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Detalle } from '../../compartido/estado';
import { HeaderComponent } from '../../components/header/header';
import { Footer } from '../../components/footer/footer';
import { I18nService } from '../../i18n/i18n.service';
import { EstadisticaUsuario } from '../../models/progreso';
import { EstadisticasService } from '../../services/estadisticas/estadisticas-service';
import { AuthService } from '../../services/auth-service';
import { GuiaInicialService } from '../../services/guia-inicial.service';
import { MisSitiosService } from '../../services/mis-sitios/mis-sitios-service';

interface PasoGuia {
  id: string;
  ruta: string;
  titulo: string;
  detalle: string;
  hecho: boolean;
}

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, HeaderComponent, Footer],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly estadisticasService = inject(EstadisticasService);
  private readonly auth = inject(AuthService);
  private readonly guia = inject(GuiaInicialService);
  private readonly usuario = toSignal(this.auth.usuario$, { initialValue: null });
  readonly usuarioDisponible = computed(() => this.usuario()?.rol === 'USER');

  readonly mostrarGuia = computed(() => {
    const usuario = this.usuario();
    return usuario?.rol === 'USER' && this.guia.estaVisible(usuario.username);
  });

  readonly estadisticas = new Detalle<EstadisticaUsuario>(() =>
    this.estadisticasService.getEstadisticas(),
  );

  private readonly misSitios = inject(MisSitiosService);
  /** Sitios guardados del usuario; `null` mientras no se sabe (o si la consulta falla). */
  private readonly sitiosGuardados = signal<number | null>(null);
  private sitiosPedidos = false;

  /** Los tres pasos de la guía; cada uno se tacha con datos reales, no con un clic. */
  readonly pasos = computed<PasoGuia[]>(() => {
    const g = this.i18n.t().guia;
    const usuario = this.usuario();
    return [
      {
        id: 'sitio',
        ruta: '/explorar',
        titulo: g.explorar,
        detalle: g.explorarDetalle,
        hecho: (this.sitiosGuardados() ?? 0) > 0,
      },
      {
        id: 'entreno',
        ruta: '/entrenar',
        titulo: g.rutina,
        detalle: g.rutinaDetalle,
        hecho: (this.estadisticas.item()?.entrenamientosRealizados ?? 0) > 0,
      },
      {
        id: 'progreso',
        ruta: '/progreso',
        titulo: g.progreso,
        detalle: g.progresoDetalle,
        hecho: usuario ? this.guia.progresoVisto(usuario.username) : false,
      },
    ];
  });
  readonly pasosHechos = computed(() => this.pasos().filter((paso) => paso.hecho).length);
  readonly avance = computed(() =>
    this.i18n
      .t()
      .guia.avance.replace('{hechos}', String(this.pasosHechos()))
      .replace('{total}', String(this.pasos().length)),
  );

  constructor() {
    // Pide los sitios guardados una sola vez, cuando ya se sabe que la sesión es de un USER.
    effect(() => {
      if (!this.usuarioDisponible() || this.sitiosPedidos) return;
      this.sitiosPedidos = true;
      this.misSitios.listar().subscribe({
        next: (pagina) => this.sitiosGuardados.set(pagina.totalElements),
        error: () => this.sitiosGuardados.set(null),
      });
    });
  }

  ngOnInit(): void {
    this.estadisticas.cargar();
  }

  alternarGuia(): void {
    const usuario = this.usuario();
    if (usuario?.rol === 'USER') {
      this.guia.establecerVisible(usuario.username, !this.mostrarGuia());
    }
  }
}
