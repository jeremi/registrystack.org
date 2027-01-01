import { contactEmail } from '../contact.ts';
import * as original from '../govtech-site.ts';
import type { StudioPage } from '../govtech-site.ts';
import { sectorPages } from './govtech-sectors.ts';

export { sectorPages };

// The routing keys and anchors are common to both languages.
type Wording = Pick<StudioPage, 'label' | 'title' | 'lead' | 'description' | 'action'>;
type Example = Wording & Pick<typeof original.solutionPages[number], 'summary' | 'example' | 'question' | 'prompt'>;

const examples: Record<string, Example> = {
  registration: {
    label: 'Enregistrement',
    title: 'Comment éviter d’inscrire deux fois la même exploitation ?',
    description: 'Un district tient un registre agricole. Dans cet exemple fictif, deux noms désignent la même exploitation.',
    lead: 'Une exploitation agricole peut avoir plusieurs noms dans la région. Avant de créer une fiche, les agents vérifient si elle figure déjà au registre.',
    summary: 'Vérifier si une exploitation figure déjà au registre avant de l’inscrire.',
    example: 'Inscrire une exploitation agricole',
    question: 'Que souhaitez-vous inscrire au registre ?',
    prompt: 'Précisez qui peut créer une fiche et comment les agents vérifient qu’elle n’existe pas déjà.',
  },
  licensing: {
    label: 'Licences et permis',
    title: 'Comment remplacer un justificatif illisible ?',
    description: 'Dans cet exemple fictif, une personne qui demande le renouvellement de sa licence de taxi fournit une copie plus lisible du certificat de contrôle.',
    lead: 'Pour renouveler une licence de taxi, il faut joindre un certificat de contrôle. Comment demander une copie lisible sans obliger la personne à refaire toute sa demande ?',
    summary: 'Vérifier les justificatifs, demander un complément et consigner la décision.',
    example: 'Renouveler une licence de taxi',
    question: 'Quel permis ou quelle licence souhaitez-vous traiter en premier ?',
    prompt: 'Indiquez qui en fait la demande et ce que vos agents doivent vérifier. Si vous avez un formulaire vierge, nous pouvons l’examiner ensemble.',
  },
  applications: {
    label: 'Instruction des demandes',
    title: 'Qui peut rectifier l’adresse d’un commerce ?',
    description: 'Dans cet exemple fictif, une commerçante signale une erreur d’adresse. Un agent examine sa demande avant la rectification du registre.',
    lead: 'Une commerçante repère une erreur dans le registre des entreprises. Qui examine sa demande ? Qui peut ensuite modifier l’adresse dans le registre ?',
    summary: 'Confier chaque dossier à un agent et conserver la trace des échanges.',
    example: 'Rectifier l’adresse d’un commerce',
    question: 'À quel moment les dossiers prennent-ils du retard ?',
    prompt: 'Lorsqu’un agent transmet un dossier à un collègue, de quelles informations ce dernier a-t-il besoin pour poursuivre l’instruction ?',
  },
  enrolment: {
    label: 'Inscription à un programme',
    title: 'Comment l’école peut-elle vérifier une inscription ?',
    description: 'Dans cet exemple fictif, la cantine vérifie l’inscription à un programme d’aide sans consulter le dossier social de la famille.',
    lead: 'Une famille bénéficie d’un programme d’aide. Le service de restauration scolaire doit vérifier cette inscription avant d’appliquer ses propres critères.',
    summary: 'Enregistrer une inscription et permettre à un autre service de la vérifier.',
    example: 'Vérifier une inscription',
    question: 'Qui doit pouvoir vérifier une inscription ?',
    prompt: 'Indiquez qui accepte les demandes et ce que les organismes qui assurent le service doivent savoir.',
  },
  verification: {
    label: 'Vérification',
    title: 'Quand l’hôpital doit-il demander une nouvelle attestation à l’infirmière ?',
    description: 'Dans cet exemple fictif, un hôpital vérifie qu’une infirmière est autorisée à exercer sans consulter tout son parcours professionnel.',
    lead: 'Une infirmière présente une attestation datée à l’hôpital qui souhaite la recruter. Dans quels cas faut-il demander une vérification plus récente ?',
    summary: 'Permettre à une personne de justifier un fait sans transmettre tout son dossier.',
    example: 'Vérifier une autorisation d’exercice',
    question: 'Quelle information faut-il vérifier ?',
    prompt: 'Précisez qui détient l’information et de quand doit dater la vérification.',
  },
};

