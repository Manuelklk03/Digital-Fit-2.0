import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MarcaComponent } from '../../components/marca/marca';
import { AlertComponent, InputDirective } from '../../components/ui';
import { I18nService } from '../../i18n/i18n.service';
import { AuthService } from '../../services/auth-service';

@Component({
  selector: 'app-recuperar',
  imports: [FormsModule, RouterLink, MarcaComponent, InputDirective, AlertComponent],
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

  pedirCodigo(): void {
    const email = this.email.trim();
    if (!email) {
      this.avisar(this.i18n.t().auth.errorCamposObligatorios, 'error');
      return;
    }
    this.cargando.set(true);
    this.authService.pedirCodigo(email, 'RECUPERAR').subscribe({
      next: () => this.avisar(this.i18n.t().auth.codigoEnviado, 'exito'),
      error: (e: { status?: number }) => {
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
    this.cargando.set(true);
    this.authService.restablecer(email, codigo, password).subscribe({
      next: () => {
        this.codigo = '';
        this.password = '';
        this.avisar(this.i18n.t().auth.exitoRestablecer, 'exito');
      },
      error: (e: { status?: number }) => {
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
