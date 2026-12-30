import { Idioma } from './i18n.types';

export interface TextosTerminos {
  titulo: string;
  intro: string;
  acepto: string;
  enlace: string;
  errorAceptar: string;
  cuentaBloqueada: string;
  contacto: string;
  secciones: { titulo: string; puntos: string[] }[];
}

export const TEXTOS_TERMINOS: Record<Idioma, TextosTerminos> = {
  es: {
    titulo: 'Términos de uso',
    intro: 'Las normas para usar Digital-FIT. Al crear una cuenta las aceptas.',
    acepto: 'He leído y acepto los',
    enlace: 'términos de uso',
    errorAceptar: 'Tienes que aceptar los términos de uso.',
    cuentaBloqueada: 'Esta cuenta está bloqueada por incumplir los términos de uso.',
    contacto: 'Pedir que se revise una decisión',
    secciones: [
      {
        titulo: 'Trato entre usuarios',
        puntos: [
          'No se permiten insultos, groserías, burlas, acoso ni amenazas, ni en el chat ni en ningún otro apartado.',
          'No se permiten mensajes de odio por origen, género, orientación, religión, aspecto físico o discapacidad.',
          'No insistas con alguien que no quiere hablar contigo.',
        ],
      },
      {
        titulo: 'Lo que publicas',
        puntos: [
          'Vale para el chat, las rutinas, las valoraciones, los avisos, tu nombre visible y tu foto.',
          'No publiques contenido sexual o violento, spam, publicidad ni nada ilegal.',
          'No te hagas pasar por otra persona ni compartas datos o fotos de otros sin su permiso.',
          'Solo sube fotos y textos que puedas usar.',
        ],
      },
      {
        titulo: 'Qué pasa si no se cumplen',
        puntos: [
          'Un administrador puede borrar el contenido, bloquear la cuenta o eliminarla junto con todo lo que tiene.',
          'En los casos graves se hace sin aviso previo.',
          'Si ves algo que incumple las normas, denúncialo desde el propio mensaje o escríbenos.',
        ],
      },
      {
        titulo: 'Tu salud',
        puntos: [
          'Las rutinas y ejercicios son orientativos y no sustituyen a un médico ni a un entrenador.',
          'Entrena según tu estado y para si sientes dolor.',
        ],
      },
      {
        titulo: 'El servicio',
        puntos: [
          'Es un proyecto sin ánimo de lucro: puede fallar, cambiar o cerrar.',
          'Si cambian estas normas, se publicarán en esta página.',
        ],
      },
    ],
  },
  ca: {
    titulo: 'Termes d’ús',
    intro: 'Les normes per a usar Digital-FIT. En crear un compte les acceptes.',
    acepto: 'He llegit i accepte els',
    enlace: 'termes d’ús',
    errorAceptar: 'Has d’acceptar els termes d’ús.',
    cuentaBloqueada: 'Este compte està bloquejat per incomplir els termes d’ús.',
    contacto: 'Demanar que es revise una decisió',
    secciones: [
      {
        titulo: 'Tracte entre usuaris',
        puntos: [
          'No es permeten insults, grosseries, burles, assetjament ni amenaces, ni al xat ni en cap altre apartat.',
          'No es permeten missatges d’odi per origen, gènere, orientació, religió, aspecte físic o discapacitat.',
          'No insistisques amb algú que no vol parlar amb tu.',
        ],
      },
      {
        titulo: 'El que publiques',
        puntos: [
          'Val per al xat, les rutines, les valoracions, els avisos, el teu nom visible i la teua foto.',
          'No publiques contingut sexual o violent, correu brossa, publicitat ni res il·legal.',
          'No et faces passar per una altra persona ni compartisques dades o fotos d’altres sense permís.',
          'Puja només fotos i textos que pugues usar.',
        ],
      },
      {
        titulo: 'Què passa si no es complixen',
        puntos: [
          'Un administrador pot esborrar el contingut, bloquejar el compte o eliminar-lo amb tot el que té.',
          'En els casos greus es fa sense avís previ.',
          'Si veus alguna cosa que incomplix les normes, denuncia-la des del mateix missatge o escriu-nos.',
        ],
      },
      {
        titulo: 'La teua salut',
        puntos: [
          'Les rutines i els exercicis són orientatius i no substituïxen un metge ni un entrenador.',
          'Entrena segons el teu estat i para si sents dolor.',
        ],
      },
      {
        titulo: 'El servici',
        puntos: [
          'És un projecte sense ànim de lucre: pot fallar, canviar o tancar.',
          'Si canvien estes normes, es publicaran en esta pàgina.',
        ],
      },
    ],
  },
  en: {
    titulo: 'Terms of use',
    intro: 'The rules for using Digital-FIT. You accept them when you create an account.',
    acepto: 'I have read and accept the',
    enlace: 'terms of use',
    errorAceptar: 'You need to accept the terms of use.',
    cuentaBloqueada: 'This account is blocked for breaking the terms of use.',
    contacto: 'Ask for a decision to be reviewed',
    secciones: [
      {
        titulo: 'How to treat others',
        puntos: [
          'No insults, profanity, mockery, harassment or threats, in the chat or anywhere else.',
          'No hate speech about origin, gender, orientation, religion, appearance or disability.',
          'Do not keep contacting someone who does not want to talk to you.',
        ],
      },
      {
        titulo: 'What you publish',
        puntos: [
          'This covers the chat, routines, ratings, reports, your display name and your photo.',
          'No sexual or violent content, spam, advertising or anything illegal.',
          'Do not impersonate anyone or share other people’s data or photos without permission.',
          'Only upload photos and text you are allowed to use.',
        ],
      },
      {
        titulo: 'What happens if the rules are broken',
        puntos: [
          'An administrator can delete the content, block the account or delete it with everything in it.',
          'In serious cases this happens without prior warning.',
          'If you see something that breaks the rules, report the message or write to us.',
        ],
      },
      {
        titulo: 'Your health',
        puntos: [
          'Routines and exercises are guidance only and do not replace a doctor or a coach.',
          'Train according to your condition and stop if you feel pain.',
        ],
      },
      {
        titulo: 'The service',
        puntos: [
          'This is a non-profit project: it may fail, change or close.',
          'If these rules change, the new version will be on this page.',
        ],
      },
    ],
  },
  fr: {
    titulo: 'Conditions d’utilisation',
    intro: 'Les règles d’utilisation de Digital-FIT. Vous les acceptez en créant un compte.',
    acepto: 'J’ai lu et j’accepte les',
    enlace: 'conditions d’utilisation',
    errorAceptar: 'Vous devez accepter les conditions d’utilisation.',
    cuentaBloqueada: 'Ce compte est bloqué pour non-respect des conditions d’utilisation.',
    contacto: 'Demander le réexamen d’une décision',
    secciones: [
      {
        titulo: 'Comportement envers les autres',
        puntos: [
          'Pas d’insultes, de grossièretés, de moqueries, de harcèlement ni de menaces, dans la discussion ou ailleurs.',
          'Pas de propos haineux sur l’origine, le genre, l’orientation, la religion, l’apparence ou le handicap.',
          'N’insistez pas auprès de quelqu’un qui ne veut pas vous parler.',
        ],
      },
      {
        titulo: 'Ce que vous publiez',
        puntos: [
          'Cela vaut pour la discussion, les programmes, les avis, les signalements, votre nom visible et votre photo.',
          'Pas de contenu sexuel ou violent, de spam, de publicité ni rien d’illégal.',
          'N’usurpez pas d’identité et ne partagez pas les données ou photos d’autrui sans accord.',
          'Ne publiez que des photos et des textes que vous avez le droit d’utiliser.',
        ],
      },
      {
        titulo: 'En cas de non-respect',
        puntos: [
          'Un administrateur peut supprimer le contenu, bloquer le compte ou le supprimer avec tout ce qu’il contient.',
          'Dans les cas graves, sans avertissement préalable.',
          'Si vous voyez un manquement, signalez le message ou écrivez-nous.',
        ],
      },
      {
        titulo: 'Votre santé',
        puntos: [
          'Les programmes et exercices sont indicatifs et ne remplacent ni un médecin ni un coach.',
          'Entraînez-vous selon votre condition et arrêtez en cas de douleur.',
        ],
      },
      {
        titulo: 'Le service',
        puntos: [
          'C’est un projet à but non lucratif : il peut tomber en panne, changer ou fermer.',
          'Si ces règles changent, la nouvelle version sera sur cette page.',
        ],
      },
    ],
  },
};
