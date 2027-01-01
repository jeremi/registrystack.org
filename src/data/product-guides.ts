import { translator, type Locale } from '../i18n.ts';
import { products as englishProducts, caseworkIntegrationHref } from './products.ts';
import { products as frenchProducts } from './fr/products.ts';

export type ProductKey = (typeof englishProducts)[number]['key'];

/** What the product does, in plain words, and one short rule from its files. */
export interface PlainGuide {
  points: { title: string; body: string }[];
  // Backticks mark code in the body.
  rule: { title: string; body: string; link: { href: string; label: string } };
}

export interface ProductGuide {
  product: (typeof englishProducts)[number] | (typeof frenchProducts)[number];
  title: [string, string];
  lead: string;
  // French pages only. The English pages use data/licence-example.ts.
  example?: {
    exercise: string;
    setup: string;
    question: string;
    choices: { label: string; value: string; detail: string }[];
    file: { name: string; path: string; excerpt: string };
    explanation: string;
  };
  // English pages only.
  plain?: PlainGuide;
  fit: string;
  integration: string;
  api: string;
  operations: string;
  links: { href: string; label: string }[];
}

const docs = 'https://docs.registrystack.org';

const plainGuides: Record<ProductKey, PlainGuide> = {
  'base-registry': {
    points: [
      { title: 'Keeps records and their history', body: 'Each change creates a new version. You can always see what a record said before.' },
      { title: 'Checks who is asking', body: 'Choose which records and fields each role can read or change.' },
      { title: 'Controls how records change', body: 'Accept some changes directly. Ask for a proposal when a change needs review.' },
      { title: 'Gives your application an API', body: 'Read and change records over REST. An OpenAPI file describes the routes.' },
    ],
    rule: {
      title: 'You write the rules in files.',
      body: 'An officer can register a licence, but can’t edit it directly. With these two lines, each edit needs a proposal first.',
      link: { href: '/get-started/', label: 'Try this rule and break it' },
    },
  },
  casework: {
    points: [
      { title: 'Sends work to the right team', body: 'Each request joins a queue. Only authorised members of the team can take it.' },
      { title: 'Applies your approval rules', body: 'Choose who can decide and how many approvals a request needs.' },
      { title: 'Tracks deadlines', body: 'A missed deadline can move the task to another reviewer. It never approves the request.' },
      { title: 'Returns the outcome', body: 'Your application reads the decision and any public reason. The reviewer’s identity and notes stay in Casework.' },
    ],
    rule: {
      title: 'You write the review rules in files.',
      body: 'Here, one approval is enough, and the person who asked can’t give it.',
      link: { href: '/get-started/#review', label: 'Add this review to a register' },
    },
  },
  'evidence-gateway': {
    points: [
      { title: 'Answers one question', body: 'You define the question, such as “Is this licence active?” The caller gets the answer, not the record.' },
      { title: 'Gives a signed answer', body: 'The signature lets the caller check who issued the answer and whether it changed.' },
      { title: 'Limits who can ask', body: 'Choose which application can ask each question, and for what purpose.' },
      { title: 'Works with the register you have', body: 'Connect your own API, or use Base Registry Engine.' },
    ],
    rule: {
      title: 'A short function gives the answer.',
      body: 'This one reads the status stored in the register. The answer is yes only if the licence is active.',
      link: { href: docs + '/configure/verify-an-evidence-answer/', label: 'See how a caller checks the answer' },
    },
  },
  render: {
    points: [
      { title: 'Fills in your template', body: 'Write the template once. Your application sends the data and gets a PDF.' },
      { title: 'Refuses incomplete data', body: 'You list the fields that a document needs. If one is missing, Document Generation returns an error.' },
      { title: 'Makes the same file again', body: 'Keep the template and software version. With the same data and issue time you can reproduce the unsigned PDF byte for byte.' },
      { title: 'Keeps no copy', body: 'Document Generation returns the PDF and doesn’t store it. Your application decides who can open it.' },
    ],
    rule: {
      title: 'The template is a text file.',
      body: 'Document Generation replaces `#d.holder` with the name of the licence holder. Templates use Typst, a language for writing documents.',
      link: { href: docs + '/reference/document-generation-payload/', label: 'See what a template can use' },
    },
  },
  messaging: {
    points: [
      { title: 'Sends by email or SMS', body: 'Connect your own provider. Your application supplies the address and checks consent.' },
      { title: 'Uses wording you approved', body: 'The caller picks a template and a language, then sends the data. It can’t change the wording.' },
      { title: 'Avoids sending twice', body: 'If your application loses the reply, it can repeat the request with the same key. Notifications remembers the key for seven days by default.' },
      { title: 'Records each attempt', body: 'See what your provider reported. An accepted message gives no proof that the person read it. With SMTP, you get no delivery report.' },
    ],
    rule: {
      title: 'The notice is a text file.',
      body: 'Notifications fills in the name, the licence number and the date. Each language has its own file.',
      link: { href: '/examples/', label: 'See the whole licence example' },
    },
  },
};

