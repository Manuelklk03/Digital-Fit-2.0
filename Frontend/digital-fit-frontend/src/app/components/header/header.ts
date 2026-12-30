import { TEXTOS_AMIGOS } from '../../i18n/amigos';
import { SinLeerService } from '../../services/sin-leer.service';
import { filter, interval } from 'rxjs';
import {
  Component,
  inject,
  ChangeDetectionStrategy,
  DestroyRef,
  ElementRef,
  HostListener,
  OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UsuarioSesion } from '../../models/entrenamiento';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { ButtonComponent } from '../ui';
import { MarcaComponent } from '../marca/marca';
import { AuthService } from '../../services/auth-service';
import { I18nService } from '../../i18n/i18n.service';
import { Idioma } from '../../i18n/i18n.types';
import { PREFERENCIAS_TEMA, PreferenciaTema, TemaService } from '../../services/tema.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, ButtonComponent, MarcaComponent],
  templateUrl: './header.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './header.css',
})
export class HeaderComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly i18n = inject(I18nService);
  readonly tema = inject(TemaService);
  protected readonly sinLeer = inject(SinLeerService);
  protected readonly textos = TEXTOS_AMIGOS;
  readonly opcionesTema = PREFERENCIAS_TEMA;

  usuarioActual: UsuarioSesion | null = null;
  desplegableIdiomaAbierto = false;
  desplegableTemaAbierto = false;
  menuNavegacionAbierto = false;

  ngOnInit(): void {
    this.authService.usuario$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((usuario) => {
      this.usuarioActual = usuario;
    });

    this.authService.me().subscribe({
      next: (usuario) => {
        this.usuarioActual = usuario;
        this.avisarMensajes();
      },
      error: () => {
        this.usuarioActual = null;
      },
    });
  }

  /** Solo en el navegador: se llama cuando `me()` ha respondido. */
  private avisarMensajes(): void {
    this.sinLeer.refrescar();
    interval(30000)
      .pipe(
        filter(() => !document.hidden && !!this.usuarioActual),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.sinLeer.refrescar());
  }

  alternarDesplegableIdioma(): void {
    this.desplegableIdiomaAbierto = !this.desplegableIdiomaAbierto;
    if (this.desplegableIdiomaAbierto) {
      this.cerrarMenuNavegacion();
      this.cerrarDesplegableTema();
    }
  }

  alternarDesplegableTema(): void {
    this.desplegableTemaAbierto = !this.desplegableTemaAbierto;
    if (this.desplegableTemaAbierto) {
      this.cerrarMenuNavegacion();
      this.cerrarDesplegableIdioma();
    }
  }

  alternarMenuNavegacion(): void {
    this.menuNavegacionAbierto = !this.menuNavegacionAbierto;
    if (this.menuNavegacionAbierto) {
      this.cerrarDesplegableIdioma();
      this.cerrarDesplegableTema();
    }
  }

  /** Cierra el menú de tema; con Escape devuelve el foco al botón que lo abrió. */
  cerrarDesplegableTema(devolverFoco = false): void {
    if (!this.desplegableTemaAbierto) return;
    this.desplegableTemaAbierto = false;
    if (devolverFoco) {
      this.elemento.nativeElement.querySelector<HTMLElement>('.boton-tema')?.focus();
    }
  }

  seleccionarTema(preferencia: PreferenciaTema): void {
    this.tema.elegir(preferencia);
    this.desplegableTemaAbierto = false;
  }

  etiquetaTema(preferencia: PreferenciaTema): string {
    const t = this.i18n.t().header;
    return preferencia === 'claro'
      ? t.temaClaro
      : preferencia === 'oscuro'
        ? t.temaOscuro
        : t.temaSistema;
  }

  cerrarMenuNavegacion(devolverFoco = false): void {
    if (!this.menuNavegacionAbierto) return;
    this.menuNavegacionAbierto = false;
    if (devolverFoco) {
      this.elemento.nativeElement.querySelector<HTMLElement>('.boton-menu')?.focus();
    }
  }

  /** Cierra el menú de idiomas; con Escape devuelve el foco al botón que lo abrió. */
  cerrarDesplegableIdioma(devolverFoco = false): void {
    if (!this.desplegableIdiomaAbierto) {
      return;
    }
    this.desplegableIdiomaAbierto = false;
    if (devolverFoco) {
      this.elemento.nativeElement.querySelector<HTMLElement>('.boton-idioma')?.focus();
    }
  }

  @HostListener('keydown.escape')
  alPulsarEscape(): void {
    this.cerrarMenuNavegacion(true);
    this.cerrarDesplegableIdioma(true);
    this.cerrarDesplegableTema(true);
  }

  @HostListener('document:click', ['$event'])
  cerrarAlPulsarFuera(evento: Event): void {
    const destino = evento.target as Node;
    if (
      !this.elemento.nativeElement.querySelector('.boton-menu')?.contains(destino) &&
      !this.elemento.nativeElement.querySelector('.menu-navegacion')?.contains(destino)
    ) {
      this.cerrarMenuNavegacion();
    }
    if (!this.elemento.nativeElement.querySelector('.selector-idioma')?.contains(destino)) {
      this.cerrarDesplegableIdioma();
    }
    if (!this.elemento.nativeElement.querySelector('.selector-tema')?.contains(destino)) {
      this.cerrarDesplegableTema();
    }
  }

  seleccionarIdioma(idioma: Idioma): void {
    this.i18n.cambiarIdioma(idioma);
    this.desplegableIdiomaAbierto = false;
  }

  cerrarSesion(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.router.navigate(['/login']);
      },
    });
  }

  esAdmin(): boolean {
    return this.usuarioActual?.rol === 'ADMIN';
  }
}
