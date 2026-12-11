import { EstadoAvisoSitio, TipoElementoOsm } from './mis-sitio';

/** `AvisoSitioPublicoDTO` de `GET /api/avisos-sitios`. Nunca incluye al autor. */
export interface AvisoSitioPublico {
  id: number;
  tipoOrigen: 'AVISO_SIN_VERIFICAR';
  marca: string;
  verificado: boolean;
  estado: EstadoAvisoSitio;
  nombre: string;
  actividad: string;
  latitud: number;
  longitud: number;
  direccionAproximada: string | null;
  notaOsmUrl: string | null;
  osmResueltoTipo: TipoElementoOsm | null;
  osmResueltoId: number | null;
  avisoDuplicadoDeId: number | null;
  distanciaKm: number | null;
  fechaCreacion: string;
  fechaResolucion: string | null;
}

/** Cuerpo de `POST /api/avisos-sitios`. */
export interface CrearAvisoSitio {
  nombre: string;
  actividad: string;
  latitud: number;
  longitud: number;
  direccionAproximada?: string | null;
  notaAutor?: string | null;
}
