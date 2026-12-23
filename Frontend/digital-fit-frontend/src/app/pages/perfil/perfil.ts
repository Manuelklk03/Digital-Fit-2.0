import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Detalle } from '../../compartido/estado';
import { HeaderComponent } from '../../components/header/header';
import { Footer } from '../../components/footer/footer';
import { SkeletonComponent } from '../../components/ui';
import { I18nService } from '../../i18n/i18n.service';
import { Idioma } from '../../i18n/i18n.types';
import { UsuarioSesion } from '../../models/entrenamiento';
import { AuthService } from '../../services/auth-service';
import { EstadisticaUsuario } from '../../models/progreso';
import { EstadisticasService } from '../../services/estadisticas/estadisticas-service';
import { RecorridoService } from '../../services/recorrido.service';
import { PREFERENCIAS_TEMA, PreferenciaTema, TemaService } from '../../services/tema.service';

const CLAVE_ESTATUA = 'digitalfit_estatua';

@Component({
  selector: 'app-perfil',
  imports: [HeaderComponent, Footer, SkeletonComponent],
  templateUrl: './perfil.html',
  styleUrls: ['../vistas.css', './perfil.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PerfilComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly tema = inject(TemaService);
  readonly opcionesTema = PREFERENCIAS_TEMA;
  private readonly auth = inject(AuthService);
  private readonly recorrido = inject(RecorridoService);
  private readonly router = inject(Router);
  private readonly estadisticasService = inject(EstadisticasService);
  /** Solo adorna el pedestal: si falla, no se muestra nada. */
  readonly estadisticas = new Detalle<EstadisticaUsuario>(() =>
    this.estadisticasService.getEstadisticas(),
  );
  readonly estatua = signal(leerEstatua());
  readonly cuenta = new Detalle<UsuarioSesion>(() => this.auth.me());

  ngOnInit(): void {
    this.cuenta.cargar();
    this.estadisticas.cargar();
  }

  elegirEstatua(estatua: string): void {
    this.estatua.set(estatua);
    try {
      localStorage.setItem(CLAVE_ESTATUA, estatua);
    } catch {
      // Sin almacenamiento, la elección dura lo que la página.
    }
  }

  cambiarIdioma(idioma: Idioma): void {
    this.i18n.cambiarIdioma(idioma);
  }

  /** Mismos textos que el selector de la cabecera. */
  etiquetaTema(preferencia: PreferenciaTema): string {
    const h = this.i18n.t().header;
    return { sistema: h.temaSistema, claro: h.temaClaro, oscuro: h.temaOscuro }[preferencia];
  }

  repetirRecorrido(): void {
    const usuario = this.cuenta.item();
    if (usuario?.rol !== 'USER') return;
    this.recorrido.empezar(usuario.username);
    void this.router.navigate(['/inicio']);
  }
}

function leerEstatua(): string {
  try {
    return localStorage.getItem(CLAVE_ESTATUA) === 'estatua-mujer'
      ? 'estatua-mujer'
      : 'estatua-cuerpo';
  } catch {
    return 'estatua-cuerpo';
  }
}
