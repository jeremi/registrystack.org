import type { expectedResults, ruleTabs } from '../home-rules.ts';
import type { tour } from '../licence-tour.ts';
import type { platformGroups } from '../platform.ts';
import { groups } from './product-overview.ts';

export const tourFr = {
  request: {
    label: 'Demande',
    title: 'Amina demande la levée de la suspension',
    body: 'Un agent propose la modification en son nom. Amina peut suivre sa demande. En attendant, son autorisation reste suspendue.',
  },
  review: {
    label: 'Examen',
    title: 'Une collègue prend la décision',
    body: 'L’agent ne peut pas approuver sa propre demande. Sa collègue l’examine et donne son accord. À ce stade, la fiche du registre reste inchangée.',
  },
  record: {
    label: 'Registre',
    title: 'Le registre vérifie l’accord reçu',
    body: 'Le registre vérifie que personne n’a modifié la fiche depuis la proposition. Il lève la suspension et conserve la version précédente de la fiche.',
  },
  answer: {
    label: 'Contrôle',
    title: 'Le service de l’urbanisme vérifie un seul point',
    body: 'Avant d’accepter un plan, le service demande si Amina est autorisée à exercer. Il reçoit une réponse signée sans avoir accès au reste de la fiche.',
  },
  letter: {
    label: 'Courrier',
    title: 'Le service des autorisations prépare un courrier',
    body: 'L’application demande un PDF pour Amina. Elle peut aussi demander à un prestataire de lui envoyer une notification distincte. L’exercice utilise une passerelle de test locale.',
  },
} satisfies Record<keyof typeof tour, { label: string; title: string; body: string }>;

export const platformGroupsFr = {
  records: { name: groups.records, job: 'Tenez les fiches à jour et conservez leur historique et les pièces justificatives.' },
  services: { name: groups.services, job: 'Exécutez une procédure, examinez une demande ou fixez un rendez-vous.' },
  connect: { name: groups.connect, job: 'Reliez vos systèmes et échangez des réponses signées.' },
  publish: { name: groups.publish, job: 'Décrivez un service dans un catalogue ou cherchez un organisme qui le propose.' },
} satisfies Record<typeof platformGroups[number]['key'], { name: string; job: string }>;

export const rulesFr = {
  records: {
    label: 'Fiches',
    description: 'Un agent peut inscrire une nouvelle autorisation au registre. Pour modifier une fiche existante, il doit soumettre une proposition.',
  },
  permissions: {
    label: 'Accès',
    description: 'L’agent peut consulter la fiche et son historique. Même s’il a le droit de modifier la fiche, il doit passer par une proposition.',
  },
  reviews: {
    label: 'Examen',
    description: 'Une seule approbation suffit. L’agent qui propose la modification ne peut pas approuver sa propre demande.',
  },
  workflows: {
    label: 'Procédures',
    description: 'Registry Flow est disponible en préversion. Cet exemple distinct simule un renouvellement au sein d’un seul service. Installez Flow avec rstack install flow, puis lancez le test à la racine du dépôt de la même version de Registry Stack. Il ne fait pas partie de l’archive à télécharger.',
  },
  tests: {
    label: 'Tests',
    description: 'Le test consulte l’historique de la fiche. Il vérifie que l’autorisation était suspendue et qu’elle est de nouveau en vigueur.',
  },
} satisfies Record<typeof ruleTabs[number]['id'], { label: string; description: string }>;

export const resultsFr = {
  'edit-the-record-directly': 'Modification directe refusée',
  'approve-own-proposal': 'L’agent ne peut pas approuver sa demande',
  'colleague-approves': 'Une collègue approuve la demande',
  'read-history': 'Le registre conserve la trace du changement',
} satisfies Record<typeof expectedResults[number]['id'], string>;

export const filmTranscriptFr = [
  'Registry Stack vous propose des composants open source pour créer des services publics et les registres qui les alimentent.',
  'Imaginez que vous deviez créer un service d’enregistrement des exploitations agricoles à Solmara, notre pays fictif. Une entreprise semencière doit prouver à un acheteur que son exploitation est enregistrée. Comment concevriez-vous ce service ?',
  'Solmara tient déjà un registre des entreprises. Vous pouvez donc y vérifier l’inscription de l’entreprise. Pour l’exploitation elle-même, vous pouvez créer votre propre modèle ou en adapter un du catalogue.',
  'Supposons que l’entreprise doive indiquer les limites de son exploitation et qu’un agent indépendant doive examiner sa demande. Vous pouvez tout définir en YAML. Si vous travaillez avec un assistant d’IA, il peut vous proposer une configuration que vous vérifierez et testerez sur votre ordinateur.',
  'Quand l’entreprise dépose sa demande, votre service peut poser une question simple au registre des entreprises. Cette entreprise est-elle immatriculée ? La réponse signée suffit à votre service. La fiche complète reste dans le registre des entreprises.',
  'L’agent doit aussi savoir exactement quelles terres sont concernées. Vous vous souvenez des limites prévues dans notre modèle ? Votre application peut s’en servir pour tracer le contour de l’exploitation sur la carte de l’agent.',
  'Une fois la demande approuvée par l’agent, Casework enregistre la décision et votre service inscrit l’exploitation au registre.',
  'L’entreprise semencière peut alors fournir à l’acheteur la preuve qu’il demande. Il peut s’agir d’une attestation vérifiable envoyée dans un portefeuille numérique ou d’un PDF signé électroniquement.',
  'Quel service public aimeriez-vous créer ? Partez de votre propre modèle ou adaptez-en un du catalogue.',
];