// The excerpts show part of a file, with their common left indent removed.
// The link beside each excerpt opens its source at the same tag as the exercise.
export const productGuides = (locale: Locale): Record<ProductKey, ProductGuide> => {
  const t = translator(locale);
  const products = locale === 'fr' ? frenchProducts : englishProducts;
  const product = (key: ProductKey) => {
    const item = products.find(entry => entry.key === key);
    if (!item) throw new Error(`Missing ${locale} product: ${key}`);
    return item;
  };

  return {
    'base-registry': {
      product: product('base-registry'),
      operations: '/self-hosting/',
      title: [t('Build a register.', 'Créez un registre.'), t('Decide who can change it.', 'Réglez les accès.')],
      lead: t(
        'Base Registry Engine keeps the official records your service relies on, such as licences, farms or schools. You decide who can read them, who can change them and what needs approval.',
        'Décrivez en YAML les fiches, les droits et les modifications possibles. Base Registry Engine fournit une API à votre application et conserve l’historique de chaque fiche dans PostgreSQL.',
      ),
      example: locale === 'fr' ? {
        exercise: 'Deux districts, un seul annuaire.',
        setup: 'Un terminal et un moteur Docker en cours d’exécution',
        question: 'Qui peut trouver cette fiche ?',
        choices: [
          {
            label: 'District A', value: 'Example contact',
            detail: 'L’agent de la zone A trouve la fiche de son district.',
          },
          {
            label: 'District B', value: '[]',
            detail: 'Même rôle, autre district. L’agent de la zone B obtient une liste vide.',
          },
        ],
        file: {
          name: 'registry.yaml',
          path: 'products/breg/examples/minimal/registry.yaml',
          excerpt: `rowBoundaries:
  - field: jurisdiction
    claim: jurisdiction
    operator: equals`,
        },
        explanation: 'La règle compare le district de la fiche à celui de l’agent connecté. Si les districts diffèrent, la fiche entière disparaît des résultats.',
      } : undefined,
      plain: locale === 'en' ? plainGuides['base-registry'] : undefined,
      fit: t('What you add around it.', 'Quelles modifications exigent un accord ?'),
      integration: t(
        'Your application supplies the screens, and your sign-in service says who the person is. The register checks their access and the current record before it applies a change. Add Registry Casework when a colleague must approve.',
        'Dans un registre des établissements de santé, un agent peut inscrire une clinique directement. Pour corriger l’adresse, vous pouvez exiger l’accord préalable d’un responsable. Votre application fournit les écrans. Le registre vérifie les droits de l’appelant et l’état de la fiche avant de la modifier.',
      ),
      api: docs + '/reference/breg-api/',
      links: [
        ...(locale === 'fr' ? [
          { href: '/ai/#directory', label: 'Ajouter un numéro de poste' },
          { href: docs + '/tutorials/change-a-registry-with-an-action/', label: 'Modifier le courriel d’un contact' },
        ] : []),
        { href: '/products/casework/', label: t('Add a staff review', 'Faire examiner la demande par un agent') },
        { href: docs + '/operate/breg/', label: t('Run the register on PostgreSQL', 'Exploiter le registre avec PostgreSQL') },
      ],
    },

    'evidence-gateway': {
      product: product('evidence-gateway'),
      operations: docs + '/tutorials/integrate-evidence-candidate-with-docker-compose/',
      title: [t('Check a fact without', 'Vérifiez l’âge'), t('sharing the record.', 'sans révéler la date.')],
      lead: t(
        'A planning office needs to know if a surveyor’s licence is active. Registry Evidence checks the register and returns a signed yes or no. The office does not receive the licence record.',
        'Un service de prestations veut savoir si une personne a au moins 18 ans. Registry Evidence interroge votre registre et signe la réponse. Le service ne reçoit pas la date de naissance.',
      ),
      example: locale === 'fr' ? {
        exercise: 'Que reçoit le service ?',
        setup: 'Un terminal et le registre fictif fourni',
        question: '18 ans ou plus ?',
        choices: [
          {
            label: 'Adulte', value: 'yes',
            detail: 'La réponse vérifiée confirme que la personne a au moins 18 ans.',
          },
          {
            label: 'Mineur', value: 'no',
            detail: 'Le registre a trouvé la fiche. La personne a moins de 18 ans.',
          },
          {
            label: 'Fiche absente', value: 'unavailable',
            detail: 'Aucune fiche ne correspond. Le service doit encore vérifier l’âge.',
          },
        ],
        file: {
          name: 'evidence.yaml',
          path: 'products/evidence/examples/standalone/evidence.yaml',
          excerpt: `validitySeconds: 300
subjectBinding: audience-scoped
representations:
- signed-jws
observationTimezone: Asia/Bangkok`,
        },
        explanation: 'Le registre fictif fournit à Registry Evidence une date de naissance et une région. Le calcul suit l’heure de Bangkok. Le service reçoit « oui » ou « non ». La réponse signée reste valable cinq minutes.',
      } : undefined,
      plain: locale === 'en' ? plainGuides['evidence-gateway'] : undefined,
      fit: t('Keep your existing register.', 'Conservez votre registre actuel.'),
      integration: t(
        'Connect your own API and specify which application can ask each question and for what purpose. A signature lets the office check who issued the answer and whether it changed. The register stays responsible for accurate records. The office decides what to do with the answer.',
        'Reliez votre API et précisez quelle application peut poser chaque question et dans quel but. La signature permet au service de vérifier l’origine et l’intégrité de la réponse. Le registre reste responsable de l’exactitude des fiches. Le service décide de l’attribution de la prestation.',
      ),
      api: docs + '/reference/apis/registry-evidence/',
      links: [
        { href: docs + '/tutorials/connect-an-institution-source/', label: t('Connect a source API', 'Relier l’API d’un registre') },
        { href: docs + '/tutorials/control-who-can-request-evidence/', label: t('Set permissions per application', 'Définir les droits de chaque application') },
        { href: docs + '/tutorials/build-and-deploy-evidence-project/', label: t('Build and deploy an Evidence project', 'Tester la règle de majorité et déployer') },
        { href: '/products/base-registry/', label: t('Build a register from scratch', 'Créer un nouveau registre') },
      ],
    },

    casework: {
      product: product('casework'),
      operations: docs + '/operate/casework/',
      title: [t('Send a request', 'Confiez un dossier'), t('for staff review.', 'à un agent.')],
      lead: t(
        'Some changes need a second person to agree. Registry Casework sends each request to the right team, records the decision and returns the outcome to your application.',
        'Choisissez qui peut examiner une demande et quelles décisions prendre. Registry Casework oriente la demande vers la bonne équipe, suit les échéances et transmet le résultat à votre application.',
      ),
      example: locale === 'fr' ? {
        exercise: 'Une décision, deux rôles.',
        setup: 'Docker, curl et jq',
        question: 'Qui peut consulter la tâche ?',
        choices: [
          {
            label: 'Demandeur', value: '403',
            detail: 'L’application a transmis la demande. Elle ne peut pas consulter la tâche de l’agent.',
          },
          {
            label: 'Agent', value: '204',
            detail: 'Un agent habilité prend le dossier en charge et confirme le lot. Casework consigne sa décision.',
          },
          {
            label: 'Résultat', value: 'confirmed',
            detail: 'L’application peut lire le résultat. L’identité de l’agent reste confidentielle.',
          },
        ],
        file: {
          name: 'casework.yaml',
          path: 'products/casework/examples/standalone-decision/casework.yaml',
          excerpt: `stages:
  - id: answer
    queue: decisions
    decidingProfiles: [staff]
    excludeInitiator: false
    requiredApprovals: 1`,
        },
        explanation: 'La demande contient les informations à examiner. Vous pouvez donc faire le test sans connecter de registre. Ce projet exige la décision d’un agent habilité. Seul l’exemple sur l’autorisation d’exercer exclut aussi l’agent qui a soumis la demande.',
      } : undefined,
      plain: locale === 'en' ? plainGuides.casework : undefined,
      fit: t('Apply a correction after review.', 'Appliquez une correction après examen.'),
      integration: t(
        'Your application sends the proposed change. A colleague checks it in your staff application, and Casework records the decision. A separately authorised request asks Base Registry Engine to apply the change. You can also connect another register.',
        'Pour corriger une autorisation, votre portail transmet la modification proposée. Un agent l’examine dans son application métier. Casework consigne la décision. Un appel distinct et autorisé demande au registre d’appliquer la correction. Vous pouvez relier Base Registry Engine ou intégrer un autre registre.',
      ),
      api: docs + '/reference/apis/registry-casework/',
      links: [
        { href: docs + '/configure/casework/', label: t('Write a review policy', 'Définir les règles d’examen') },
        { href: caseworkIntegrationHref, label: t('Review a proposed register change', 'Examiner une modification du registre') },
        { href: '/products/base-registry/', label: t('Explore Base Registry Engine', 'Découvrir Base Registry Engine') },
        { href: docs + '/operate/casework/', label: t('Deploy Casework', 'Déployer Casework') },
      ],
    },

    render: {
      product: product('render'),
      operations: docs + '/operate/registry-document-generation/',
      title: [t('Turn a record', 'Créez un PDF.'), t('into a letter.', 'Apposez votre cachet.')],
      lead: t(
        'Registry Document Generation makes letters, certificates and receipts. It fills in your template with data from the record and returns a PDF. Once configured, it can add your institution’s digital seal.',
        'Associez un modèle Typst à vos données et à une date d’émission. Registry Document Generation crée le PDF hors ligne ou par HTTP. Une fois configuré, le service peut y apposer le cachet électronique de votre institution.',
      ),
      example: locale === 'fr' ? {
        exercise: 'Une lettre, deux modes de production.',
        setup: 'Deux terminaux, curl 7.76 ou plus, jq, OpenSSL et le port 64123',
        question: 'Pouvez-vous reproduire la lettre ?',
        choices: [
          {
            label: 'Heure fixe', value: 'identical',
            detail: 'À données, heure, modèle et version du moteur identiques, les deux PDF sans cachet sont identiques octet par octet.',
          },
          {
            label: 'Heure absente', value: 'document-generation.issued-at-missing',
            detail: 'HTTP 400. Indiquez la date et l’heure dans le champ issuedAt de la requête.',
          },
        ],
        file: {
          name: 'document-generation.yaml',
          path: 'crates/registry-document-generation/src/init.rs',
          excerpt: `documentTypes:
  - id: letter
    version: 1
    entryFile: templates/letter.typ
    schemaFile: schemas/letter.schema.json
    labels: [en]`,
        },
        explanation: 'Le projet associe le modèle à un schéma qui décrit les données attendues. Le tutoriel compare deux lettres sans cachet. Un cachet électronique PAdES inclut l’heure de signature. Deux exemplaires cachetés peuvent donc différer.',
      } : undefined,
      plain: locale === 'en' ? plainGuides.render : undefined,
      fit: t('Your application issues the letter.', 'Qui délivre l’autorisation ?'),
      integration: t(
        'It decides when to issue the letter, stores it and controls who can open it. To seal documents in production, authorise each caller through OpenID Connect. You also need a certificate, and a signing key that can’t leave Vault or OpenBao Transit.',
        'Votre application décide quand délivrer l’autorisation et gère le stockage et les accès. Document Generation ne conserve aucun PDF. En production, le cachet exige des appelants autorisés via OpenID Connect, un certificat et une clé non exportable dans Vault ou OpenBao Transit.',
      ),
      api: docs + '/reference/apis/document-generation/',
      links: [
        { href: docs + '/operate/registry-document-generation/#use-a-test-seal-in-development', label: t('Try a test seal', 'Essayer un cachet de test') },
        { href: docs + '/operate/registry-document-generation/#seal-documents', label: t('Set up PAdES sealing', 'Configurer le cachet PAdES') },
        { href: docs + '/start/documents/', label: t('Store a verified copy', 'Conserver un exemplaire vérifié') },
        { href: '/products/messaging/', label: t('Tell the holder with Notifications', 'Prévenir le demandeur') },
      ],
    },

    messaging: {
      product: product('messaging'),
      operations: docs + '/operate/notifications/',
      title: [t('Send a notice.', 'Envoyez un avis.'), t('Send it once.', 'Suivez son envoi.')],
      lead: t(
        'Registry Notifications sends an email or SMS through your provider, using wording that you approved in advance. It records what happened to each message.',
        'Envoyez un courriel ou un SMS par appel API. Registry Notifications complète un modèle approuvé, le transmet à votre prestataire et consigne le résultat.',
      ),
      example: locale === 'fr' ? {
        exercise: 'Un rendez-vous, deux canaux.',
        setup: 'Docker, curl 7.76 ou plus et jq',
        question: 'Le rappel est-il arrivé ?',
        choices: [
          {
            label: 'SMS', value: 'delivered',
            detail: 'La passerelle SMS simulée a accepté le message puis en a confirmé la remise.',
          },
          {
            label: 'Courriel', value: 'submitted',
            detail: 'Le serveur de messagerie a accepté le courriel. Le statut de remise reste « unavailable » avec SMTP.',
          },
        ],
        file: {
          name: 'notifications.yaml',
          path: 'products/notifications/examples/starter/notifications.yaml',
          excerpt: `reminders-sms:
  channel: sms
  provider: sms-gateway
  sender: Registry
  maximumSegments: 2`,
        },
        explanation: 'Le profil d’envoi désigne le canal et le prestataire. Pour ce test local, ouvrez le rappel en français dans Mailpit. L’acceptation d’un message par le prestataire ne prouve pas que la personne l’a lu.',
      } : undefined,
      plain: locale === 'en' ? plainGuides.messaging : undefined,
      fit: t('Keep the letter in your portal.', 'Gardez l’autorisation dans votre portail.'),
      integration: t(
        'Your application decides when to send. A short notice can ask the holder to sign in and collect the letter, so the letter itself never goes by email or SMS.',
        'Votre application vérifie le consentement, choisit l’adresse et décide du moment de l’envoi. Un avis invite la personne à se connecter pour récupérer son PDF. Si vous perdez la réponse, renvoyez la même requête avec la même clé d’idempotence tant que le reçu reste disponible.',
      ),
      api: docs + '/reference/apis/registry-notifications/',
      links: [
        { href: docs + '/configure/notifications/', label: t('Write a message template', 'Rédiger un modèle de message') },
        { href: '/products/render/', label: t('Make the letter with Document Generation', 'Créer l’autorisation en PDF') },
        { href: docs + '/configure/casework-task-hooks/#send-an-email-with-registry-notifications', label: t('Email a reviewer', 'Prévenir un agent par courriel') },
        { href: docs + '/operate/notifications/', label: t('Connect your provider', 'Relier votre prestataire') },
      ],
    },
  };
};

