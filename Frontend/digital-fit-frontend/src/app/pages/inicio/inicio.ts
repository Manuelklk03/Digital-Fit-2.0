import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HeaderComponent } from '../../components/header/header';
import { Footer } from '../../components/footer/footer';
import { ButtonComponent } from '../../components/ui';
import { AuthService } from '../../services/auth-service';
import { RecorridoService } from '../../services/recorrido.service';
import { I18nService } from '../../i18n/i18n.service';

export interface UsuarioSesion {
  username: string;
  rol: string;
  nombreVisible?: string | null;
}

@Component({
  selector: 'app-inicio',
  imports: [HeaderComponent, Footer, RouterLink, ButtonComponent],
  templateUrl: './inicio.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './inicio.css',
})
export class InicioComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly recorrido = inject(RecorridoService);
  readonly i18n = inject(I18nService);

  /** `null` para visitantes: la portada se pinta igual y cambia solo las acciones. */
  readonly usuarioActual = signal<UsuarioSesion | null>(null);

  ngOnInit(): void {
    this.authService.me().subscribe({
      next: (usuario) => {
        this.usuarioActual.set(usuario as UsuarioSesion);
        // cuenta recién creada: la guía arranca aquí, también si ha recargado la página
        this.recorrido.iniciarSiPendiente(usuario!.username);
      },
      error: () => this.usuarioActual.set(null),
    });
  }

  esAdmin(): boolean {
    return this.usuarioActual()?.rol === 'ADMIN';
  }
}
