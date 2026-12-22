// French wording of src/data/products.ts, for the pages under src/pages/fr/.
// Keys, product names, links and flags are the English values, so the two
// files must list the same products in the same order; tests/french-data
// checks that. Links stay English here: components pass them through
// `localizedPath` from src/i18n.ts. `description` stays under 155 characters.
import { companionServices as englishCompanionServices, products as englishProducts } from '../products.ts';

type Product = (typeof englishProducts)[number];
type ProductText = Pick<Product, 'key'> & {
  solution: string;
  intent: string;
  description: string;
  tutorialLabel: string;
  firstResult: string;
};

const productText: readonly ProductText[] = [
  {
    key: 'base-registry',
    solution: 'Tenue du registre',
    intent: 'Définir les fiches et contrôler les accès',
    description: 'Tenue du registre, contrôle des accès et historique des modifications : un logiciel open source relié à vos services publics.',
    tutorialLabel: 'Tester l’annuaire (en anglais)',
    firstResult: 'Ouvrez un annuaire qui contient une fiche. Faites la même recherche avec les comptes de deux agents de districts différents.',
  },
  {
    key: 'evidence-gateway',
    solution: 'Vérification d’informations',
    intent: 'Répondre à une question à partir d’un registre',
    description: 'Permettez à des services autorisés de vérifier une information de votre registre. Seule la réponse convenue est renvoyée, signée par l’émetteur.',
    tutorialLabel: 'Vérifier l’âge (en anglais)',
    firstResult: 'Demandez si une personne fictive a au moins 18 ans. Vérifiez la réponse signée, puis faites un essai avec une personne absente du registre.',
  },
  {
    key: 'casework',
    solution: 'Instruction des demandes',
    intent: 'Confier l’examen d’une demande à un agent',
    description: 'Attribution des demandes aux agents, suivi des échéances, consignation de leurs décisions : un logiciel d’examen open source relié à vos services publics.',
    tutorialLabel: 'Tester l’examen (en anglais)',
    firstResult: 'Soumettez un lot d’autorisations à un agent. Confirmez le lot avec son compte, puis consultez sa décision depuis l’application d’origine.',
  },
  {
    key: 'render',
    solution: 'Documents d’autorisation',
    intent: 'Créer un PDF et y apposer un cachet électronique',
    description: 'Autorisations et certificats PDF issus des données fournies et de modèles approuvés. Cachet électronique de l’institution, horodatage en option.',
    tutorialLabel: 'Comparer les PDF (en anglais)',
    firstResult: 'Créez une lettre hors ligne et par HTTP. Comparez les deux fichiers sans cachet, octet par octet.',
  },
  {
    key: 'messaging',
    solution: 'Notifications du service',
    intent: 'Envoyer un courriel ou un SMS à partir d’un modèle',
    description: 'Envoyez des notifications approuvées par courriel ou SMS via votre fournisseur. Chaque demande est enregistrée et son statut d’envoi suivi.',
    tutorialLabel: 'Tester les envois (en anglais)',
    firstResult: 'Envoyez un rappel par SMS avec une passerelle simulée et un courriel vers une boîte locale. Comparez les statuts.',
  },
];

const textFor = <T extends { key: string }>(entries: readonly T[], key: string, file: string): T => {
  const entry = entries.find((candidate) => candidate.key === key);
  if (!entry) throw new Error(`${file} has no French wording for ${key}`);
  return entry;
};

export const products = englishProducts.map((product) => ({
  ...product,
  ...textFor(productText, product.key, 'src/data/fr/products.ts'),
}));

const companionText: readonly { key: string; job: string }[] = [
  { key: 'scheduling', job: 'Proposer des créneaux, poser une option et prendre rendez-vous.' },
  { key: 'manifest', job: 'Publier une description du registre que d’autres logiciels peuvent lire.' },
  { key: 'documents', job: 'Donner à un destinataire précis accès à une version vérifiée d’un fichier.' },
  { key: 'coordinator', job: 'Reprendre une série d’appels API dès que l’agent a rendu sa décision.' },
  { key: 'adapter', job: 'Rendre certaines opérations d’un système existant accessibles par une API HTTP.' },
  { key: 'discovery', job: 'Trouver un fournisseur dans un index de descriptions publiques de services.' },
];

export const companionServices = englishCompanionServices.map((service) => ({
  ...service,
  ...textFor(companionText, service.key, 'src/data/fr/products.ts'),
}));
