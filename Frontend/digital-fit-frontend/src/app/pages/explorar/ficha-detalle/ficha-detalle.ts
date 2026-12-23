import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { horarioLegible, nombresDeportes } from '../../../compartido/datos-osm';
import { ButtonComponent } from '../../../components/ui';
import { I18nService } from '../../../i18n/i18n.service';
import { ModoRuta, Ruta, RutasService } from '../../../services/rutas/rutas-service';

export interface DatosFicha {
  direccion: string;
  latitud: number;
  longitud: number;
  telefono?: string;
  horario?: string;
  precioMensual?: number;
  equipamiento?: string;
  deportes?: string[];
  osmTipo?: string;
  osmId?: number;
}

type EstadoRuta = 'ninguna' | 'calculando' | 'lista' | 'sinUbicacion' | 'sinRuta';

/** Datos del sitio elegido en el mapa y cómo llegar hasta él. */
@Component({
  selector: 'app-ficha-detalle',
  imports: [ButtonComponent],
  templateUrl: './ficha-detalle.html',
  styleUrl: './ficha-detalle.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FichaDetalleComponent {
  protected readonly i18n = inject(I18nService);
  private readonly rutas = inject(RutasService);

  readonly sitio = input.required<DatosFicha>();
  /** Puntos que el mapa debe dibujar; `null` borra la ruta. */
  readonly trazado = output<[number, number][] | null>();

  readonly modos: ModoRuta[] = ['foot', 'bike', 'car'];
  readonly estado = signal<EstadoRuta>('ninguna');
  readonly resumen = signal<{ modo: ModoRuta; km: string; minutos: number } | null>(null);

  queHay(): string {
    const { deportes, equipamiento } = this.sitio();
    return [nombresDeportes(deportes, this.i18n.idiomaActual()), equipamiento]
      .filter(Boolean)
      .join(' · ');
  }

  horario(): string {
    return horarioLegible(this.sitio().horario, this.i18n.idiomaActual());
  }

  urlGoogle(): string {
    const { latitud, longitud } = this.sitio();
    return `https://www.google.com/maps/dir/?api=1&destination=${latitud},${longitud}`;
  }

  /** Página del elemento en OpenStreetMap; los sitios propios, sin referencia, abren el punto en el mapa. */
  urlOsm(): string {
    const { osmTipo, osmId, latitud, longitud } = this.sitio();
    const base = 'https://www.openstreetmap.org';
    return osmTipo && osmId
      ? `${base}/${osmTipo.toLowerCase()}/${osmId}`
      : `${base}/?mlat=${latitud}&mlon=${longitud}#map=18/${latitud}/${longitud}`;
  }

  comoLlegar(modo: ModoRuta): void {
    if (this.estado() === 'calculando') return;
    this.estado.set('calculando');
    if (!navigator.geolocation) {
      this.estado.set('sinUbicacion');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => this.pedirRuta(modo, { lat: coords.latitude, lng: coords.longitude }),
      () => this.estado.set('sinUbicacion'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  quitarRuta(): void {
    this.estado.set('ninguna');
    this.resumen.set(null);
    this.trazado.emit(null);
  }

  private pedirRuta(modo: ModoRuta, origen: { lat: number; lng: number }): void {
    const { latitud, longitud } = this.sitio();
    this.rutas.calcular(modo, origen, { lat: latitud, lng: longitud }).subscribe({
      next: (ruta: Ruta) => {
        this.resumen.set({
          modo,
          km: (ruta.metros / 1000).toFixed(1),
          minutos: Math.max(1, Math.round(ruta.segundos / 60)),
        });
        this.estado.set('lista');
        this.trazado.emit(ruta.puntos);
      },
      error: () => this.estado.set('sinRuta'),
    });
  }
}
