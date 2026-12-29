import { Idioma } from './i18n.types';

export interface TextosManiqui {
  tuyos: string;
  crear: string;
  editarTitulo: string;
  ayuda: string;
  nombre: string;
  pasos: string;
  sinMaterial: string;
  postura: string;
  inicio: string;
  final: string;
  copiar: string;
  partirDe: string;
  bases: Record<'depie' | 'sentado' | 'tumbado' | 'plancha' | 'colgado', string>;
  vista: string;
  frente: string;
  lado: string;
  articulacion: string;
  articulaciones: Record<string, string>;
  girarIzquierda: string;
  girarDerecha: string;
  subirCadera: string;
  bajarCadera: string;
  animar: string;
  parar: string;
  guardar: string;
  guardado: string;
  errorGuardar: string;
  borrar: string;
  confirmarBorrar: string;
  sinGraficos: string;
}

export const TEXTOS_MANIQUI: Record<Idioma, TextosManiqui> = {
  es: {
    tuyos: 'Tus ejercicios',
    crear: 'Crear ejercicio',
    editarTitulo: 'Tu ejercicio',
    ayuda:
      'Arrastra los puntos amarillos para colocar el maniquí. Prepara la postura inicial, luego la final y dale a «Ver movimiento».',
    nombre: 'Nombre',
    pasos: 'Cómo se hace (opcional)',
    sinMaterial: 'Sin material',
    postura: 'Postura que editas',
    inicio: 'Inicial',
    final: 'Final',
    copiar: 'Copiar la inicial en la final',
    partirDe: 'Partir de',
    bases: {
      depie: 'De pie',
      sentado: 'Sentado',
      tumbado: 'Tumbado',
      plancha: 'Plancha',
      colgado: 'Colgado',
    },
    vista: 'Vista',
    frente: 'De frente',
    lado: 'De lado',
    articulacion: 'Mover sin arrastrar',
    articulaciones: {
      raiz: 'Todo el cuerpo',
      columna: 'Tronco',
      cuello: 'Cabeza',
      hombroI: 'Brazo izquierdo',
      codoI: 'Antebrazo izquierdo',
      hombroD: 'Brazo derecho',
      codoD: 'Antebrazo derecho',
      caderaI: 'Muslo izquierdo',
      rodillaI: 'Pierna izquierda',
      caderaD: 'Muslo derecho',
      rodillaD: 'Pierna derecha',
    },
    girarIzquierda: 'Girar a la izquierda',
    girarDerecha: 'Girar a la derecha',
    subirCadera: 'Subir',
    bajarCadera: 'Bajar',
    animar: 'Ver movimiento',
    parar: 'Seguir editando',
    guardar: 'Guardar',
    guardado: 'Ejercicio guardado.',
    errorGuardar: 'No se ha podido guardar. Inténtalo otra vez.',
    borrar: 'Borrar',
    confirmarBorrar: '¿Borrar este ejercicio? También se quitará de tus rutinas.',
    sinGraficos: 'Tu navegador no puede dibujar el maniquí.',
  },
  ca: {
    tuyos: 'Els teus exercicis',
    crear: 'Crear exercici',
    editarTitulo: 'El teu exercici',
    ayuda:
      'Arrossega els punts grocs per a col·locar el maniquí. Prepara la postura inicial, després la final i prem «Veure moviment».',
    nombre: 'Nom',
    pasos: 'Com es fa (opcional)',
    sinMaterial: 'Sense material',
    postura: 'Postura que edites',
    inicio: 'Inicial',
    final: 'Final',
    copiar: 'Copiar la inicial en la final',
    partirDe: 'Partir de',
    bases: {
      depie: 'Dret',
      sentado: 'Assegut',
      tumbado: 'Gitat',
      plancha: 'Planxa',
      colgado: 'Penjat',
    },
    vista: 'Vista',
    frente: 'De front',
    lado: 'De costat',
    articulacion: 'Moure sense arrossegar',
    articulaciones: {
      raiz: 'Tot el cos',
      columna: 'Tronc',
      cuello: 'Cap',
      hombroI: 'Braç esquerre',
      codoI: 'Avantbraç esquerre',
      hombroD: 'Braç dret',
      codoD: 'Avantbraç dret',
      caderaI: 'Cuixa esquerra',
      rodillaI: 'Cama esquerra',
      caderaD: 'Cuixa dreta',
      rodillaD: 'Cama dreta',
    },
    girarIzquierda: "Girar a l'esquerra",
    girarDerecha: 'Girar a la dreta',
    subirCadera: 'Pujar',
    bajarCadera: 'Baixar',
    animar: 'Veure moviment',
    parar: 'Continuar editant',
    guardar: 'Guardar',
    guardado: 'Exercici guardat.',
    errorGuardar: "No s'ha pogut guardar. Torna-ho a provar.",
    borrar: 'Esborrar',
    confirmarBorrar: 'Esborrar este exercici? També es llevarà de les teues rutines.',
    sinGraficos: 'El teu navegador no pot dibuixar el maniquí.',
  },
  en: {
    tuyos: 'Your exercises',
    crear: 'Create exercise',
    editarTitulo: 'Your exercise',
    ayuda:
      'Drag the yellow dots to pose the mannequin. Set the start pose, then the end pose, and press “See movement”.',
    nombre: 'Name',
    pasos: 'How to do it (optional)',
    sinMaterial: 'No equipment',
    postura: 'Pose you are editing',
    inicio: 'Start',
    final: 'End',
    copiar: 'Copy start into end',
    partirDe: 'Start from',
    bases: {
      depie: 'Standing',
      sentado: 'Sitting',
      tumbado: 'Lying',
      plancha: 'Plank',
      colgado: 'Hanging',
    },
    vista: 'View',
    frente: 'Front',
    lado: 'Side',
    articulacion: 'Move without dragging',
    articulaciones: {
      raiz: 'Whole body',
      columna: 'Torso',
      cuello: 'Head',
      hombroI: 'Left upper arm',
      codoI: 'Left forearm',
      hombroD: 'Right upper arm',
      codoD: 'Right forearm',
      caderaI: 'Left thigh',
      rodillaI: 'Left shin',
      caderaD: 'Right thigh',
      rodillaD: 'Right shin',
    },
    girarIzquierda: 'Turn left',
    girarDerecha: 'Turn right',
    subirCadera: 'Raise',
    bajarCadera: 'Lower',
    animar: 'See movement',
    parar: 'Keep editing',
    guardar: 'Save',
    guardado: 'Exercise saved.',
    errorGuardar: 'Could not save. Try again.',
    borrar: 'Delete',
    confirmarBorrar: 'Delete this exercise? It will also be removed from your routines.',
    sinGraficos: 'Your browser cannot draw the mannequin.',
  },
  fr: {
    tuyos: 'Vos exercices',
    crear: 'Créer un exercice',
    editarTitulo: 'Votre exercice',
    ayuda:
      'Faites glisser les points jaunes pour placer le mannequin. Réglez la posture de départ, puis la finale, et appuyez sur « Voir le mouvement ».',
    nombre: 'Nom',
    pasos: 'Comment le faire (facultatif)',
    sinMaterial: 'Sans matériel',
    postura: 'Posture modifiée',
    inicio: 'Départ',
    final: 'Fin',
    copiar: 'Copier le départ vers la fin',
    partirDe: 'Partir de',
    bases: {
      depie: 'Debout',
      sentado: 'Assis',
      tumbado: 'Allongé',
      plancha: 'Planche',
      colgado: 'Suspendu',
    },
    vista: 'Vue',
    frente: 'De face',
    lado: 'De côté',
    articulacion: 'Déplacer sans glisser',
    articulaciones: {
      raiz: 'Tout le corps',
      columna: 'Tronc',
      cuello: 'Tête',
      hombroI: 'Bras gauche',
      codoI: 'Avant-bras gauche',
      hombroD: 'Bras droit',
      codoD: 'Avant-bras droit',
      caderaI: 'Cuisse gauche',
      rodillaI: 'Jambe gauche',
      caderaD: 'Cuisse droite',
      rodillaD: 'Jambe droite',
    },
    girarIzquierda: 'Tourner à gauche',
    girarDerecha: 'Tourner à droite',
    subirCadera: 'Monter',
    bajarCadera: 'Descendre',
    animar: 'Voir le mouvement',
    parar: 'Continuer',
    guardar: 'Enregistrer',
    guardado: 'Exercice enregistré.',
    errorGuardar: "Impossible d'enregistrer. Réessayez.",
    borrar: 'Supprimer',
    confirmarBorrar: 'Supprimer cet exercice ? Il sera aussi retiré de vos routines.',
    sinGraficos: 'Votre navigateur ne peut pas dessiner le mannequin.',
  },
};
