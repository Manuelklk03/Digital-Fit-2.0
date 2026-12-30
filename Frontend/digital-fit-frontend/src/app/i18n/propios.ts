import { Idioma } from './i18n.types';

export interface TextosPropios {
  tuyos: string;
  crear: string;
  editarTitulo: string;
  ayuda: string;
  nombre: string;
  pasos: string;
  sinMaterial: string;
  guardar: string;
  guardado: string;
  errorGuardar: string;
  borrar: string;
  confirmarBorrar: string;
}

export const TEXTOS_PROPIOS: Record<Idioma, TextosPropios> = {
  es: {
    tuyos: 'Tus ejercicios',
    crear: 'Crear ejercicio',
    editarTitulo: 'Tu ejercicio',
    ayuda: 'Apunta un ejercicio que no esté en la biblioteca para usarlo en tus rutinas.',
    nombre: 'Nombre',
    pasos: 'Cómo se hace (opcional)',
    sinMaterial: 'Sin material',
    guardar: 'Guardar',
    guardado: 'Ejercicio guardado.',
    errorGuardar: 'No se ha podido guardar. Inténtalo otra vez.',
    borrar: 'Borrar',
    confirmarBorrar: '¿Borrar este ejercicio? También se quitará de tus rutinas.',
  },
  ca: {
    tuyos: 'Els teus exercicis',
    crear: 'Crear exercici',
    editarTitulo: 'El teu exercici',
    ayuda: 'Apunta un exercici que no estiga a la biblioteca per a usar-lo en les teues rutines.',
    nombre: 'Nom',
    pasos: 'Com es fa (opcional)',
    sinMaterial: 'Sense material',
    guardar: 'Guardar',
    guardado: 'Exercici guardat.',
    errorGuardar: "No s'ha pogut guardar. Torna-ho a provar.",
    borrar: 'Esborrar',
    confirmarBorrar: 'Esborrar este exercici? També es llevarà de les teues rutines.',
  },
  en: {
    tuyos: 'Your exercises',
    crear: 'Create exercise',
    editarTitulo: 'Your exercise',
    ayuda: 'Note down an exercise that is not in the library to use it in your routines.',
    nombre: 'Name',
    pasos: 'How to do it (optional)',
    sinMaterial: 'No equipment',
    guardar: 'Save',
    guardado: 'Exercise saved.',
    errorGuardar: 'Could not save. Try again.',
    borrar: 'Delete',
    confirmarBorrar: 'Delete this exercise? It will also be removed from your routines.',
  },
  fr: {
    tuyos: 'Vos exercices',
    crear: 'Créer un exercice',
    editarTitulo: 'Votre exercice',
    ayuda: 'Notez un exercice absent de la bibliothèque pour l’utiliser dans vos routines.',
    nombre: 'Nom',
    pasos: 'Comment le faire (facultatif)',
    sinMaterial: 'Sans matériel',
    guardar: 'Enregistrer',
    guardado: 'Exercice enregistré.',
    errorGuardar: 'Impossible d’enregistrer. Réessayez.',
    borrar: 'Supprimer',
    confirmarBorrar: 'Supprimer cet exercice ? Il sera aussi retiré de vos routines.',
  },
};
