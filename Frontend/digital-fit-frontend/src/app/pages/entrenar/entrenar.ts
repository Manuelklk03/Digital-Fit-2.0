import { ChangeDetectionStrategy, Component, computed, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { HeaderComponent } from '../../components/header/header';
import { Footer } from '../../components/footer/footer';
import { ButtonComponent, SkeletonComponent } from '../../components/ui';
import { Detalle } from '../../compartido/estado';
import { I18nService } from '../../i18n/i18n.service';
import { fechaLegible, HistorialEntrenamiento } from '../../models/entrenamiento';
import { HistorialEntrenamientosService } from '../../services/entrenamientos/historial-entrenamientos';
import { TEXTOS_EJERCICIOS } from '../../i18n/ejercicios';

@Component({
  selector: 'app-entrenar',
  imports: [RouterLink, HeaderComponent, Footer, ButtonComponent, SkeletonComponent],
  templateUrl: './entrenar.html',
  styleUrls: ['../vistas.css', './entrenar.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntrenarComponent implements OnInit {
  readonly i18n = inject(I18nService);
  protected readonly verEjercicios = computed(
    () => TEXTOS_EJERCICIOS[this.i18n.idiomaActual()].verEjercicios,
  );
  private readonly historial = inject(HistorialEntrenamientosService);

  /** Las tres más recientes: la API devuelve el historial por fecha descendente. */
  readonly entrenos = new Detalle<HistorialEntrenamiento[]>(() =>
    this.historial.getPaginaHistorial(0).pipe(map((pagina) => pagina.content.slice(0, 3))),
  );
  readonly recientes = computed(() => this.entrenos.item() ?? []);

  ngOnInit(): void {
    this.entrenos.cargar();
  }

  fecha(entreno: HistorialEntrenamiento): string {
    return fechaLegible(entreno.fecha, this.i18n.idiomaActual());
  }
}
