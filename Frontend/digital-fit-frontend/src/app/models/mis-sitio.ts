/** Tipo de elemento de OpenStreetMap. Junto con `osmId` identifica un sitio. */
export type TipoElementoOsm = 'NODE' | 'WAY' | 'RELATION';

/** Estado personal que el usuario da a un sitio guardado. */
export type EstadoMiSitio = 'FAVORITO' | 'HABITUAL' | 'PENDIENTE';

/** Ciclo de vida de un aviso «Sin verificar» (solo si el sitio guardado viene de un aviso). */
export type EstadoAvisoSitio =
  | 'SIN_VERIFICAR'
  | 'EN_REVISION'
  | 'RESUELTO'
  | 'RECHAZADO'
  | 'DUPLICADO';

/** `MiSitioOsmDTO` de `/api/mis-sitios`. */
export interface MiSitio {
  id: number;
  tipoReferencia: 'OSM' | 'CATALOGO' | 'AVISO_SIN_VERIFICAR';
  verificado: boolean;
  marca: string | null;
  osmTipo: TipoElementoOsm | null;
  osmId: number | null;
  avisoId: number | null;
  centroId?: number | null;
  lugarId?: number | null;
  estadoAviso: EstadoAvisoSitio | null;
  estado: EstadoMiSitio;
  notaPrivada: string | null;
  nombre: string;
  latitud: number;
  longitud: number;
  direccion: string | null;
  actividades: string[];
  acceso: string | null;
  referenciaObsoleta: boolean;
  motivoObsolescencia: string | null;
  fechaActualizacionOsm: string;
  fechaCreacion: string;
}

/** Cuerpo de `POST /api/mis-sitios` para un sitio de OSM. */
export interface GuardarSitioOsm {
  osmTipo: TipoElementoOsm;
  osmId: number;
  estado: EstadoMiSitio;
  notaPrivada?: string | null;
}

/** Cuerpo de `POST /api/mis-sitios` para un aviso sin verificar. */
export interface GuardarAviso {
  avisoId: number;
  estado: EstadoMiSitio;
  notaPrivada?: string | null;
}

/** Cuerpo de `POST /api/mis-sitios` para un centro o lugar del catálogo propio. */
export interface GuardarDelCatalogo {
  centroId?: number;
  lugarId?: number;
  estado: EstadoMiSitio;
  notaPrivada?: string | null;
}

/** El servidor exige una sola referencia. */
export type CrearMiSitio = GuardarSitioOsm | GuardarAviso | GuardarDelCatalogo;

/** Cuerpo de `PUT /api/mis-sitios/{id}`. Si se omite `notaPrivada`, el servidor la borra. */
export interface ActualizarMiSitio {
  estado: EstadoMiSitio;
  notaPrivada?: string | null;
}
