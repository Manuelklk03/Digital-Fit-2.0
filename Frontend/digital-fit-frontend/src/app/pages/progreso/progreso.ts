import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { filter, take } from 'rxjs';
import { Detalle } from '../../compartido/estado';
import { HeaderComponent } from '../../components/header/header';
import { Footer } from '../../components/footer/footer';
import { I18nService } from '../../i18n/i18n.service';
import { EstadisticaUsuario } from '../../models/progreso';
import { EstadisticasService } from '../../services/estadisticas/estadisticas-service';
import { AuthService } from '../../services/auth-service';
import { GuiaInicialService } from '../../services/guia-inicial.service';

@Component({
  selector: 'app-progreso',
  imports: [RouterLink, HeaderComponent, Footer],
  templateUrl: './progreso.html',
  styleUrl: '../vistas.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgresoComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly estadisticasService = inject(EstadisticasService);
  readonly estadisticas = new Detalle<EstadisticaUsuario>(() =>
    this.estadisticasService.getEstadisticas(),
  );

  private readonly auth = inject(AuthService);
  private readonly guia = inject(GuiaInicialService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.estadisticas.cargar();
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
}
