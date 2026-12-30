import { SinLeerService } from '../../services/sin-leer.service';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { AvatarComponent } from '../../compartido/avatar';
import { EncabezadoPaginaComponent } from '../../compartido/encabezado-pagina';
import { Footer } from '../../components/footer/footer';
import { HeaderComponent } from '../../components/header/header';
import { ButtonComponent } from '../../components/ui';
import { TEXTOS_AMIGOS } from '../../i18n/amigos';
import { I18nService } from '../../i18n/i18n.service';
import { Amigo, Amigos, AmigosService } from '../../services/amigos.service';

@Component({
  selector: 'app-amigos',
  imports: [
    RouterLink,
    HeaderComponent,
    Footer,
    EncabezadoPaginaComponent,
    ButtonComponent,
    AvatarComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './amigos.html',
  styleUrls: ['../../compartido/pagina.css', './amigos.css'],
})
export class AmigosComponent {
  private readonly i18n = inject(I18nService);
  private readonly servicio = inject(AmigosService);
  protected readonly sinLeer = inject(SinLeerService).porAmigo;

  protected readonly t = computed(() => TEXTOS_AMIGOS[this.i18n.idiomaActual()]);
  protected readonly datos = signal<Amigos>({ amigos: [], recibidas: [], enviadas: [] });
  protected readonly nombre = signal('');
  protected readonly aviso = signal('');
  protected readonly cargado = signal(false);

  constructor() {
    this.cargar();
  }

  protected escribir(evento: Event): void {
    this.nombre.set((evento.target as HTMLInputElement).value);
  }

  protected pedir(evento: Event): void {
    evento.preventDefault();
    const username = this.nombre().trim();
    if (!username) return;
    this.hacer(this.servicio.pedir({ username }), this.t().pedida);
  }

  protected aceptar(a: Amigo): void {
    this.hacer(this.servicio.aceptar(a.id));
  }

  protected quitar(a: Amigo, confirmar = false): void {
    if (confirmar && !confirm(`${this.t().confirmarQuitar} ${a.nombre}?`)) return;
    this.hacer(this.servicio.quitar(a.id));
  }

  private hacer(accion: Observable<void>, exito = ''): void {
    accion.subscribe({
      next: () => {
        this.aviso.set(exito);
        this.nombre.set('');
        this.cargar();
      },
      // Los mensajes del servidor ya explican el motivo.
      error: (e: HttpErrorResponse) => this.aviso.set(e.error?.detail ?? this.t().error),
    });
  }

  private cargar(): void {
    this.servicio.listar().subscribe({
      next: (d) => {
        this.datos.set(d);
        this.cargado.set(true);
      },
      error: () => this.aviso.set(this.t().error),
    });
  }
}
