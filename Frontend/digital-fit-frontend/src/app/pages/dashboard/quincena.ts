import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../i18n/i18n.service';
import { HistorialEntrenamiento } from '../../models/entrenamiento';

const DIAS = 14;

/** `AAAA-MM-DD` en hora local, igual que las fechas que envía el backend. */
function claveDe(dia: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${dia.getFullYear()}-${dos(dia.getMonth() + 1)}-${dos(dia.getDate())}`;
}

/** Los últimos 14 días como columnas; al tocar una se ven las sesiones de ese día. */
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

  private readonly elegido = signal<string | null>(null);

  readonly dias = computed(() => {
    const idioma = this.i18n.idiomaActual();
    const t = this.i18n.t().dashboard;
    const hoy = new Date();
    const dias = Array.from({ length: DIAS }, (_, i) => {
      const fecha = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - (DIAS - 1 - i));
      const clave = claveDe(fecha);
      const sesiones = this.entrenos().filter((e) => e.fecha.startsWith(clave));
      const minutos = sesiones.reduce((suma, e) => suma + e.duracionEnMinutos, 0);
      const fechaLarga = fecha.toLocaleDateString(idioma, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      });
      return {
        clave,
        sesiones,
        minutos,
        fechaLarga,
        esHoy: i === DIAS - 1,
        inicial: fecha.toLocaleDateString(idioma, { weekday: 'narrow' }),
        numero: fecha.getDate(),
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

  /** Sin elección, el último día con entreno; si no hay ninguno, hoy. */
  readonly seleccion = computed(() => {
    const dias = this.dias();
    return (
      dias.find((d) => d.clave === this.elegido()) ??
      [...dias].reverse().find((d) => d.sesiones.length > 0) ??
      dias[DIAS - 1]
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
