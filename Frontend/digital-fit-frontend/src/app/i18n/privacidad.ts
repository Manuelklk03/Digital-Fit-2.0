import { Idioma } from './i18n.types';

export interface TextosPrivacidad {
  titulo: string;
  intro: string;
  aviso: string;
  entendido: string;
  mas: string;
  enlace: string;
  corregir: string;
  contacto: string;
  secciones: { titulo: string; puntos: string[] }[];
}

export const URL_CONTACTO = 'https://github.com/Manuelklk03/Digital-Fit-2.0/issues';

export const TEXTOS_PRIVACIDAD: Record<Idioma, TextosPrivacidad> = {
  es: {
    titulo: 'Privacidad y cookies',
    intro: 'Qué datos guarda Digital-FIT, para qué y cómo borrarlos.',
    aviso:
      'Solo usamos las cookies necesarias para que funcione el acceso. No hay publicidad ni analítica.',
    entendido: 'Entendido',
    mas: 'Leer más',
    enlace: 'Privacidad y cookies',
    corregir: 'Corregir un dato del mapa en OpenStreetMap',
    contacto: 'Dudas y peticiones sobre tus datos',
    secciones: [
      {
        titulo: 'Qué guardamos',
        puntos: [
          'Tu nombre de usuario, correo y contraseña (cifrada, no se puede leer).',
          'Lo que tú apuntas: rutinas, entrenos, sitios guardados, valoraciones, avisos, nombre visible y estatua.',
          'El servidor registra las peticiones para detectar fallos y abusos.',
        ],
      },
      {
        titulo: 'Cookies y almacenamiento del navegador',
        puntos: [
          'Dos cookies necesarias: la de tu sesión y la que protege los formularios.',
          'En el navegador se recuerdan el tema, el idioma, la guía, la entrada y este aviso.',
        ],
      },
      {
        titulo: 'Servicios de terceros',
        puntos: [
          'El mapa descarga las imágenes de OpenStreetMap, que recibe tu dirección IP.',
          'Al pulsar «Cómo llegar», tu ubicación y el destino se envían a routing.openstreetmap.de (FOSSGIS). Solo entonces.',
          'Las búsquedas de sitios y direcciones las hace nuestro servidor en OpenStreetMap, sin tu identidad. Si su servidor no responde, la zona buscada se consulta en la copia pública maps.mail.ru.',
          'La tipografía se descarga de Google Fonts, que recibe tu dirección IP.',
          'La web se aloja en Netlify, el servidor en Render y la base de datos en Neon.',
        ],
      },
      {
        titulo: 'Tus derechos',
        puntos: [
          'Puedes cambiar tus datos o borrar tu cuenta y todo su contenido desde Perfil.',
          'Los avisos y valoraciones que borres dejan de verse.',
        ],
      },
    ],
  },
  ca: {
    titulo: 'Privacitat i galetes',
    intro: 'Quines dades desa Digital-FIT, per a què i com esborrar-les.',
    aviso:
      "Només fem servir les galetes necessàries perquè funcione l'accés. No hi ha publicitat ni analítica.",
    entendido: "D'acord",
    mas: 'Llegir més',
    enlace: 'Privacitat i galetes',
    corregir: 'Corregir una dada del mapa a OpenStreetMap',
    contacto: 'Dubtes i peticions sobre les teues dades',
    secciones: [
      {
        titulo: 'Què desem',
        puntos: [
          "El teu nom d'usuari, correu i contrasenya (xifrada, no es pot llegir).",
          'El que tu apuntes: rutines, entrenaments, llocs desats, valoracions, avisos, nom visible i estàtua.',
          'El servidor registra les peticions per a detectar errors i abusos.',
        ],
      },
      {
        titulo: 'Galetes i emmagatzematge del navegador',
        puntos: [
          'Dues galetes necessàries: la de la sessió i la que protegeix els formularis.',
          "Al navegador es recorden el tema, l'idioma, la guia, l'entrada i aquest avís.",
        ],
      },
      {
        titulo: 'Serveis de tercers',
        puntos: [
          "El mapa descarrega les imatges d'OpenStreetMap, que rep la teua adreça IP.",
          'En polsar «Com arribar», la teua ubicació i la destinació s’envien a routing.openstreetmap.de (FOSSGIS). Només llavors.',
          'Les cerques de llocs i adreces les fa el nostre servidor a OpenStreetMap, sense la teua identitat. Si el seu servidor no respon, la zona buscada es consulta a la còpia pública maps.mail.ru.',
          'La tipografia es descarrega de Google Fonts, que rep la teua adreça IP.',
          "El web s'allotja a Netlify, el servidor a Render i la base de dades a Neon.",
        ],
      },
      {
        titulo: 'Els teus drets',
        puntos: [
          'Pots canviar les dades o esborrar el compte i tot el contingut des del Perfil.',
          'Els avisos i valoracions que esborres deixen de veure’s.',
        ],
      },
    ],
  },
  en: {
    titulo: 'Privacy and cookies',
    intro: 'What data Digital-FIT keeps, why, and how to delete it.',
    aviso: 'We only use the cookies needed to sign in. No advertising or analytics.',
    entendido: 'Got it',
    mas: 'Read more',
    enlace: 'Privacy and cookies',
    corregir: 'Fix map data on OpenStreetMap',
    contacto: 'Questions and requests about your data',
    secciones: [
      {
        titulo: 'What we store',
        puntos: [
          'Your username, email and password (hashed, it cannot be read).',
          'What you enter: routines, workouts, saved places, ratings, reports, display name and statue.',
          'The server logs requests to detect errors and abuse.',
        ],
      },
      {
        titulo: 'Cookies and browser storage',
        puntos: [
          'Two necessary cookies: your session and the one that protects forms.',
          'Your browser remembers theme, language, tour, intro and this notice.',
        ],
      },
      {
        titulo: 'Third-party services',
        puntos: [
          'The map downloads images from OpenStreetMap, which receives your IP address.',
          'When you press “Directions”, your location and destination are sent to routing.openstreetmap.de (FOSSGIS). Only then.',
          'Our server searches places and addresses on OpenStreetMap without your identity. If its server does not answer, the searched area is queried on the public mirror maps.mail.ru.',
          'The typeface is downloaded from Google Fonts, which receives your IP address.',
          'The website is hosted on Netlify, the server on Render and the database on Neon.',
        ],
      },
      {
        titulo: 'Your rights',
        puntos: [
          'You can change your data, or delete your account and all its content, from Profile.',
          'Reports and ratings you delete are no longer shown.',
        ],
      },
    ],
  },
  fr: {
    titulo: 'Confidentialité et cookies',
    intro: 'Quelles données Digital-FIT conserve, pourquoi et comment les supprimer.',
    aviso:
      'Nous utilisons uniquement les cookies nécessaires à la connexion. Ni publicité ni mesure d’audience.',
    entendido: 'Compris',
    mas: 'En savoir plus',
    enlace: 'Confidentialité et cookies',
    corregir: 'Corriger une donnée de la carte sur OpenStreetMap',
    contacto: 'Questions et demandes sur vos données',
    secciones: [
      {
        titulo: 'Ce que nous conservons',
        puntos: [
          'Votre identifiant, e-mail et mot de passe (haché, illisible).',
          'Ce que vous saisissez : programmes, séances, lieux enregistrés, avis, signalements, nom visible et statue.',
          'Le serveur journalise les requêtes pour détecter les erreurs et les abus.',
        ],
      },
      {
        titulo: 'Cookies et stockage du navigateur',
        puntos: [
          'Deux cookies nécessaires : la session et la protection des formulaires.',
          'Le navigateur retient le thème, la langue, la visite guidée, l’introduction et cet avis.',
        ],
      },
      {
        titulo: 'Services tiers',
        puntos: [
          'La carte charge les images d’OpenStreetMap, qui reçoit votre adresse IP.',
          'Avec « Itinéraire », votre position et la destination sont envoyées à routing.openstreetmap.de (FOSSGIS). Uniquement alors.',
          'Notre serveur cherche lieux et adresses sur OpenStreetMap sans votre identité. Si son serveur ne répond pas, la zone recherchée est demandée au miroir public maps.mail.ru.',
          'La police est chargée depuis Google Fonts, qui reçoit votre adresse IP.',
          'Le site est hébergé chez Netlify, le serveur chez Render et la base de données chez Neon.',
        ],
      },
      {
        titulo: 'Vos droits',
        puntos: [
          'Vous pouvez modifier vos données ou supprimer votre compte et son contenu depuis le Profil.',
          'Les avis et signalements supprimés ne sont plus affichés.',
        ],
      },
    ],
  },
};
