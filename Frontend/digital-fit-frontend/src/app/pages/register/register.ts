import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { AlertComponent, InputDirective } from '../../components/ui';
import { AuthService } from '../../services/auth-service';
import { I18nService } from '../../i18n/i18n.service';
import { MarcaComponent } from '../../components/marca/marca';
import { RecorridoService } from '../../services/recorrido.service';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Component({
  selector: 'app-register',
  imports: [FormsModule, MarcaComponent, RouterLink, InputDirective, AlertComponent],
  templateUrl: './register.html',
  // La misma placa que el acceso: comparten hoja de estilos.
  styleUrl: '../login/login.css',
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

  username = '';
  email = '';
  password = '';

  cargando = false;

  readonly alerta = signal<{ texto: string; tipo: 'exito' | 'error' } | null>(null);
  private alertaTimeout: ReturnType<typeof setTimeout> | null = null;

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

    const nuevoUsuario = {
      username: usuarioLimpio,
      email: emailLimpio,
      password: passwordLimpia,
    };

    this.cargando = true;
    this.cerrarAlerta();

    this.authService.registrar(nuevoUsuario).subscribe({
      next: () => {
        this.mostrarAlerta(this.i18n.t().auth.exitoRegistro, 'exito');
        this.entrar(usuarioLimpio, passwordLimpia);

        this.username = '';
        this.email = '';
        this.password = '';
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargando = false;
        this.mostrarAlerta(this.i18n.t().auth.errorRegistro, 'error');
        this.cdr.markForCheck();
      },
    });
  }

  /** La cuenta recién creada entra sola: inicio y recorrido. Si falla, se entra a mano. */
  private entrar(username: string, password: string): void {
    this.authService
      .login(username, password)
      .pipe(switchMap(() => this.authService.me()))
      .subscribe({
        next: (usuario) =>
          void this.router
            .navigate(['/inicio'])
            .then(() => this.recorrido.empezar(usuario.username)),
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
