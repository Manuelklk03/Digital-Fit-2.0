import { Idioma } from './i18n.types';

export interface TextosAmigos {
  titulo: string;
  subtitulo: string;
  nombre: string;
  anadir: string;
  pedida: string;
  recibidas: string;
  enviadas: string;
  tuyos: string;
  aceptar: string;
  rechazar: string;
  cancelar: string;
  chatear: string;
  quitar: string;
  confirmarQuitar: string;
  vacio: string;
  error: string;
  privado: string;
  avisoPrivado: string;
  general: string;
  denunciados: string;
  sinLeer: string;
}

export const TEXTOS_AMIGOS: Record<Idioma, TextosAmigos> = {
  es: {
    titulo: 'Amigos',
    subtitulo: 'Añade a alguien y hablad en privado.',
    nombre: 'Nombre de usuario exacto',
    anadir: 'Añadir amigo',
    pedida: 'Solicitud enviada',
    recibidas: 'Solicitudes recibidas',
    enviadas: 'Solicitudes enviadas',
    tuyos: 'Tus amigos',
    aceptar: 'Aceptar',
    rechazar: 'Rechazar',
    cancelar: 'Cancelar',
    chatear: 'Chatear',
    quitar: 'Quitar',
    confirmarQuitar: '¿Quitar de tus amigos a',
    vacio: 'Todavía no tienes amigos.',
    error: 'No se ha podido completar.',
    privado: 'Chat privado',
    avisoPrivado:
      'Solo lo veis vosotros dos y se borra a los 30 días. Si denuncias un mensaje, lo verá un administrador.',
    general: 'Chat general',
    denunciados: 'Mensajes denunciados',
    sinLeer: 'sin leer',
  },
  ca: {
    titulo: 'Amics',
    subtitulo: 'Afig algú i parleu en privat.',
    nombre: 'Nom d’usuari exacte',
    anadir: 'Afegir amic',
    pedida: 'Sol·licitud enviada',
    recibidas: 'Sol·licituds rebudes',
    enviadas: 'Sol·licituds enviades',
    tuyos: 'Els teus amics',
    aceptar: 'Acceptar',
    rechazar: 'Rebutjar',
    cancelar: 'Cancel·lar',
    chatear: 'Xatejar',
    quitar: 'Llevar',
    confirmarQuitar: 'Llevar dels teus amics',
    vacio: 'Encara no tens amics.',
    error: 'No s’ha pogut completar.',
    privado: 'Xat privat',
    avisoPrivado:
      'Només el veieu vosaltres dos i s’esborra als 30 dies. Si denuncies un missatge, el veurà un administrador.',
    general: 'Xat general',
    denunciados: 'Missatges denunciats',
    sinLeer: 'sense llegir',
  },
  en: {
    titulo: 'Friends',
    subtitulo: 'Add someone and talk in private.',
    nombre: 'Exact username',
    anadir: 'Add friend',
    pedida: 'Request sent',
    recibidas: 'Requests received',
    enviadas: 'Requests sent',
    tuyos: 'Your friends',
    aceptar: 'Accept',
    rechazar: 'Reject',
    cancelar: 'Cancel',
    chatear: 'Chat',
    quitar: 'Remove',
    confirmarQuitar: 'Remove from your friends',
    vacio: 'You have no friends yet.',
    error: 'Could not complete.',
    privado: 'Private chat',
    avisoPrivado:
      'Only the two of you can see it and it is deleted after 30 days. If you report a message, an administrator will see it.',
    general: 'General chat',
    denunciados: 'Reported messages',
    sinLeer: 'unread',
  },
  fr: {
    titulo: 'Amis',
    subtitulo: 'Ajoutez quelqu’un et parlez en privé.',
    nombre: 'Nom d’utilisateur exact',
    anadir: 'Ajouter un ami',
    pedida: 'Demande envoyée',
    recibidas: 'Demandes reçues',
    enviadas: 'Demandes envoyées',
    tuyos: 'Vos amis',
    aceptar: 'Accepter',
    rechazar: 'Refuser',
    cancelar: 'Annuler',
    chatear: 'Discuter',
    quitar: 'Retirer',
    confirmarQuitar: 'Retirer de vos amis',
    vacio: 'Vous n’avez pas encore d’amis.',
    error: 'Opération impossible.',
    privado: 'Discussion privée',
    avisoPrivado:
      'Visible par vous deux seulement, supprimée après 30 jours. Un message signalé sera vu par un administrateur.',
    general: 'Discussion générale',
    denunciados: 'Messages signalés',
    sinLeer: 'non lus',
  },
};
