import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, of, startWith, switchMap } from 'rxjs';
import { AvatarComponent } from '../../../compartido/avatar';
import { EncabezadoPaginaComponent } from '../../../compartido/encabezado-pagina';
import { Footer } from '../../../components/footer/footer';
import { HeaderComponent } from '../../../components/header/header';
import { BadgeComponent, ButtonComponent } from '../../../components/ui';
import { TEXTOS_AMIGOS } from '../../../i18n/amigos';
import { TEXTOS_CHAT } from '../../../i18n/chat';
import { I18nService } from '../../../i18n/i18n.service';
import { MensajeChat } from '../../../models/chat';
import { ChatService } from '../../../services/chat.service';
import { TEXTOS_USUARIOS } from '../../../i18n/usuarios';
import { UsuarioModerable, UsuariosService } from '../../../services/usuarios.service';

@Component({
  selector: 'app-usuarios',
  imports: [
    HeaderComponent,
    Footer,
    EncabezadoPaginaComponent,
    ButtonComponent,
    BadgeComponent,
    AvatarComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../../compartido/pagina.css', './usuarios.css'],
  template: `
    @let tx = t();
    <app-header />
    <main class="pagina" id="contenido-principal">
      <app-encabezado-pagina
        lamina="estatua-estoica"
        badge="Admin"
        [titulo]="tx.titulo"
        [subtitulo]="tx.subtitulo"
      />

      @if (denunciados().length) {
        <h2>{{ tituloDenunciados() }}</h2>
        <ul>
          @for (m of denunciados(); track m.id) {
            <li>
              <span class="nombre">
                {{ m.texto }}
                <small>{{ m.autor }} · {{ m.denuncias }} {{ textoDenuncias() }}</small>
              </span>
              <button df-button variant="danger" size="sm" type="button" (click)="borrarMensaje(m)">
                {{ textoBorrar() }}
              </button>
            </li>
          }
        </ul>
      }

      <label class="buscador">
        {{ tx.buscar }}
        <input type="search" (input)="buscar($event)" />
      </label>
      <output role="alert">{{ fallo() ? tx.error : '' }}</output>

      <ul>
        @for (u of usuarios(); track u.id) {
          <li>
            <app-avatar
              [usuarioId]="u.foto ? u.id : undefined"
              [nombre]="u.nombreVisible || u.username"
            />
            <span class="nombre">
              {{ u.nombreVisible || u.username }}
              <small>&#64;{{ u.username }}</small>
            </span>
            @if (u.rol === 'ADMIN') {
              <span df-badge variant="accent">{{ tx.admin }}</span>
            } @else {
              @if (u.bloqueado) {
                <span df-badge variant="danger">{{ tx.bloqueado }}</span>
              }
              @if (u.foto) {
                <button df-button variant="outline" size="sm" type="button" (click)="quitarFoto(u)">
                  {{ tx.quitarFoto }}
                </button>
              }
              <button df-button variant="outline" size="sm" type="button" (click)="bloquear(u)">
                {{ u.bloqueado ? tx.desbloquear : tx.bloquear }}
              </button>
              <button df-button variant="danger" size="sm" type="button" (click)="eliminar(u)">
                {{ tx.eliminar }}
              </button>
            }
          </li>
        } @empty {
          <li>{{ tx.vacio }}</li>
        }
      </ul>
    </main>
    <app-footer />
  `,
})
export class UsuariosComponent {
  private readonly i18n = inject(I18nService);
  private readonly servicio = inject(UsuariosService);
  private readonly consulta = new Subject<string>();
  private readonly chat = inject(ChatService);
  protected readonly denunciados = signal<MensajeChat[]>([]);
  protected readonly tituloDenunciados = computed(
    () => TEXTOS_AMIGOS[this.i18n.idiomaActual()].denunciados,
  );
  protected readonly textoDenuncias = computed(
    () => TEXTOS_CHAT[this.i18n.idiomaActual()].denuncias,
  );
  protected readonly textoBorrar = computed(() => TEXTOS_CHAT[this.i18n.idiomaActual()].borrar);

  protected readonly t = computed(() => TEXTOS_USUARIOS[this.i18n.idiomaActual()]);
  protected readonly usuarios = signal<UsuarioModerable[]>([]);
  protected readonly fallo = signal(false);

  constructor() {
    this.chat
      .denunciados()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (lista) => this.denunciados.set(lista),
        error: () => this.fallo.set(true),
      });
    this.consulta
      .pipe(
        debounceTime(300),
        startWith(''),
        switchMap((q) => this.servicio.buscar(q).pipe(catchError(() => of(null)))),
        takeUntilDestroyed(),
      )
      .subscribe((lista) => {
        this.fallo.set(lista === null);
        this.usuarios.set(lista ?? []);
      });
  }

  protected borrarMensaje(m: MensajeChat): void {
    this.chat.borrar(m.id).subscribe({
      next: () => this.denunciados.update((lista) => lista.filter((x) => x.id !== m.id)),
      error: () => this.fallo.set(true),
    });
  }

  protected buscar(evento: Event): void {
    this.consulta.next((evento.target as HTMLInputElement).value.trim());
  }

  protected bloquear(u: UsuarioModerable): void {
    this.servicio.bloquear(u.id, !u.bloqueado).subscribe({
      next: () => {
        this.fallo.set(false);
        this.usuarios.update((lista) =>
          lista.map((x) => (x.id === u.id ? { ...x, bloqueado: !u.bloqueado } : x)),
        );
      },
      error: () => this.fallo.set(true),
    });
  }

  protected quitarFoto(u: UsuarioModerable): void {
    if (!confirm(`${this.t().confirmarFoto} ${u.username}?`)) return;
    this.servicio.quitarFoto(u.id).subscribe({
      next: () => {
        this.fallo.set(false);
        this.usuarios.update((lista) =>
          lista.map((x) => (x.id === u.id ? { ...x, foto: false } : x)),
        );
      },
      error: () => this.fallo.set(true),
    });
  }

  protected eliminar(u: UsuarioModerable): void {
    if (!confirm(`${this.t().confirmarEliminar} ${u.username}?`)) return;
    this.servicio.eliminar(u.id).subscribe({
      next: () => {
        this.fallo.set(false);
        this.usuarios.update((lista) => lista.filter((x) => x.id !== u.id));
      },
      error: () => this.fallo.set(true),
    });
  }
}
