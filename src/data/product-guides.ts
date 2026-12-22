import { translator, type Locale } from '../i18n.ts';
import { products as englishProducts, caseworkIntegrationHref } from './products.ts';
import { products as frenchProducts } from './fr/products.ts';

export type ProductKey = (typeof englishProducts)[number]['key'];

export interface ProductGuide {
  product: (typeof englishProducts)[number] | (typeof frenchProducts)[number];
  title: [string, string];
  lead: string;
  question: string;
  choices: { label: string; value: string; detail: string }[];
  exercise: string;
  setup: string;
  file: { name: string; path: string; excerpt: string };
  explanation: string;
  fit: string;
  integration: string;
  api: string;
  operations: string;
  links: { href: string; label: string }[];
}

const docs = 'https://docs.registrystack.org';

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
      title: [t('Build a register.', 'Créez un registre.'), t('Decide who sees what.', 'Réglez les accès.')],
      lead: t(
        'Define records, permissions and changes in YAML. Base Registry Engine gives your application an API and keeps a history of each record in PostgreSQL.',
        'Décrivez en YAML les fiches, les droits et les modifications possibles. Base Registry Engine fournit une API à votre application et conserve l’historique de chaque fiche dans PostgreSQL.',
      ),
      question: t('Who can find this contact?', 'Qui peut trouver cette fiche ?'),
      choices: [
        {
          label: 'District A', value: 'Example contact',
          detail: t('The officer in zone-a finds the contact in their district.', 'L’agent de la zone A trouve la fiche de son district.'),
        },
        {
          label: 'District B', value: '[]',
          detail: t('Same role, different district. The officer in zone-b gets an empty list.', 'Même rôle, autre district. L’agent de la zone B obtient une liste vide.'),
        },
      ],
      exercise: t('Two districts, one directory.', 'Deux districts, un seul annuaire.'),
      setup: t('A terminal and a running Docker engine', 'Un terminal et un moteur Docker en cours d’exécution'),
      file: {
        name: 'registry.yaml',
        path: 'products/breg/examples/minimal/registry.yaml',
        excerpt: `rowBoundaries:
  - field: jurisdiction
    claim: jurisdiction
    operator: equals`,
      },
      explanation: t(
        'This rule compares the district on the record with the one in the officer’s identity. A mismatch hides the whole record from that search.',
        'La règle compare le district de la fiche à celui de l’agent connecté. Si les districts diffèrent, la fiche entière disparaît des résultats.',
      ),
      fit: t('Which changes need approval?', 'Quelles modifications exigent un accord ?'),
      integration: t(
        'In a facility register, you can let district staff add a clinic directly. For an address correction, ask a supervisor to review a proposal first. Your application supplies the screens. The register checks the caller and the current record before applying the change.',
        'Dans un registre des établissements de santé, un agent peut inscrire une clinique directement. Pour corriger l’adresse, vous pouvez exiger l’accord préalable d’un responsable. Votre application fournit les écrans. Le registre vérifie les droits de l’appelant et l’état de la fiche avant de la modifier.',
      ),
      api: docs + '/reference/breg-api/',
      links: [
        { href: '/ai/#directory', label: t('Add an internal extension', 'Ajouter un numéro de poste interne') },
        { href: docs + '/tutorials/change-a-registry-with-an-action/', label: t('Change a contact’s email', 'Modifier le courriel d’un contact') },
        { href: '/products/casework/', label: t('Add a staff review', 'Faire examiner la demande par un agent') },
        { href: docs + '/operate/breg/', label: t('Run the register on PostgreSQL', 'Exploiter le registre avec PostgreSQL') },
      ],
    },

    'evidence-gateway': {
      product: product('evidence-gateway'),
      operations: docs + '/tutorials/integrate-evidence-candidate-with-docker-compose/',
      title: [t('Check age without', 'Vérifiez l’âge'), t('sharing birth dates.', 'sans révéler la date.')],
      lead: t(
        'Let a benefits office ask if an applicant is at least 18. Registry Evidence reads your source and sends a signed answer. The office never sees the date of birth.',
        'Un service de prestations veut savoir si une personne a au moins 18 ans. Registry Evidence interroge votre registre et signe la réponse. Le service ne reçoit pas la date de naissance.',
      ),
      question: t('Is this applicant at least 18?', '18 ans ou plus ?'),
      choices: [
        {
          label: t('Adult', 'Adulte'), value: 'yes',
          detail: t('The verified answer says the applicant is at least 18.', 'La réponse vérifiée confirme que la personne a au moins 18 ans.'),
        },
        {
          label: t('Minor', 'Mineur'), value: 'no',
          detail: t('The source found the record. The applicant is under 18.', 'Le registre a trouvé la fiche. La personne a moins de 18 ans.'),
        },
        {
          label: t('No match', 'Fiche absente'), value: 'unavailable',
          detail: t('The source found no record. The office still needs proof of age.', 'Aucune fiche ne correspond. Le service doit encore vérifier l’âge.'),
        },
      ],
      exercise: t('What does the office learn?', 'Que reçoit le service ?'),
      setup: t('One terminal and the included test source', 'Un terminal et le registre fictif fourni'),
      file: {
        name: 'evidence.yaml',
        path: 'products/evidence/examples/standalone/evidence.yaml',
        excerpt: `validitySeconds: 300
subjectBinding: audience-scoped
representations:
- signed-jws
observationTimezone: Asia/Bangkok`,
      },
      explanation: t(
        'The test register supplies a birth date and a region to Evidence. The age check uses Bangkok time and returns one yes or no to the office. The signed answer is valid for five minutes.',
        'Le registre fictif fournit à Registry Evidence une date de naissance et une région. Le calcul suit l’heure de Bangkok. Le service reçoit « oui » ou « non ». La réponse signée reste valable cinq minutes.',
      ),
      fit: t('Keep your existing register.', 'Conservez votre registre actuel.'),
      integration: t(
        'Connect your own API and specify which application can ask each question and for what purpose. A signature lets the office check who issued the answer and whether it changed. The source remains responsible for accurate records. The office decides eligibility.',
        'Reliez votre API et précisez quelle application peut poser chaque question et dans quel but. La signature permet au service de vérifier l’origine et l’intégrité de la réponse. Le registre reste responsable de l’exactitude des fiches. Le service décide de l’attribution de la prestation.',
      ),
      api: docs + '/reference/apis/registry-evidence/',
      links: [
        { href: docs + '/tutorials/connect-an-institution-source/', label: t('Connect a source API', 'Relier l’API d’un registre') },
        { href: docs + '/tutorials/control-who-can-request-evidence/', label: t('Set permissions per application', 'Définir les droits de chaque application') },
        { href: docs + '/tutorials/build-and-deploy-evidence-project/', label: t('Test the birthday rule and deploy', 'Tester la règle de majorité et déployer') },
        { href: '/products/base-registry/', label: t('Build a register from scratch', 'Créer un nouveau registre') },
      ],
    },

    casework: {
      product: product('casework'),
      operations: docs + '/operate/casework/',
      title: [t('Send a request', 'Confiez un dossier'), t('for staff review.', 'à un agent.')],
      lead: t(
        'Choose who can review a request and which decisions they can make. Registry Casework assigns work to a queue, tracks deadlines and returns the outcome to your application.',
        'Choisissez qui peut examiner une demande et quelles décisions prendre. Registry Casework oriente la demande vers la bonne équipe, suit les échéances et transmet le résultat à votre application.',
      ),
      question: t('Who can open the review task?', 'Qui peut consulter la tâche ?'),
      choices: [
        {
          label: t('Requester', 'Demandeur'), value: '403',
          detail: t('The application submitted the request. It cannot open the staff task.', 'L’application a transmis la demande. Elle ne peut pas consulter la tâche de l’agent.'),
        },
        {
          label: t('Reviewer', 'Agent'), value: '204',
          detail: t('An authorised reviewer claims the task and confirms the batch. Casework saves the decision.', 'Un agent habilité prend le dossier en charge et confirme le lot. Casework consigne sa décision.'),
        },
        {
          label: t('Result', 'Résultat'), value: 'confirmed',
          detail: t('The application can read the outcome without learning the reviewer’s identity.', 'L’application peut lire le résultat. L’identité de l’agent reste confidentielle.'),
        },
      ],
      exercise: t('One decision, two roles.', 'Une décision, deux rôles.'),
      setup: t('Docker, curl and jq', 'Docker, curl et jq'),
      file: {
        name: 'casework.yaml',
        path: 'products/casework/examples/standalone-decision/casework.yaml',
        excerpt: `stages:
  - id: answer
    queue: decisions
    decidingProfiles: [staff]
    requiredApprovals: 1`,
      },
      explanation: t(
        'The request includes a snapshot, so you can try this without connecting a register. The policy names the queue and requires one decision from a staff member.',
        'La demande contient les informations à examiner. Vous pouvez donc faire le test sans connecter de registre. La règle désigne la file de traitement et exige la décision d’un agent.',
      ),
      fit: t('Apply a correction after review.', 'Appliquez une correction après examen.'),
      integration: t(
        'For a licence correction, your portal submits the proposed change. An officer checks it in your staff application. Casework records the decision. A separate, authorised request asks the register to apply the correction. You can connect Base Registry Engine or integrate another register.',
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
      operations: docs + '/operate/registry-render/',
      title: [t('Generate a PDF.', 'Créez un PDF.'), t('Add your seal.', 'Apposez votre cachet.')],
      lead: t(
        'Combine a Typst template with your data and an issue time. Registry Render creates the PDF offline or over HTTP. A configured service can add your institution’s digital seal.',
        'Associez un modèle Typst à vos données et à une date d’émission. Registry Render crée le PDF hors ligne ou par HTTP. Une fois configuré, le service peut y apposer le cachet électronique de votre institution.',
      ),
      question: t('Can you reproduce the letter?', 'Pouvez-vous reproduire la lettre ?'),
      choices: [
        {
          label: t('Fixed time', 'Heure fixe'), value: 'identical',
          detail: t('Same data, issue time, package and renderer version. Both unsigned PDFs have the same bytes.', 'À données, heure, modèle et version du moteur identiques, les deux PDF sans cachet sont identiques octet par octet.'),
        },
        {
          label: t('Time missing', 'Heure absente'), value: 'render.issued-at-missing',
          detail: t('HTTP 400. Supply issuedAt in the request. Render cannot choose the issue time for you.', 'HTTP 400. Indiquez la date et l’heure dans le champ issuedAt de la requête.'),
        },
      ],
      exercise: t('One letter, two ways to render it.', 'Une lettre, deux modes de production.'),
      setup: t('Two terminals, curl 7.76+, jq, OpenSSL and port 64123', 'Deux terminaux, curl 7.76 ou plus, jq, OpenSSL et le port 64123'),
      file: {
        name: 'render.yaml',
        path: 'crates/registry-render/src/init.rs',
        excerpt: `documentTypes:
  - id: letter
    version: 1
    entryFile: templates/letter.typ
    schemaFile: schemas/letter.schema.json
    labels: [en]`,
      },
      explanation: t(
        'The project pairs a template with a schema for its input. The tutorial compares unsigned letters. A PAdES digital seal includes the signing time, so two sealed copies can differ.',
        'Le projet associe le modèle à un schéma qui décrit les données attendues. Le tutoriel compare deux lettres sans cachet. Un cachet électronique PAdES inclut l’heure de signature. Deux exemplaires cachetés peuvent donc différer.',
      ),
      fit: t('Who issues the licence?', 'Qui délivre l’autorisation ?'),
      integration: t(
        'Your application decides when to issue the licence and controls storage and access. Render keeps no PDF. For a production seal, authorise each caller through OpenID Connect and configure a certificate and a non-exportable key in Vault or OpenBao Transit.',
        'Votre application décide quand délivrer l’autorisation et gère le stockage et les accès. Render ne conserve aucun PDF. En production, le cachet exige des appelants autorisés via OpenID Connect, un certificat et une clé non exportable dans Vault ou OpenBao Transit.',
      ),
      api: docs + '/reference/apis/render/',
      links: [
        { href: docs + '/operate/registry-render/#use-a-test-seal-in-development', label: t('Try a test seal', 'Essayer un cachet de test') },
        { href: docs + '/operate/registry-render/#seal-documents', label: t('Set up PAdES sealing', 'Configurer le cachet PAdES') },
        { href: docs + '/start/documents/', label: t('Store a verified copy', 'Conserver un exemplaire vérifié') },
        { href: '/products/messaging/', label: t('Notify the applicant', 'Prévenir le demandeur') },
      ],
    },

    messaging: {
      product: product('messaging'),
      operations: docs + '/operate/messaging/',
      title: [t('Send a notice.', 'Envoyez un avis.'), t('Check its status.', 'Suivez son envoi.')],
      lead: t(
        'Send one email or SMS per API request. Registry Messaging fills in an approved template, contacts your provider and records what happened.',
        'Envoyez un courriel ou un SMS par appel API. Registry Messaging complète un modèle approuvé, le transmet à votre prestataire et consigne le résultat.',
      ),
      question: t('Did the reminder arrive?', 'Le rappel est-il arrivé ?'),
      choices: [
        {
          label: 'SMS', value: 'delivered',
          detail: t('The mock SMS gateway accepted the message and later reported delivery.', 'La passerelle SMS simulée a accepté le message puis en a confirmé la remise.'),
        },
        {
          label: t('Email', 'Courriel'), value: 'submitted',
          detail: t('The mail server accepted the message. The delivery report stays unavailable over SMTP.', 'Le serveur de messagerie a accepté le courriel. Le statut de remise reste « unavailable » avec SMTP.'),
        },
      ],
      exercise: t('One appointment, two channels.', 'Un rendez-vous, deux canaux.'),
      setup: t('Docker, curl 7.76+ and jq', 'Docker, curl 7.76 ou plus et jq'),
      file: {
        name: 'messaging.yaml',
        path: 'products/messaging/examples/starter/messaging.yaml',
        excerpt: `reminders-sms:
  channel: sms
  provider: sms-gateway
  sender: Registry
  maximumSegments: 2`,
      },
      explanation: t(
        'The sender profile selects a channel and a provider. In the local exercise, you can open the French reminder in Mailpit. A real provider accepting a message gives you no proof the person read it.',
        'Le profil d’envoi désigne le canal et le prestataire. Pour ce test local, ouvrez le rappel en français dans Mailpit. L’acceptation d’un message par le prestataire ne prouve pas que la personne l’a lu.',
      ),
      fit: t('Keep the licence in your portal.', 'Gardez l’autorisation dans votre portail.'),
      integration: t(
        'Your application checks consent, selects the address and decides when to send. A short notice can tell the applicant to sign in to collect their PDF. If you lose the reply, repeat the same request with the same idempotency key while the receipt is available.',
        'Votre application vérifie le consentement, choisit l’adresse et décide du moment de l’envoi. Un avis invite la personne à se connecter pour récupérer son PDF. Si vous perdez la réponse, renvoyez la même requête avec la même clé d’idempotence tant que le reçu reste disponible.',
      ),
      api: docs + '/reference/apis/registry-messaging/',
      links: [
        { href: docs + '/configure/messaging/', label: t('Write a message template', 'Rédiger un modèle de message') },
        { href: '/products/render/', label: t('Generate the licence PDF', 'Créer l’autorisation en PDF') },
        { href: docs + '/tutorials/review-an-application-and-send-a-notice/', label: t('Notify after a review', 'Prévenir le demandeur après examen') },
        { href: docs + '/operate/messaging/', label: t('Connect your provider', 'Relier votre prestataire') },
      ],
    },
  };
};

