import { Idioma } from './i18n.types';

export interface TextosChat {
  badge: string;
  titulo: string;
  subtitulo: string;
  aviso: string;
  escribe: string;
  enviar: string;
  borrar: string;
  confirmarBorrar: string;
  denunciar: string;
  denunciado: string;
  denuncias: string;
  vacio: string;
  errorCargar: string;
  reintentar: string;
  errorEnviar: string;
}

export const TEXTOS_CHAT: Record<Idioma, TextosChat> = {
  es: {
    badge: 'Comunidad',
    titulo: 'Chat general',
    subtitulo: 'Habla con el resto de usuarios.',
    aviso: 'Lo ven todos los usuarios y se borra a los 30 días.',
    escribe: 'Escribe un mensaje',
    enviar: 'Enviar',
    borrar: 'Borrar',
    confirmarBorrar: '¿Borrar este mensaje?',
    denunciar: 'Denunciar',
    denunciado: 'Denunciado',
    denuncias: 'denuncias',
    vacio: 'Todavía no hay mensajes.',
    errorCargar: 'No se ha podido cargar el chat.',
    reintentar: 'Reintentar',
    errorEnviar: 'No se ha podido enviar.',
  },
  ca: {
    badge: 'Comunitat',
    titulo: 'Xat general',
    subtitulo: 'Parla amb la resta d’usuaris.',
    aviso: 'El veuen tots els usuaris i s’esborra als 30 dies.',
    escribe: 'Escriu un missatge',
    enviar: 'Enviar',
    borrar: 'Esborrar',
    confirmarBorrar: 'Esborrar este missatge?',
    denunciar: 'Denunciar',
    denunciado: 'Denunciat',
    denuncias: 'denúncies',
    vacio: 'Encara no hi ha missatges.',
    errorCargar: 'No s’ha pogut carregar el xat.',
    reintentar: 'Tornar-ho a provar',
    errorEnviar: 'No s’ha pogut enviar.',
  },
  en: {
    badge: 'Community',
    titulo: 'General chat',
    subtitulo: 'Talk with the other users.',
    aviso: 'Everyone can see it and it is deleted after 30 days.',
    escribe: 'Write a message',
    enviar: 'Send',
    borrar: 'Delete',
    confirmarBorrar: 'Delete this message?',
    denunciar: 'Report',
    denunciado: 'Reported',
    denuncias: 'reports',
    vacio: 'No messages yet.',
    errorCargar: 'The chat could not be loaded.',
    reintentar: 'Retry',
    errorEnviar: 'Could not send.',
  },
  fr: {
    badge: 'Communauté',
    titulo: 'Discussion générale',
    subtitulo: 'Parlez avec les autres utilisateurs.',
    aviso: 'Visible par tous les utilisateurs, supprimé après 30 jours.',
    escribe: 'Écrire un message',
    enviar: 'Envoyer',
    borrar: 'Supprimer',
    confirmarBorrar: 'Supprimer ce message ?',
    denunciar: 'Signaler',
    denunciado: 'Signalé',
    denuncias: 'signalements',
    vacio: 'Pas encore de messages.',
    errorCargar: 'Impossible de charger la discussion.',
    reintentar: 'Réessayer',
    errorEnviar: 'Envoi impossible.',
  },
};
