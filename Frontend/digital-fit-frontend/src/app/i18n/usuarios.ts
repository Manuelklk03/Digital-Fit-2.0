import { Idioma } from './i18n.types';

export interface TextosUsuarios {
  titulo: string;
  subtitulo: string;
  buscar: string;
  bloquear: string;
  desbloquear: string;
  eliminar: string;
  confirmarEliminar: string;
  bloqueado: string;
  vacio: string;
  error: string;
  admin: string;
  quitarFoto: string;
  confirmarFoto: string;
}

export const TEXTOS_USUARIOS: Record<Idioma, TextosUsuarios> = {
  es: {
    titulo: 'Usuarios',
    subtitulo: 'Bloquea o elimina cuentas que incumplan los términos.',
    buscar: 'Buscar por nombre',
    bloquear: 'Bloquear',
    desbloquear: 'Desbloquear',
    eliminar: 'Eliminar',
    confirmarEliminar:
      'Se borrará la cuenta y todo su contenido. No se puede deshacer. ¿Eliminar a',
    bloqueado: 'Bloqueado',
    vacio: 'No hay usuarios con ese nombre.',
    error: 'No se ha podido completar.',
    admin: 'Administrador',
    quitarFoto: 'Quitar foto',
    confirmarFoto: '¿Quitar la foto de',
  },
  ca: {
    titulo: 'Usuaris',
    subtitulo: 'Bloqueja o elimina comptes que incomplisquen els termes.',
    buscar: 'Buscar pel nom',
    bloquear: 'Bloquejar',
    desbloquear: 'Desbloquejar',
    eliminar: 'Eliminar',
    confirmarEliminar: 'S’esborrarà el compte i tot el contingut. No es pot desfer. Eliminar',
    bloqueado: 'Bloquejat',
    vacio: 'No hi ha usuaris amb eixe nom.',
    error: 'No s’ha pogut completar.',
    admin: 'Administrador',
    quitarFoto: 'Llevar foto',
    confirmarFoto: 'Llevar la foto de',
  },
  en: {
    titulo: 'Users',
    subtitulo: 'Block or delete accounts that break the terms.',
    buscar: 'Search by name',
    bloquear: 'Block',
    desbloquear: 'Unblock',
    eliminar: 'Delete',
    confirmarEliminar:
      'The account and all its content will be erased. This cannot be undone. Delete',
    bloqueado: 'Blocked',
    vacio: 'No user with that name.',
    error: 'Could not complete.',
    admin: 'Administrator',
    quitarFoto: 'Remove photo',
    confirmarFoto: 'Remove the photo of',
  },
  fr: {
    titulo: 'Utilisateurs',
    subtitulo: 'Bloquez ou supprimez les comptes qui ne respectent pas les conditions.',
    buscar: 'Chercher par nom',
    bloquear: 'Bloquer',
    desbloquear: 'Débloquer',
    eliminar: 'Supprimer',
    confirmarEliminar:
      'Le compte et tout son contenu seront effacés. Action irréversible. Supprimer',
    bloqueado: 'Bloqué',
    vacio: 'Aucun utilisateur à ce nom.',
    error: 'Opération impossible.',
    admin: 'Administrateur',
    quitarFoto: 'Retirer la photo',
    confirmarFoto: 'Retirer la photo de',
  },
};