export const renewalSteps = (locale: Locale) => {
  const t = translator(locale);
  return [
    {
      key: 'evidence-gateway',
      title: t('Check the business registration', 'Vérifier l’immatriculation'),
      body: t(
        'The portal asks the business register whether the company is active. The licensing office receives a signed answer.',
        'Le portail demande au registre des entreprises si la société est active. Le service des autorisations reçoit une réponse signée.',
      ),
      route: 'POST /v1/evidence',
    },
    {
      key: 'casework',
      title: t('Review the renewal', 'Instruire la demande'),
      body: t(
        'Your application opens a review in Casework. An officer decides the renewal in the staff application. The requesting system then reads the decision.',
        'Un agent examine le renouvellement proposé dans votre application métier. Casework consigne sa décision et la transmet au système demandeur.',
      ),
      route: 'POST /v1/review-requests',
    },
    {
      key: 'base-registry',
      title: t('Update the licence', 'Mettre à jour l’autorisation'),
      body: t(
        'After approval, an authorised caller asks the register to apply the proposal. The register checks permission and the current record before it writes.',
        'Après accord, un appelant habilité demande au registre d’appliquer la proposition. Le registre vérifie les droits et l’état de la fiche avant de la modifier.',
      ),
      route: 'POST /v1/proposals/{proposal_id}/apply',
    },
    {
      key: 'render',
      title: t('Create the PDF', 'Produire le PDF'),
      body: t(
        'Your application requests a digitally sealed PDF using data from the updated record. Your institution controls issuance and access.',
        'Votre application demande un PDF portant le cachet électronique à partir de la fiche mise à jour. Votre institution en contrôle la délivrance et l’accès.',
      ),
      route: 'POST /v1/seal/{documentType}',
    },
    {
      key: 'messaging',
      title: t('Notify the applicant', 'Prévenir le demandeur'),
      body: t(
        'Your application requests a notice inviting the applicant back to the portal. The provider can accept a message before anyone receives it.',
        'Votre application demande l’envoi d’un avis qui invite la personne à revenir sur le portail. L’acceptation par le prestataire ne garantit pas la remise.',
      ),
      route: 'POST /v1/messages',
    },
  ] satisfies { key: ProductKey; title: string; body: string; route: string }[];
};
