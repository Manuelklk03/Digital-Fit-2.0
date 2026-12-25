import { Idioma } from '../i18n/i18n.types';

type Textos = [es: string, ca: string, en: string, fr: string];

const COLUMNA: Record<Idioma, number> = { es: 0, ca: 1, en: 2, fr: 3 };

/** Valores de la etiqueta `sport` de OpenStreetMap que aparecen en los filtros y alrededores. */
const DEPORTES: Record<string, Textos> = {
  multi: ['Varios deportes', 'Diversos esports', 'Multi-sport', 'Multisport'],
  soccer: ['Fútbol', 'Futbol', 'Football', 'Football'],
  futsal: ['Fútbol sala', 'Futbol sala', 'Futsal', 'Futsal'],
  basketball: ['Baloncesto', 'Bàsquet', 'Basketball', 'Basket'],
  handball: ['Balonmano', 'Handbol', 'Handball', 'Handball'],
  volleyball: ['Voleibol', 'Voleibol', 'Volleyball', 'Volley'],
  beachvolleyball: ['Vóley playa', 'Vòlei platja', 'Beach volleyball', 'Beach-volley'],
  tennis: ['Tenis', 'Tennis', 'Tennis', 'Tennis'],
  padel: ['Pádel', 'Pàdel', 'Padel', 'Padel'],
  paddle_tennis: ['Pádel', 'Pàdel', 'Padel', 'Padel'],
  table_tennis: ['Ping-pong', 'Ping-pong', 'Table tennis', 'Ping-pong'],
  swimming: ['Natación', 'Natació', 'Swimming', 'Natation'],
  climbing: ['Escalada', 'Escalada', 'Climbing', 'Escalade'],
  skateboard: ['Skate', 'Skate', 'Skateboarding', 'Skate'],
  fitness: ['Fitness', 'Fitness', 'Fitness', 'Fitness'],
  calisthenics: ['Calistenia', 'Cal·listènia', 'Calisthenics', 'Callisthénie'],
  running: ['Correr', 'Córrer', 'Running', 'Course'],
  athletics: ['Atletismo', 'Atletisme', 'Athletics', 'Athlétisme'],
  pelota: ['Frontón', 'Frontó', 'Pelota', 'Pelote'],
  rugby: ['Rugby', 'Rugbi', 'Rugby', 'Rugby'],
  yoga: ['Yoga', 'Ioga', 'Yoga', 'Yoga'],
  boxing: ['Boxeo', 'Boxa', 'Boxing', 'Boxe'],
};

const DIAS: Record<string, Textos> = {
  Mo: ['Lun', 'Dl', 'Mon', 'Lun'],
  Tu: ['Mar', 'Dt', 'Tue', 'Mar'],
  We: ['Mié', 'Dc', 'Wed', 'Mer'],
  Th: ['Jue', 'Dj', 'Thu', 'Jeu'],
  Fr: ['Vie', 'Dv', 'Fri', 'Ven'],
  Sa: ['Sáb', 'Ds', 'Sat', 'Sam'],
  Su: ['Dom', 'Dg', 'Sun', 'Dim'],
  PH: ['festivos', 'festius', 'holidays', 'fériés'],
  off: ['cerrado', 'tancat', 'closed', 'fermé'],
  closed: ['cerrado', 'tancat', 'closed', 'fermé'],
};

const TODO_EL_DIA: Textos = [
  'Abierto 24 horas',
  'Obert 24 hores',
  'Open 24 hours',
  'Ouvert 24 h/24',
];

/** Deportes legibles, separados por comas. Los que no se conocen se muestran sin guiones bajos. */
export function nombresDeportes(deportes: string[] | undefined, idioma: Idioma): string {
  return (deportes ?? [])
    .map((d) => DEPORTES[d]?.[COLUMNA[idioma]] ?? d.replaceAll('_', ' '))
    .join(', ');
}

/** Traduce los días y «cerrado» del formato `opening_hours`; el resto se deja como está. */
export function horarioLegible(horario: string | undefined, idioma: Idioma): string {
  if (!horario) return '';
  if (horario.trim() === '24/7') return TODO_EL_DIA[COLUMNA[idioma]];
  return horario
    .replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|off|closed)\b/g, (c) => DIAS[c][COLUMNA[idioma]])
    .replace(/\s*;\s*/g, ' · ');
}

export function urlComoLlegar(latitud: number, longitud: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitud},${longitud}`;
}