// The French Products page follows a renewal. The English page follows the licence.
export const renewalSteps = [
  {
    key: 'evidence-gateway',
    title: 'Vérifier l’immatriculation',
    body: 'Le portail demande au registre des entreprises si la société est active. Le service des autorisations reçoit une réponse signée.',
    route: 'POST /v1/evidence',
  },
  {
    key: 'casework',
    title: 'Instruire la demande',
    body: 'Un agent examine le renouvellement proposé dans votre application métier. Casework consigne sa décision et la transmet au système demandeur.',
    route: 'POST /v1/review-requests',
  },
  {
    key: 'base-registry',
    title: 'Mettre à jour l’autorisation',
    body: 'Après accord, un appelant habilité demande au registre d’appliquer la proposition. Le registre vérifie les droits et l’état de la fiche avant de la modifier.',
    route: 'POST /v1/proposals/{proposal_id}/apply',
  },
  {
    key: 'render',
    title: 'Produire le PDF',
    body: 'Votre application demande un PDF portant le cachet électronique à partir de la fiche mise à jour. Votre institution en contrôle la délivrance et l’accès.',
    route: 'POST /v1/seal/{documentType}',
  },
  {
    key: 'messaging',
    title: 'Prévenir le demandeur',
    body: 'Votre application demande l’envoi d’un avis qui invite la personne à revenir sur le portail. L’acceptation par le prestataire ne garantit pas la remise.',
    route: 'POST /v1/messages',
  },
] satisfies { key: ProductKey; title: string; body: string; route: string }[];
