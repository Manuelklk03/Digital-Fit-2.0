import { FormsModule } from '@angular/forms';
import { Observable, tap } from 'rxjs';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Aviso, Detalle, ejecutarAccion } from '../../compartido/estado';
import { HeaderComponent } from '../../components/header/header';
import { Footer } from '../../components/footer/footer';
import { AlertComponent, InputDirective, SkeletonComponent } from '../../components/ui';
import { OjoClaveComponent } from '../../components/ojo-clave/ojo-clave';
import { I18nService } from '../../i18n/i18n.service';
import { Idioma } from '../../i18n/i18n.types';
import { UsuarioSesion } from '../../models/entrenamiento';
import { AuthService } from '../../services/auth-service';
import { EstadisticaUsuario } from '../../models/progreso';
import { EstadisticasService } from '../../services/estadisticas/estadisticas-service';
import { RecorridoService } from '../../services/recorrido.service';
import { FotoPerfilService } from '../../services/foto-perfil.service';
import { PREFERENCIAS_TEMA, PreferenciaTema, TemaService } from '../../services/tema.service';

const CLAVE_ESTATUA = 'digitalfit_estatua';

const ESTATUAS = ['estatua-cuerpo', 'estatua-mujer', 'estatua-halterofilo', 'atleta-lanzador'];

@Component({
  selector: 'app-perfil',
  imports: [
    OjoClaveComponent,
    FormsModule,
    HeaderComponent,
    Footer,
    SkeletonComponent,
    AlertComponent,
    InputDirective,
  ],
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
  private readonly fotos = inject(FotoPerfilService);
  /** Sustituye a la estatua en el pedestal. Solo la ve su dueño. */
  readonly foto = signal<string | null>(null);
  readonly cuenta = new Detalle<UsuarioSesion>(() =>
    this.auth.me().pipe(
      tap((u) => {
        this.nombreVisible = u.nombreVisible ?? '';
        if (u.avatar && ESTATUAS.includes(u.avatar)) this.estatua.set(u.avatar);
      }),
    ),
  );
  readonly estatuas = ESTATUAS;
  readonly aviso = new Aviso();
  readonly ocupado = signal(false);

  nombreVisible = '';
  claveActual = '';
  claveNueva = '';
  claveBorrado = '';

  ngOnInit(): void {
    this.cuenta.cargar();
    this.estadisticas.cargar();
    this.fotos.leer().subscribe({
      next: (r) => this.foto.set(r.foto),
      error: () => undefined,
    });
  }

  async elegirFoto(evento: Event): Promise<void> {
    const campo = evento.target as HTMLInputElement;
    const archivo = campo.files?.[0];
    campo.value = ''; // para poder volver a elegir la misma
    if (!archivo) return;
    const t = this.i18n.t().vistas.perfil;
    let datos: string;
    try {
      datos = await this.fotos.reducir(archivo);
    } catch {
      this.aviso.mostrar(t.fotoNoValida, 'error');
      return;
    }
    this.enviar(this.fotos.guardar(datos), t.fotoGuardada, () => this.foto.set(datos));
  }

  quitarFoto(): void {
    const t = this.i18n.t().vistas.perfil;
    this.enviar(this.fotos.quitar(), t.fotoQuitada, () => this.foto.set(null));
  }

  elegirEstatua(estatua: string): void {
    this.estatua.set(estatua);
    try {
      localStorage.setItem(CLAVE_ESTATUA, estatua);
    } catch {
      // Sin almacenamiento, la elección dura lo que la página.
    }
  }

  nombreEstatua(estatua: string): string {
    const t = this.i18n.t().vistas.perfil;
    const nombres: Record<string, string> = {
      'estatua-cuerpo': t.estatuaEl,
      'estatua-mujer': t.estatuaElla,
      'estatua-halterofilo': t.estatuaFuerza,
      'atleta-lanzador': t.estatuaJabalina,
    };
    return nombres[estatua];
  }

  guardarPerfil(): void {
    const t = this.i18n.t().vistas.perfil;
    this.enviar(
      this.auth.actualizarPerfil({
        nombreVisible: this.nombreVisible.trim(),
        avatar: this.estatua(),
      }),
      t.perfilGuardado,
      () => this.cuenta.cargar(),
    );
  }

  cambiarClave(): void {
    const t = this.i18n.t().vistas.perfil;
    if (this.claveNueva.length < 6 || !this.claveActual) {
      this.aviso.mostrar(t.claveCorta, 'error');
      return;
    }
    this.enviar(
      this.auth.cambiarPassword(this.claveActual, this.claveNueva),
      t.claveCambiada,
      () => {
        this.claveActual = '';
        this.claveNueva = '';
      },
    );
  }

  borrarCuenta(): void {
    const t = this.i18n.t().vistas.perfil;
    if (!this.claveBorrado || !confirm(t.confirmarBorrado)) return;
    this.enviar(this.auth.borrarCuenta(this.claveBorrado), t.cuentaBorrada, () => {
      void this.router.navigate(['/inicio']);
    });
  }

  private enviar(peticion: Observable<unknown>, exito: string, alExito: () => void): void {
    this.ocupado.set(true);
    ejecutarAccion(peticion, {
      aviso: this.aviso,
      exito,
      error: this.i18n.t().vistas.perfil.errorGuardar,
      alTerminar: () => this.ocupado.set(false),
      alExito,
    });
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
    const guardada = localStorage.getItem(CLAVE_ESTATUA);
    return guardada && ESTATUAS.includes(guardada) ? guardada : 'estatua-cuerpo';
  } catch {
    return 'estatua-cuerpo';
  }
}
