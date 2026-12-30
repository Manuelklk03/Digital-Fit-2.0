import { TEXTOS_TERMINOS } from '../../i18n/terminos';
import {
  computed,
  ChangeDetectionStrategy,
  afterNextRender,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DOCUMENT } from '@angular/common';
import { AlertComponent, InputDirective } from '../../components/ui';
import { AuthService } from '../../services/auth-service';
import { OjoClaveComponent } from '../../components/ojo-clave/ojo-clave';
import { I18nService } from '../../i18n/i18n.service';
import { MarcaComponent } from '../../components/marca/marca';
import { RecorridoService } from '../../services/recorrido.service';
import { cargarTurnstile, Turnstile } from '../../services/turnstile';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Component({
  selector: 'app-register',
  imports: [
    OjoClaveComponent,
    FormsModule,
    MarcaComponent,
    RouterLink,
    InputDirective,
    AlertComponent,
  ],
  templateUrl: './register.html',
  // La misma placa que el acceso: comparten hoja de estilos.
  styleUrls: ['../login/login.css', './terminos-alta.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterComponent {
  readonly i18n = inject(I18nService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly recorrido = inject(RecorridoService);
  readonly retornoSolicitado = this.route.snapshot.queryParamMap.get('returnUrl');

  private readonly documento = inject(DOCUMENT);
  private readonly cajaCaptcha = viewChild<ElementRef<HTMLElement>>('cajaCaptcha');
  /** Con valor, el registro pide el captcha visible. */
  readonly claveCaptcha = signal<string | null>(null);
  private turnstile: Turnstile | null = null;
  private idCaptcha: string | null = null;
  private token = '';
  /** Con valor `true`, el alta pide el código enviado al correo. */
  readonly conCodigo = signal(false);
  readonly pidiendoCodigo = signal(false);
  codigo = '';
  private solicitud = '';

  constructor() {
    afterNextRender(() =>
      this.authService.opciones().subscribe({
        next: (opciones) => {
          this.conCodigo.set(!!opciones.correo);
          void this.montarCaptcha(opciones.turnstile ?? null);
        },
        error: () => undefined,
      }),
    );
    inject(DestroyRef).onDestroy(() => {
      if (this.idCaptcha) this.turnstile?.remove(this.idCaptcha);
    });
  }

  async montarCaptcha(clave: string | null): Promise<void> {
    if (!clave) return;
    this.claveCaptcha.set(clave);
    try {
      this.turnstile = await cargarTurnstile(this.documento);
    } catch {
      this.mostrarAlerta(this.i18n.t().auth.errorCaptcha, 'error');
      return;
    }
    this.cdr.detectChanges();
    const caja = this.cajaCaptcha()?.nativeElement;
    if (!caja) return;
    this.idCaptcha = this.turnstile.render(caja, {
      sitekey: clave,
      language: this.i18n.idiomaActual(),
      callback: (token: string) => (this.token = token),
      'expired-callback': () => (this.token = ''),
    });
  }

  username = '';
  email = '';
  password = '';
  aceptaTerminos = false;
  protected readonly terminos = computed(() => TEXTOS_TERMINOS[this.i18n.idiomaActual()]);

  cargando = false;

  readonly alerta = signal<{ texto: string; tipo: 'exito' | 'error' } | null>(null);
  private alertaTimeout: ReturnType<typeof setTimeout> | null = null;

  pedirCodigo(): void {
    const email = this.email.trim();
    if (!EMAIL_REGEX.test(email)) {
      this.mostrarAlerta(this.i18n.t().auth.errorEmailInvalido, 'error');
      return;
    }
    this.pidiendoCodigo.set(true);
    if (this.claveCaptcha() && !this.token) {
      this.pidiendoCodigo.set(false);
      this.mostrarAlerta(this.i18n.t().auth.errorCaptcha, 'error');
      return;
    }
    this.authService.pedirCodigo(email, 'REGISTRO', this.token).subscribe({
      next: (respuesta) => {
        this.solicitud = respuesta?.solicitud ?? '';
        this.pidiendoCodigo.set(false);
        // El token ya está gastado: el alta necesita otro.
        this.token = '';
        if (this.idCaptcha) this.turnstile?.reset(this.idCaptcha);
        this.mostrarAlerta(this.i18n.t().auth.codigoEnviado, 'exito');
      },
      error: (e: { status?: number }) => {
        this.pidiendoCodigo.set(false);
        this.token = '';
        if (this.idCaptcha) this.turnstile?.reset(this.idCaptcha);
        const a = this.i18n.t().auth;
        this.mostrarAlerta(
          e.status === 429 ? a.errorDemasiadosCodigos : a.errorInesperado,
          'error',
        );
      },
    });
  }

  registrar(): void {
    const usuarioLimpio = this.username.trim();
    const emailLimpio = this.email.trim();
    const passwordLimpia = this.password.trim();

    if (!usuarioLimpio || !emailLimpio || !passwordLimpia) {
      this.mostrarAlerta(this.i18n.t().auth.errorCamposObligatorios, 'error');
      return;
    }

    if (!/^[A-Za-z0-9._-]+$/.test(usuarioLimpio)) {
      this.mostrarAlerta(this.i18n.t().auth.errorUsuarioInvalido, 'error');
      return;
    }

    if (!EMAIL_REGEX.test(emailLimpio)) {
      this.mostrarAlerta(this.i18n.t().auth.errorEmailInvalido, 'error');
      return;
    }

    if (passwordLimpia.length < 6) {
      this.mostrarAlerta(this.i18n.t().auth.errorContrasenaCorta, 'error');
      return;
    }

    if (this.conCodigo() && !this.codigo.trim()) {
      this.mostrarAlerta(this.i18n.t().auth.errorCamposObligatorios, 'error');
      return;
    }

    if (this.claveCaptcha() && !this.token) {
      this.mostrarAlerta(this.i18n.t().auth.errorCaptcha, 'error');
      return;
    }

    if (!this.aceptaTerminos) {
      this.mostrarAlerta(this.terminos().errorAceptar, 'error');
      return;
    }

    const nuevoUsuario = {
      username: usuarioLimpio,
      email: emailLimpio,
      password: passwordLimpia,
      aceptaTerminos: true,
      ...(this.token ? { turnstile: this.token } : {}),
      ...(this.conCodigo() ? { codigo: this.codigo.trim(), solicitud: this.solicitud } : {}),
    };

    this.cargando = true;
    this.cerrarAlerta();

    this.authService.registrar(nuevoUsuario).subscribe({
      next: () => {
        this.mostrarAlerta(this.i18n.t().auth.exitoRegistro, 'exito');
        this.entrar();

        this.username = '';
        this.email = '';
        this.password = '';
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargando = false;
        // El token de Cloudflare solo vale una vez.
        this.token = '';
        if (this.idCaptcha) this.turnstile?.reset(this.idCaptcha);
        const a = this.i18n.t().auth;
        this.mostrarAlerta(this.conCodigo() ? a.errorRegistroCodigo : a.errorRegistro, 'error');
        this.cdr.markForCheck();
      },
    });
  }

  /** El servidor deja la sesión abierta al crear la cuenta: a inicio, con la guía pendiente. */
  private entrar(): void {
    this.authService.me().subscribe({
      next: (usuario) => {
        this.recorrido.marcarPendiente(usuario.username);
        void this.router.navigate(['/inicio']);
      },
      error: () =>
        void this.router.navigate(['/login'], {
          queryParams: this.retornoSolicitado ? { returnUrl: this.retornoSolicitado } : {},
        }),
    });
  }

  mostrarAlerta(texto: string, tipo: 'exito' | 'error'): void {
    if (this.alertaTimeout) {
      clearTimeout(this.alertaTimeout);
    }
    this.alerta.set({ texto, tipo });
    this.alertaTimeout = setTimeout(() => this.cerrarAlerta(), 4500);
  }

  cerrarAlerta(): void {
    if (this.alertaTimeout) {
      clearTimeout(this.alertaTimeout);
      this.alertaTimeout = null;
    }
    this.alerta.set(null);
  }
}
