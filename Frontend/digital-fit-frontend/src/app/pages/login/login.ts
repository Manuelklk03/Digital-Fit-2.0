import { TEXTOS_TERMINOS } from '../../i18n/terminos';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  OnDestroy,
  OnInit,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MarcaComponent } from '../../components/marca/marca';
import { AlertComponent, InputDirective } from '../../components/ui';
import { AuthService } from '../../services/auth-service';
import { pintarCaptcha } from '../../services/turnstile';
import { I18nService } from '../../i18n/i18n.service';
import { Idioma } from '../../i18n/i18n.types';
import { destinoTrasLogin } from '../../guards/retorno-login';
import { EntradaService } from '../../entrada/entrada.service';
import { EntradaTemploComponent } from '../../entrada/entrada-templo';
import { EntradaLigeraComponent } from '../../entrada/entrada-ligera';

@Component({
  selector: 'app-login',
  imports: [
    EntradaTemploComponent,
    EntradaLigeraComponent,
    FormsModule,
    RouterLink,
    MarcaComponent,
    InputDirective,
    AlertComponent,
  ],
  templateUrl: './login.html',
  styleUrl: './login.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent implements OnInit, OnDestroy {
  readonly i18n = inject(I18nService);
  readonly entrada = inject(EntradaService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly retornoSolicitado = this.route.snapshot.queryParamMap.get('returnUrl');

  /** La entrada 3D ya dejó paso al formulario (o no se está mostrando). */
  private readonly revelado = signal(true);
  /** Mientras la entrada suena y se mueve, el login existe pero no se puede usar ni leer con teclado o lector de pantalla. */
  readonly bloqueado = computed(() => this.entrada.activa() && !this.revelado());
  /** Se decide una vez al iniciar: si el navegador no puede mostrar la entrada, tampoco se ofrece «volver a verla». */
  protected puedeVerEntrada = false;

  /** La escena de la entrada, que sigue de fondo (y con su ambiente sonoro) una vez terminada. */
  private readonly fondo = viewChild(EntradaTemploComponent);
  /** El ambiente suena por defecto; este estado solo lo silencia. Cuando no hay escena (visitas posteriores) no hay botón. */
  readonly sonidoActivo = signal(true);
  readonly hayAmbiente = computed(() => this.entrada.activa() && !this.bloqueado());

  username = '';
  password = '';

  cargando = false;
  readonly verContrasena = signal(false);
  readonly bloqMayus = signal(false);

  readonly alerta = signal<{ texto: string; tipo: 'exito' | 'error' } | null>(null);
  private alertaTimeout: ReturnType<typeof setTimeout> | null = null;

  /** La recuperación de contraseña solo existe si el servidor puede enviar correos. */
  readonly conCodigo = signal(false);

  private readonly documento = inject(DOCUMENT);
  private readonly cajaCaptcha = viewChild<ElementRef<HTMLElement>>('cajaCaptcha');
  private captcha: { reiniciar: () => void; quitar: () => void } | null = null;
  private token = '';
  private conCaptcha = false;

  constructor() {
    afterNextRender(() => this.cargarOpciones());
    inject(DestroyRef).onDestroy(() => this.captcha?.quitar());
  }

  private cargarOpciones(): void {
    this.authService.opciones().subscribe({
      next: (opciones) => {
        this.conCodigo.set(!!opciones.correo);
        void this.montarCaptcha(opciones.turnstile ?? null);
      },
      error: () => undefined,
    });
  }

  async montarCaptcha(clave: string | null): Promise<void> {
    const caja = this.cajaCaptcha()?.nativeElement;
    if (!clave || !caja || this.conCaptcha) return;
    this.conCaptcha = true;
    try {
      this.captcha = await pintarCaptcha(
        this.documento,
        caja,
        clave,
        this.i18n.idiomaActual(),
        (token) => (this.token = token),
      );
    } catch {
      this.conCaptcha = false;
      this.mostrarAlerta(this.i18n.t().auth.errorCaptcha, 'error');
    }
  }

  ngOnInit(): void {
    // Solo llegan aquí los usuarios sin sesión (publicGuard). En la primera visita arranca la entrada; en las demás, no.
    this.puedeVerEntrada = this.entrada.puedeMostrar();
    this.entrada.iniciarSiCorresponde();
    this.revelado.set(!this.entrada.activa());
  }

  cambiarIdioma(idioma: Idioma): void {
    this.i18n.cambiarIdioma(idioma);
  }

  /** Avisa de Bloq Mayús mientras se escribe la contraseña (getModifierState no existe en todos los eventos sintéticos). */
  detectarMayusculas(evento: KeyboardEvent): void {
    this.bloqMayus.set(evento.getModifierState?.('CapsLock') ?? false);
  }

  /** La entrada llega al interior del templo: el formulario aparece. Si la saltaron con el teclado, el foco va al primer campo. */
  alRevelar(saltada: boolean): void {
    this.revelado.set(true);
    if (saltada) {
      setTimeout(() => document.getElementById('usuario')?.focus({ preventScroll: true }), 80);
    }
  }

  /** Se destruye la escena actual (que sigue de fondo) y se crea otra al turno siguiente: un `activa` true→false→true seguido no recrea el componente. */
  verEntradaDeNuevo(): void {
    this.revelado.set(false);
    this.sonidoActivo.set(true);
    this.entrada.terminar();
    setTimeout(() => this.entrada.reproducirDeNuevo());
  }

  alternarSonido(): void {
    const activo = !this.sonidoActivo();
    this.sonidoActivo.set(activo);
    this.fondo()?.fijarSonido(activo);
  }

  /** El fondo vivo y su audio pertenecen a esta página: al salir (registro, sesión iniciada) se liberan, y al volver no se reimpone la entrada. */
  ngOnDestroy(): void {
    this.entrada.terminar();
    if (this.alertaTimeout) {
      clearTimeout(this.alertaTimeout);
    }
  }

  iniciarSesion(): void {
    const usuarioLimpio = this.username.trim();
    const passwordLimpia = this.password.trim();

    if (!usuarioLimpio || !passwordLimpia) {
      this.mostrarAlerta(this.i18n.t().auth.errorCamposObligatorios, 'error');
      return;
    }

    if (this.conCaptcha && !this.token) {
      this.mostrarAlerta(this.i18n.t().auth.errorCaptcha, 'error');
      return;
    }

    this.cargando = true;
    this.cerrarAlerta();

    this.authService.login(usuarioLimpio, passwordLimpia, this.token).subscribe({
      next: () => {
        this.authService.me().subscribe({
          next: (usuario) => {
            this.mostrarAlerta(this.i18n.t().auth.exitoLogin, 'exito');
            this.cargando = false;
            this.cdr.markForCheck();

            setTimeout(() => {
              void this.router.navigateByUrl(destinoTrasLogin(this.retornoSolicitado, usuario.rol));
            }, 600);
          },
          error: () => {
            this.cargando = false;
            this.mostrarAlerta(this.i18n.t().auth.errorSesion, 'error');
            this.cdr.markForCheck();
          },
        });
      },
      error: (err: HttpErrorResponse) => {
        this.cargando = false;
        // cada token de captcha vale una vez; si aún no se había pintado (servidor dormido), se pide de nuevo
        if (this.captcha) this.captcha.reiniciar();
        else this.cargarOpciones();
        // Solo el 401 es una clave incorrecta. El 429 es el límite de intentos del backend (la clave puede ser correcta);
        // el resto (sin conexión, 403 de CSRF, 5xx) no dice nada de las credenciales.
        const a = this.i18n.t().auth;
        const texto =
          err.status === 423
            ? TEXTOS_TERMINOS[this.i18n.idiomaActual()].cuentaBloqueada
            : err.status === 401
              ? a.errorCredenciales
              : err.status === 429
                ? a.errorDemasiadosIntentos
                : err.status === 400
                  ? a.errorCaptcha
                  : a.errorInesperado;
        this.mostrarAlerta(texto, 'error');
        this.cdr.markForCheck();
      },
    });
  }

  mostrarAlerta(texto: string, tipo: 'exito' | 'error'): void {
    this.alerta.set({ texto, tipo });
    this.cdr.markForCheck();

    if (this.alertaTimeout) {
      clearTimeout(this.alertaTimeout);
    }

    this.alertaTimeout = setTimeout(() => {
      this.alerta.set(null);
      this.cdr.markForCheck();
    }, 4500);
  }

  cerrarAlerta(): void {
    if (this.alertaTimeout) {
      clearTimeout(this.alertaTimeout);
      this.alertaTimeout = null;
    }
    this.alerta.set(null);
    this.cdr.markForCheck();
  }
}
