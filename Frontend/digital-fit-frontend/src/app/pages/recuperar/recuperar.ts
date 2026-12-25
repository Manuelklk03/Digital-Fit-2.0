import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MarcaComponent } from '../../components/marca/marca';
import { AlertComponent, InputDirective } from '../../components/ui';
import { OjoClaveComponent } from '../../components/ojo-clave/ojo-clave';
import { I18nService } from '../../i18n/i18n.service';
import { AuthService } from '../../services/auth-service';
import { pintarCaptcha } from '../../services/turnstile';

@Component({
  selector: 'app-recuperar',
  imports: [
    OjoClaveComponent,
    FormsModule,
    RouterLink,
    MarcaComponent,
    InputDirective,
    AlertComponent,
  ],
  templateUrl: './recuperar.html',
  // La misma placa que el acceso: comparten hoja de estilos.
  styleUrl: '../login/login.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecuperarComponent {
  readonly i18n = inject(I18nService);
  private readonly authService = inject(AuthService);

  email = '';
  codigo = '';
  password = '';

  readonly cargando = signal(false);
  readonly alerta = signal<{ texto: string; tipo: 'exito' | 'error' } | null>(null);

  private readonly documento = inject(DOCUMENT);
  private readonly cajaCaptcha = viewChild<ElementRef<HTMLElement>>('cajaCaptcha');
  private captcha: { reiniciar: () => void; quitar: () => void } | null = null;
  private token = '';
  private solicitud = '';
  private conCaptcha = false;

  constructor() {
    afterNextRender(() =>
      this.authService.opciones().subscribe({
        next: (opciones) => void this.montarCaptcha(opciones.turnstile ?? null),
        error: () => undefined,
      }),
    );
    inject(DestroyRef).onDestroy(() => this.captcha?.quitar());
  }

  async montarCaptcha(clave: string | null): Promise<void> {
    const caja = this.cajaCaptcha()?.nativeElement;
    if (!clave || !caja) return;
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
      this.avisar(this.i18n.t().auth.errorCaptcha, 'error');
    }
  }

  private faltaCaptcha(): boolean {
    if (!this.conCaptcha || this.token) return false;
    this.avisar(this.i18n.t().auth.errorCaptcha, 'error');
    return true;
  }

  pedirCodigo(): void {
    const email = this.email.trim();
    if (!email) {
      this.avisar(this.i18n.t().auth.errorCamposObligatorios, 'error');
      return;
    }
    if (this.faltaCaptcha()) return;
    this.cargando.set(true);
    this.authService.pedirCodigo(email, 'RECUPERAR', this.token).subscribe({
      next: (respuesta) => {
        this.solicitud = respuesta?.solicitud ?? '';
        this.captcha?.reiniciar();
        this.avisar(this.i18n.t().auth.codigoEnviado, 'exito');
      },
      error: (e: { status?: number }) => {
        this.captcha?.reiniciar();
        const a = this.i18n.t().auth;
        this.avisar(e.status === 429 ? a.errorDemasiadosCodigos : a.errorInesperado, 'error');
      },
    });
  }

  restablecer(): void {
    const a = this.i18n.t().auth;
    const email = this.email.trim();
    const codigo = this.codigo.trim();
    const password = this.password.trim();
    if (!email || !codigo || !password) {
      this.avisar(a.errorCamposObligatorios, 'error');
      return;
    }
    if (password.length < 6) {
      this.avisar(a.errorContrasenaCorta, 'error');
      return;
    }
    if (this.faltaCaptcha()) return;
    this.cargando.set(true);
    this.authService.restablecer(email, codigo, password, this.solicitud, this.token).subscribe({
      next: () => {
        this.codigo = '';
        this.password = '';
        this.captcha?.reiniciar();
        this.avisar(this.i18n.t().auth.exitoRestablecer, 'exito');
      },
      error: (e: { status?: number }) => {
        this.captcha?.reiniciar();
        const t = this.i18n.t().auth;
        this.avisar(e.status === 403 ? t.errorCodigo : t.errorInesperado, 'error');
      },
    });
  }

  private avisar(texto: string, tipo: 'exito' | 'error'): void {
    this.cargando.set(false);
    this.alerta.set({ texto, tipo });
  }
}
