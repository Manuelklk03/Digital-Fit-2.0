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

/** Responsable del tratamiento: datos publicados a petición suya. */
const RESPONSABLE = 'Manuel Casinos Pérez';
const CORREO = 'manuelcp420@gmail.com';

export const URL_CONTACTO = `mailto:${CORREO}`;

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
        titulo: 'Quién es el responsable',
        puntos: [`${RESPONSABLE} (${CORREO}), autor de este proyecto sin ánimo de lucro.`],
      },
      {
        titulo: 'Qué guardamos',
        puntos: [
          'Tu nombre de usuario, correo y contraseña (cifrada, no se puede leer).',
          'Lo que tú apuntas: rutinas, ejercicios propios, entrenos, sitios guardados, valoraciones, avisos, nombre visible, estatua y foto de perfil.',
          'Lo que publicas en la comunidad lo ven los demás usuarios junto a tu nombre y tu foto de perfil.',
          'Lo que escribes en el chat general lo ven los usuarios con sesión y se borra a los 30 días.',
          'Guardamos la fecha en que aceptas los términos de uso y, si un administrador te bloquea, esa marca.',
          'Guardamos tus amistades y los mensajes privados, que solo veis los dos; si uno se denuncia, lo ve un administrador.',
          'El servidor registra las peticiones para detectar fallos y abusos.',
        ],
      },
      {
        titulo: 'Para qué, con qué base y cuánto tiempo',
        puntos: [
          'Darte el servicio que pides al crear la cuenta (ejecución del servicio) y proteger la web de abusos (interés legítimo).',
          'Tus datos se conservan mientras exista la cuenta; al borrarla se eliminan. Los registros técnicos los conserva el proveedor durante un tiempo limitado.',
          'No se venden ni se ceden para publicidad. Debes tener 14 años o más.',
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
          'Al pedir una ruta en el mapa, tu ubicación y el destino se envían a routing.openstreetmap.de (FOSSGIS). Solo entonces. Google Maps solo se abre si pulsas su enlace.',
          'La biblioteca de ejercicios descarga los pasos y las imágenes de jsDelivr, que recibe tu dirección IP.',
          'Las búsquedas de sitios y direcciones las hace nuestro servidor en OpenStreetMap, sin tu identidad. Si su servidor no responde, la zona buscada se consulta en la copia pública maps.mail.ru.',
          'Si el registro o el acceso muestran la verificación de Cloudflare Turnstile, Cloudflare recibe tu dirección IP y datos técnicos del navegador para distinguirte de un robot.',
          'Si el registro o el acceso ofrecen códigos por correo, se envían con Brevo, que recibe tu dirección de correo y el mensaje.',
          'La web se aloja en Netlify, el servidor en Render y la base de datos en Neon, que actúan por encargo del responsable y pueden tratar datos fuera del Espacio Económico Europeo con las garantías de sus contratos.',
        ],
      },
      {
        titulo: 'Tus derechos',
        puntos: [
          'Puedes cambiar tus datos o borrar tu cuenta y todo su contenido desde Perfil.',
          'Los avisos y valoraciones que borres dejan de verse.',
          'Puedes pedir acceso, rectificación, supresión, limitación, oposición y portabilidad escribiendo al correo del responsable.',
          'Si crees que no se atienden, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).',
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
        titulo: 'Qui és el responsable',
        puntos: [`${RESPONSABLE} (${CORREO}), autor d’aquest projecte sense ànim de lucre.`],
      },
      {
        titulo: 'Què desem',
        puntos: [
          "El teu nom d'usuari, correu i contrasenya (xifrada, no es pot llegir).",
          'El que tu apuntes: rutines, exercicis propis, entrenaments, llocs desats, valoracions, avisos, nom visible, estàtua i foto de perfil.',
          'El que publiques en la comunitat ho veuen els altres usuaris al costat del teu nom i la teua foto de perfil.',
          'El que escrius al xat general ho veuen els usuaris amb sessió i s’esborra als 30 dies.',
          'Guardem la data en què acceptes els termes d’ús i, si un administrador et bloqueja, eixa marca.',
          'Guardem les teues amistats i els missatges privats, que només veieu els dos; si un es denuncia, el veu un administrador.',
          'El servidor registra les peticions per a detectar errors i abusos.',
        ],
      },
      {
        titulo: 'Per a què, amb quina base i quant de temps',
        puntos: [
          'Donar-te el servei que demanes en crear el compte (execució del servei) i protegir el web d’abusos (interés legítim).',
          'Les dades es conserven mentre existisca el compte; en esborrar-lo s’eliminen. Els registres tècnics els conserva el proveïdor durant un temps limitat.',
          'No es venen ni se cedeixen per a publicitat. Has de tindre 14 anys o més.',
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
          'En demanar una ruta al mapa, la teua ubicació i la destinació s’envien a routing.openstreetmap.de (FOSSGIS). Només llavors. Google Maps només s’obri si polses el seu enllaç.',
          'La biblioteca d’exercicis descarrega els passos i les imatges de jsDelivr, que rep la teua adreça IP.',
          'Les cerques de llocs i adreces les fa el nostre servidor a OpenStreetMap, sense la teua identitat. Si el seu servidor no respon, la zona buscada es consulta a la còpia pública maps.mail.ru.',
          'Si el registre o l’accés mostren la verificació de Cloudflare Turnstile, Cloudflare rep la teua adreça IP i dades tècniques del navegador per a distingir-te d’un robot.',
          'Si el registre o l’accés ofereixen codis per correu, s’envien amb Brevo, que rep la teua adreça i el missatge.',
          'El web s’allotja a Netlify, el servidor a Render i la base de dades a Neon, que actuen per encàrrec del responsable i poden tractar dades fora de l’Espai Econòmic Europeu amb les garanties dels seus contractes.',
        ],
      },
      {
        titulo: 'Els teus drets',
        puntos: [
          'Pots canviar les dades o esborrar el compte i tot el contingut des del Perfil.',
          'Els avisos i valoracions que esborres deixen de veure’s.',
          'Pots demanar accés, rectificació, supressió, limitació, oposició i portabilitat escrivint al correu del responsable.',
          'Si creus que no s’atenen, pots reclamar davant l’Agència Espanyola de Protecció de Dades (aepd.es).',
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
        titulo: 'Who is responsible',
        puntos: [`${RESPONSABLE} (${CORREO}), author of this non-profit project.`],
      },
      {
        titulo: 'What we store',
        puntos: [
          'Your username, email and password (hashed, it cannot be read).',
          'What you enter: routines, workouts, saved places, ratings, reports, display name, statue and profile photo.',
          'Other users see what you publish in the community next to your name and profile photo.',
          'What you write in the general chat is seen by signed-in users and deleted after 30 days.',
          'We keep the date you accepted the terms of use and, if an administrator blocks you, that mark.',
          'We keep your friendships and private messages, seen only by the two of you; a reported one is seen by an administrator.',
          'The server logs requests to detect errors and abuse.',
        ],
      },
      {
        titulo: 'Why, on what basis and for how long',
        puntos: [
          'To provide the service you ask for when you create an account (performance of the service) and to protect the site from abuse (legitimate interest).',
          'Your data is kept while the account exists and deleted with it. Technical logs are kept by the provider for a limited time.',
          'It is never sold or shared for advertising. You must be 14 or older.',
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
          'When you ask for a route on the map, your location and destination are sent to routing.openstreetmap.de (FOSSGIS). Only then. Google Maps opens only if you press its link.',
          'The exercise library downloads steps and images from jsDelivr, which receives your IP address.',
          'Our server searches places and addresses on OpenStreetMap without your identity. If its server does not answer, the searched area is queried on the public mirror maps.mail.ru.',
          'If sign-up or sign-in shows the Cloudflare Turnstile check, Cloudflare receives your IP address and technical browser data to tell you apart from a bot.',
          'If sign-up or sign-in offer emailed codes, they are sent with Brevo, which receives your email address and the message.',
          'The website is hosted on Netlify, the server on Render and the database on Neon, which act on behalf of the controller and may process data outside the European Economic Area with the safeguards in their contracts.',
        ],
      },
      {
        titulo: 'Your rights',
        puntos: [
          'You can change your data, or delete your account and all its content, from Profile.',
          'Reports and ratings you delete are no longer shown.',
          'You can request access, rectification, erasure, restriction, objection and portability by writing to the controller’s email.',
          'If you think your request is not met, you can complain to the Spanish Data Protection Agency (aepd.es).',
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
        titulo: 'Qui est responsable',
        puntos: [`${RESPONSABLE} (${CORREO}), auteur de ce projet à but non lucratif.`],
      },
      {
        titulo: 'Ce que nous conservons',
        puntos: [
          'Votre identifiant, e-mail et mot de passe (haché, illisible).',
          'Ce que vous saisissez : programmes, séances, lieux enregistrés, avis, signalements, nom visible, statue et photo de profil.',
          'Ce que vous publiez dans la communauté est vu par les autres avec votre nom et votre photo de profil.',
          'Ce que vous écrivez dans la discussion générale est vu par les utilisateurs connectés et supprimé après 30 jours.',
          'Nous gardons la date d’acceptation des conditions et, si un administrateur vous bloque, cette marque.',
          'Nous gardons vos amitiés et messages privés, visibles par vous deux ; un message signalé est vu par un administrateur.',
          'Le serveur journalise les requêtes pour détecter les erreurs et les abus.',
        ],
      },
      {
        titulo: 'Pourquoi, sur quelle base et combien de temps',
        puntos: [
          'Fournir le service demandé à la création du compte (exécution du service) et protéger le site des abus (intérêt légitime).',
          'Les données sont conservées tant que le compte existe et supprimées avec lui. Le prestataire conserve les journaux techniques pendant une durée limitée.',
          'Elles ne sont ni vendues ni cédées à des fins publicitaires. Vous devez avoir 14 ans ou plus.',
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
          'Quand vous demandez un itinéraire sur la carte, votre position et la destination sont envoyées à routing.openstreetmap.de (FOSSGIS). Uniquement alors. Google Maps ne s’ouvre que si vous touchez son lien.',
          'La bibliothèque d’exercices télécharge les étapes et les images depuis jsDelivr, qui reçoit votre adresse IP.',
          'Notre serveur cherche lieux et adresses sur OpenStreetMap sans votre identité. Si son serveur ne répond pas, la zone recherchée est demandée au miroir public maps.mail.ru.',
          'Si l’inscription ou la connexion affiche la vérification Cloudflare Turnstile, Cloudflare reçoit votre adresse IP et des données techniques du navigateur pour vous distinguer d’un robot.',
          'Si l’inscription ou la connexion proposent des codes par e-mail, ils sont envoyés avec Brevo, qui reçoit votre adresse et le message.',
          'Le site est hébergé chez Netlify, le serveur chez Render et la base de données chez Neon, qui agissent pour le compte du responsable et peuvent traiter des données hors de l’Espace économique européen avec les garanties prévues par leurs contrats.',
        ],
      },
      {
        titulo: 'Vos droits',
        puntos: [
          'Vous pouvez modifier vos données ou supprimer votre compte et son contenu depuis le Profil.',
          'Les avis et signalements supprimés ne sont plus affichés.',
          'Vous pouvez demander l’accès, la rectification, l’effacement, la limitation, l’opposition et la portabilité en écrivant au responsable.',
          'Si vous estimez ne pas être entendu, vous pouvez saisir l’Agence espagnole de protection des données (aepd.es).',
        ],
      },
    ],
  },
};
