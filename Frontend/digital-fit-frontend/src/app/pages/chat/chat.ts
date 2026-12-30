import { SinLeerService } from '../../services/sin-leer.service';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  OnInit,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, catchError, filter, interval, startWith, switchMap, tap } from 'rxjs';
import { AvatarComponent } from '../../compartido/avatar';
import { EncabezadoPaginaComponent } from '../../compartido/encabezado-pagina';
import { Footer } from '../../components/footer/footer';
import { HeaderComponent } from '../../components/header/header';
import { ButtonComponent } from '../../components/ui';
import { TEXTOS_AMIGOS } from '../../i18n/amigos';
import { TEXTOS_CHAT } from '../../i18n/chat';
import { I18nService } from '../../i18n/i18n.service';
import { MensajeChat } from '../../models/chat';
import { AmigosService } from '../../services/amigos.service';
import { ChatService } from '../../services/chat.service';

const CADA_MS = 5000;

/** Chat general o, con `:id`, privado con un amigo. Se consulta cada pocos segundos mientras la pestaña está a la vista. */
@Component({
  selector: 'app-chat',
  imports: [
    RouterLink,
    HeaderComponent,
    Footer,
    EncabezadoPaginaComponent,
    ButtonComponent,
    AvatarComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './chat.html',
  styleUrls: ['../../compartido/pagina.css', './chat.css'],
})
export class ChatComponent implements OnInit {
  private readonly i18n = inject(I18nService);
  private readonly servicio = inject(ChatService);
  private readonly destruir = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly caja = viewChild<ElementRef<HTMLElement>>('caja');

  private readonly amigos = inject(AmigosService);
  protected readonly sinLeer = inject(SinLeerService);
  protected readonly amigoId =
    Number(inject(ActivatedRoute).snapshot.paramMap.get('id')) || undefined;

  protected readonly t = computed(() => TEXTOS_CHAT[this.i18n.idiomaActual()]);
  protected readonly ta = computed(() => TEXTOS_AMIGOS[this.i18n.idiomaActual()]);
  protected readonly amigo = signal('');
  protected readonly solicitudes = signal(0);
  protected readonly pedidos = signal<number[]>([]);
  protected readonly mensajes = signal<MensajeChat[] | null>(null);
  protected readonly fallo = signal(false);
  protected readonly texto = signal('');
  protected readonly enviando = signal(false);
  protected readonly errorEnvio = signal('');

  ngOnInit(): void {
    this.amigos.listar().subscribe({
      next: (d) => {
        this.solicitudes.set(d.recibidas.length);
        this.amigo.set(d.amigos.find((a) => a.id === this.amigoId)?.nombre ?? '');
        this.pedidos.set([...d.amigos, ...d.enviadas].map((a) => a.id));
      },
      error: () => undefined,
    });
    interval(CADA_MS)
      .pipe(
        startWith(-1),
        filter((n) => n < 0 || !document.hidden),
        switchMap(() => this.pedir()),
        takeUntilDestroyed(this.destruir),
      )
      .subscribe();
  }

  protected silenciado(): boolean {
    return this.sinLeer.silenciados().includes(this.amigoId!);
  }

  /** En el privado silencia al amigo; en el general activa o quita los avisos. */
  protected alternarAvisos(): void {
    if (this.amigoId) this.sinLeer.silenciar(this.amigoId, !this.silenciado());
    else this.sinLeer.activarGeneral(!this.sinLeer.avisaGeneral());
  }

  protected anadirAmigo(id: number): void {
    this.amigos.pedir({ usuarioId: id }).subscribe({
      next: () => this.pedidos.update((ids) => [...ids, id]),
      error: (e: HttpErrorResponse) => this.errorEnvio.set(e.error?.detail ?? this.ta().error),
    });
  }

  protected reintentar(): void {
    this.pedir().subscribe();
  }

  protected escribir(evento: Event): void {
    this.texto.set((evento.target as HTMLInputElement).value);
  }

  protected enviar(evento: Event): void {
    evento.preventDefault();
    const texto = this.texto().trim();
    if (!texto || this.enviando()) return;
    this.enviando.set(true);
    this.errorEnvio.set('');
    this.servicio.enviar(texto, this.amigoId).subscribe({
      next: (m) => {
        this.enviando.set(false);
        this.texto.set('');
        this.mostrar([...(this.mensajes() ?? []), m], true);
      },
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        // El 429 trae el motivo; lo demás, un aviso genérico.
        this.errorEnvio.set(e.status === 429 ? e.error?.detail : this.t().errorEnviar);
      },
    });
  }

  protected borrar(m: MensajeChat): void {
    if (!confirm(this.t().confirmarBorrar)) return;
    this.servicio.borrar(m.id).subscribe(() => {
      this.mensajes.update((lista) => lista?.filter((x) => x.id !== m.id) ?? null);
    });
  }

  protected denunciar(m: MensajeChat): void {
    this.servicio.denunciar(m.id).subscribe(() => {
      this.mensajes.update(
        (lista) => lista?.map((x) => (x.id === m.id ? { ...x, denunciado: true } : x)) ?? null,
      );
    });
  }

  protected hora(fecha: string): string {
    return new Date(fecha).toLocaleString(this.i18n.idiomaActual(), {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  }

  private pedir() {
    return this.servicio.listar(this.amigoId).pipe(
      tap((lista) => {
        // Abrir un chat lo da por leído: el contador no espera a la siguiente vuelta.
        const pendiente = this.amigoId
          ? this.sinLeer.porAmigo().has(this.amigoId)
          : this.sinLeer.sinLeerGeneral() > 0;
        if (pendiente) this.sinLeer.refrescar();
        this.mostrar(lista, false);
      }),
      catchError(() => {
        this.fallo.set(true);
        return EMPTY;
      }),
    );
  }

  /** Baja al último mensaje salvo que se esté leyendo más arriba. */
  private mostrar(lista: MensajeChat[], siempre: boolean): void {
    const caja = this.caja()?.nativeElement;
    const abajo = !caja || caja.scrollHeight - caja.scrollTop - caja.clientHeight < 60;
    this.fallo.set(false);
    this.mensajes.set(lista);
    if (siempre || abajo) {
      afterNextRender(
        () => {
          const c = this.caja()?.nativeElement;
          if (c) c.scrollTop = c.scrollHeight;
        },
        { injector: this.injector },
      );
    }
  }
}
