import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../i18n/i18n.service';
import { HistorialEntrenamiento } from '../../models/entrenamiento';

/** `AAAA-MM-DD` en hora local, igual que las fechas que envía el backend. */
function claveDe(dia: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${dia.getFullYear()}-${dos(dia.getMonth() + 1)}-${dos(dia.getDate())}`;
}

/**
 * Columnas de entrenos (por día, o por semana en periodos largos); al tocar una se ven sus sesiones.
 */
@Component({
  selector: 'app-quincena',
  imports: [RouterLink],
  templateUrl: './quincena.html',
  styleUrl: './quincena.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuincenaComponent {
  readonly i18n = inject(I18nService);
  /** Historial del más reciente al más antiguo; lo que caiga fuera de la quincena se ignora. */
  readonly entrenos = input.required<HistorialEntrenamiento[]>();

  /** Periodos en días. Con varios hay selector y línea de media; empieza en el segundo. */
  readonly rangos = input([14]);

  private readonly elegido = signal<string | null>(null);
  private readonly rangoElegido = signal<number | null>(null);
  private readonly lienzo = viewChild<ElementRef<HTMLElement>>('lienzo');

  readonly rango = computed(
    () => this.rangoElegido() ?? this.rangos()[Math.min(1, this.rangos().length - 1)],
  );

  readonly dias = computed(() => {
    const idioma = this.i18n.idiomaActual();
    const t = this.i18n.t().dashboard;
    const hoy = new Date();
    const hace = (n: number) => new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - n);
    const paso = this.rango() > 30 ? 7 : 1;
    const total = Math.ceil(this.rango() / paso);
    const corta = (d: Date) => d.toLocaleDateString(idioma, { day: 'numeric', month: 'short' });

    const limite = claveDe(hace(this.rango() - 1));
    const dias = Array.from({ length: total }, (_, i) => {
      const fin = hace((total - 1 - i) * paso);
      const inicio = hace((total - 1 - i) * paso + paso - 1);
      const desde = claveDe(inicio);
      const hasta = claveDe(fin);
      const sesiones = this.entrenos().filter((e) => {
        const dia = e.fecha.slice(0, 10);
        return dia >= desde && dia >= limite && dia <= hasta;
      });
      const minutos = sesiones.reduce((suma, e) => suma + e.duracionEnMinutos, 0);
      const fechaLarga =
        paso === 1
          ? fin.toLocaleDateString(idioma, { weekday: 'long', day: 'numeric', month: 'long' })
          : `${corta(inicio)} – ${corta(fin)}`;
      return {
        clave: desde,
        sesiones,
        minutos,
        fechaLarga,
        esHoy: i === total - 1,
        inicial: fin.toLocaleDateString(
          idioma,
          paso === 1 ? { weekday: 'narrow' } : { month: 'short' },
        ),
        numero: (paso === 1 ? fin : inicio).getDate(),
        etiqueta: t.quincenaDia
          .replace('{fecha}', fechaLarga)
          .replace('{sesiones}', String(sesiones.length))
          .replace('{minutos}', String(minutos)),
      };
    });
    const maximo = Math.max(1, ...dias.map((d) => d.minutos));
    // La columna más alta llena el hueco; una sesión corta sigue siendo visible.
    return dias.map((d) => ({
      ...d,
      alto: d.sesiones.length ? `${Math.max(18, Math.round((d.minutos / maximo) * 100))}%` : '0%',
    }));
  });

  /** Media de minutos de las columnas con entreno, y a qué altura queda su línea. */
  readonly media = computed(() => {
    const con = this.dias().filter((d) => d.sesiones.length);
    if (this.rangos().length < 2 || !con.length) return null;
    const minutos = Math.round(con.reduce((suma, d) => suma + d.minutos, 0) / con.length);
    const maximo = Math.max(...con.map((d) => d.minutos));
    return {
      alto: `${Math.round((minutos / maximo) * 100)}%`,
      texto: this.i18n.t().dashboard.quincenaMedia.replace('{minutos}', String(minutos)),
    };
  });

  constructor() {
    // Si las columnas no caben, se empieza por las más recientes.
    afterRenderEffect(() => {
      this.rango();
      const lienzo = this.lienzo()?.nativeElement;
      if (lienzo) lienzo.scrollLeft = lienzo.scrollWidth;
    });
  }

  elegirRango(rango: number): void {
    this.rangoElegido.set(rango);
    this.elegido.set(null);
  }

  etiquetaRango(rango: number): string {
    return this.i18n.t().dashboard.rangoDias.replace('{n}', String(rango));
  }

  /** Sin elección, el último día con entreno; si no hay ninguno, hoy. */
  readonly seleccion = computed(() => {
    const dias = this.dias();
    return (
      dias.find((d) => d.clave === this.elegido()) ??
      [...dias].reverse().find((d) => d.sesiones.length > 0) ??
      dias[dias.length - 1]
    );
  });

  readonly resumen = computed(() => {
    const dias = this.dias();
    return this.i18n
      .t()
      .dashboard.quincenaResumen.replace(
        '{sesiones}',
        String(dias.reduce((suma, d) => suma + d.sesiones.length, 0)),
      )
      .replace('{minutos}', String(dias.reduce((suma, d) => suma + d.minutos, 0)));
  });

  elegir(clave: string): void {
    this.elegido.set(clave);
  }
}
