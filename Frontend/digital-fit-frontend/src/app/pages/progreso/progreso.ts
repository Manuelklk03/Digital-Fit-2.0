import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Detalle } from '../../compartido/estado';
import { HeaderComponent } from '../../components/header/header';
import { Footer } from '../../components/footer/footer';
import { ButtonComponent, SkeletonComponent } from '../../components/ui';
import { I18nService } from '../../i18n/i18n.service';
import { HistorialEntrenamiento } from '../../models/entrenamiento';
import { EstadisticaUsuario } from '../../models/progreso';
import { EstadisticasService } from '../../services/estadisticas/estadisticas-service';
import { HistorialEntrenamientosService } from '../../services/entrenamientos/historial-entrenamientos';
import { QuincenaComponent } from '../dashboard/quincena';

@Component({
  selector: 'app-progreso',
  imports: [
    DecimalPipe,
    RouterLink,
    HeaderComponent,
    Footer,
    ButtonComponent,
    SkeletonComponent,
    QuincenaComponent,
  ],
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
    this.historial.getHistorialReciente().pipe(map((pagina) => pagina.content)),
  );

  ngOnInit(): void {
    this.estadisticas.cargar();
    this.entrenos.cargar();
  }

  /** El backend manda `null` o «N/A» cuando todavía no hay historial. */
  masRealizado(datos: EstadisticaUsuario): string | null {
    const nombre = datos.entrenamientoMasRealizado;
    return nombre && nombre !== 'N/A' ? nombre : null;
  }
}