export const solutionPages = original.solutionPages.map(({key, href, jump}) => ({
  key, href, jump, ...examples[key], action: 'Essayer l’exemple',
}));

const wording: Record<string, Wording> = {
  home: {
    label: 'GovTech Studio',
    title: 'Concevez et développez vos services publics avec l’IA.',
    lead: 'Avec l’IA, passez des textes au cahier des charges, puis testez votre service. Hébergez-le sur site ou dans votre propre cloud.',
  },
  'service-designer': {
    label: 'Service Designer',
    title: 'Des textes au cahier des charges.',
    lead: 'Avec l’IA, comparez les textes aux pratiques de terrain. Retrouvez l’origine de chaque exigence et décidez quels justificatifs demander aux usagers.',
    description: 'Retrouvez la source de chaque exigence avec Service Designer. Exportez le cahier des charges pour développer le service sur la plateforme de votre choix.',
  },
  'service-builder': {
    label: 'Service Builder',
    title: 'Créez un service que vos agents peuvent tester.',
    lead: 'Avec l’IA, préparez les formulaires, les contrôles et les étapes d’instruction dans Registry Stack. Testez les cas difficiles avec vos agents. Vous gardez la configuration et les tests.',
    description: 'Configurez et testez votre service avec Service Builder et le logiciel open source Registry Stack. Exploitez-le sur site ou dans votre propre cloud.',
  },
  solutions: {
    label: 'Exemples',
    title: 'Que doit permettre votre service ?',
    lead: 'Cinq exemples fictifs pour voir qui prend la décision, qui peut modifier un registre et ce qu’un autre service peut vérifier.',
    action: 'Parcourir les exemples',
  },
  sectors: {
    label: 'Services par secteur',
    title: 'Quels services tiennent des registres comme le vôtre ?',
    lead: 'Découvrez comment créer un registre ou adapter un service existant. Chaque exemple distingue les décisions des agents du travail à prévoir pour votre équipe technique.',
    action: 'Parcourir les secteurs',
  },
  customization: {
    label: 'Mise en œuvre avec l’IA',
    title: 'Comment Aubex adapte-t-il un service à vos règles ?',
    lead: 'Dans le cadre d’une mission payante de mise en œuvre de votre registre pilote, nous préparons la configuration et les tests avec l’IA. Vous choisissez les outils et les données autorisés. Vous examinez les résultats et approuvez chaque mise en service.',
    description: 'Découvrez comment Aubex s’aide de l’IA pour adapter et tester une règle d’inscription scolaire. Vous approuvez la mise en service.',
    action: 'Suivre un changement de règle',
  },
  demo: {
    label: 'Démo interactive avec l’IA',
    title: 'Simplifiez les démarches pour ouvrir une pharmacie.',
    lead: 'Comparez un formulaire fictif au texte qui régit l’ouverture d’une pharmacie. Suivez un échange simulé avec l’IA et décidez si la lettre de nomination est nécessaire.',
  },
  'how-it-works': {
    label: 'Fonctionnement',
    title: 'Comment appliquer une règle dans un service en ligne ?',
    lead: 'Partez d’une demande concrète. Décidez avec les agents de la marche à suivre, puis testez les règles avec les développeurs avant la mise en service.',
    action: 'Suivre une modification',
  },
  'registry-studio': {
    label: 'L’étal 12 | Service Builder',
    title: 'Qui doit transmettre le rapport d’inspection ?',
    description: 'Regardez « L’étal 12 », un film sur une demande fictive de permis de vente au marché. Découvrez Service Builder et demandez un accès.',
    lead: 'Dans le film « L’étal 12 », une commerçante propose que l’inspecteur transmette lui-même son rapport à la mairie. Découvrez comment la commune et son prestataire adaptent la démarche.',
  },
  security: {
    label: 'Sécurité et souveraineté',
    title: 'Qui garde la maîtrise du service et des données ?',
    lead: 'Décidez qui peut consulter un dossier et qui peut autoriser une modification. Vérifiez ce que vous conservez si vous changez de prestataire.',
    action: 'Répartir les responsabilités',
  },
  pricing: {
    label: 'Tarifs',
    title: 'Un tarif pour toute l’équipe.',
    lead: 'Un abonnement annuel couvre une démarche à la fois. Associez autant de collègues et de partenaires que vous le souhaitez, sans supplément.',
    description: 'Comparez les tarifs annuels Starter et Pro de Service Designer et de Service Builder selon votre pays. Découvrez l’atelier de cinq jours ou demandez un devis pour un programme.',
  },
  evaluation: {
    label: 'Accès sur invitation',
    title: 'Essayez GovTech Studio en équipe.',
    lead: 'Nous invitons les organisations et partenaires sélectionnés à essayer Service Designer et Service Builder. Présentez-nous une démarche que vous aimeriez créer ou simplifier.',
  },
  services: {
    label: 'Mise en œuvre et assistance',
    title: 'Quel budget prévoir pour la mise en œuvre ?',
    lead: 'Comparez les tarifs d’Aubex pour la conception, la réalisation et l’assistance. Vous pouvez exploiter le service vous-même ou choisir un prestataire. Aubex propose aussi l’hébergement et l’exploitation sur devis.',
    action: 'Comparer les tarifs',
  },
  partners: {
    label: 'Partenaires',
    title: 'Accompagnez les administrations dans leurs projets.',
    lead: 'De la conception à l’exploitation, aidez les équipes locales à créer leurs services publics. Utilisez le cahier des charges sur la plateforme de votre choix ou réalisez le service sur Registry Stack avec Service Builder.',
    action: 'Découvrir les partenariats',
  },
  about: {
    label: 'À propos',
    title: 'Qui développe GovTech Studio ?',
    lead: 'Aubex héberge Service Designer et Service Builder pour les administrations et leurs partenaires. Nous développons aussi le cœur open source de Registry Stack et en assurons la maintenance.',
    action: 'Découvrir le parcours de Jeremi Joslin',
  },
  contact: {
    label: 'Contact',
    title: 'Comment vous aider ?',
    lead: 'Demandez un accès aux outils ou un devis. Vous pouvez aussi nous proposer un partenariat.',
    description: `Écrivez à Aubex Consulting LLC à l’adresse ${contactEmail} pour demander un accès à GovTech Studio ou parler d’un projet ou d’un partenariat.`,
  },
};

export const studioPages: StudioPage[] = original.studioPages.map(({key, href, jump, print}) => {
  const page = solutionPages.find(example => example.key === key) ?? sectorPages.find(sector => sector.key === key);
  if (page) return page;
  if (!wording[key]) throw new Error('Missing French GovTech page ' + key);
  return {key, href, jump, print, ...wording[key]};
});
export const productPages = studioPages.filter(page => original.productPages.some(item => item.key === page.key));

const tasks = [
  ['Créer un service', 'Partez d’une règle ou de quelques lignes sur le besoin. Testez des cas courants avec les agents et les usagers avant de choisir une solution.', 'Voir le contenu du cahier des charges'],
  ['Simplifier une démarche sur papier', 'Suivez le parcours d’un dossier d’un agent à l’autre et repérez les étapes qui nécessitent une décision.', 'Suivre une demande'],
  ['Relier les systèmes existants', 'Gardez votre portail ou votre système de connexion. Déterminez ce qu’il faut pour y raccorder le nouveau service.', 'Voir ce que vous pouvez conserver'],
  ['Exploiter le service avec une petite équipe', 'Identifiez les tâches que vos agents peuvent assurer et celles qui nécessitent un appui technique.', 'Comparer les modes d’exploitation'],
  ['Garder la maîtrise des données et des outils', 'Décidez qui peut consulter un dossier ou modifier le logiciel. Prévoyez la possibilité de changer de prestataire.', 'Répartir les responsabilités'],
];
export const challenges = original.challenges.map(({href}, i) => ({
  href, label: tasks[i][0], description: tasks[i][1], action: tasks[i][2],
}));
