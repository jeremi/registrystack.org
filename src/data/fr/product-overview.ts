import type { platformGroups, platformParts } from '../platform.ts';
import type { tasks } from '../product-overview.ts';
import type { stages } from '../licence-trace.ts';

export const groups: Record<typeof platformGroups[number]['key'], string> = {
  records: 'Registres et documents',
  services: 'Traitement des demandes',
  connect: 'Intégration',
  publish: 'Publication et recherche',
};

// Keep the reader’s task and the limits of each component together.
export const cards: Record<typeof platformParts[number]['key'], string> = {
  'base-registry': 'Tenez un registre et conservez l’historique de chaque fiche. Définissez les champs et les droits d’accès. Choisissez les modifications à soumettre pour approbation.',
  documents: 'Conservez les pièces justificatives. Votre service désigne le destinataire et précise quelle version il peut consulter et jusqu’à quelle date.',
  flow: 'Décrivez la procédure d’un service et simulez un accord ou un refus. Flow est disponible en préversion. Chaque système applique ses propres règles d’accès.',
  casework: 'Confiez l’examen des demandes à des agents et fixez des délais. Empêchez un agent d’approuver sa propre demande. Le registre vérifie la décision avant de modifier la fiche.',
  booking: 'Affichez les créneaux libres et bloquez une place le temps que l’usager confirme son rendez-vous. Votre service vérifie qui peut réserver et délivre l’autorisation nécessaire.',
  render: 'Créez un PDF à partir d’un modèle. Vous pouvez y apposer le cachet électronique de votre organisme. Votre application décide quand émettre le document et où le conserver.',
  messaging: 'Suivez l’envoi d’un courriel ou d’un SMS créé à partir d’un modèle approuvé. Votre application vérifie le consentement avant la mise en file d’attente. Seul le prestataire peut confirmer la remise.',
  'evidence-gateway': 'Donnez une réponse signée à une question précise sans communiquer le reste de la fiche. Le service qui reçoit la réponse décide de la suite à donner.',
  adapter: 'Donnez accès à certaines opérations d’un système existant via une API de registre standard. Vous définissez les routes, les correspondances entre champs et les droits d’accès.',
  manifest: 'Validez la description d’un service et générez un catalogue. Le responsable du service vérifie quelles informations rendre publiques.',
  discovery: 'Indexez les descriptions publiques des services pour que vos applications trouvent les organismes qui les proposent. Chaque organisme décide qui peut appeler son API.',
};

export const choices: Record<typeof tasks[number]['id'], [string, string]> = {
  register: ['Créer un registre', 'Créez une fiche. Comparez les résultats d’une même recherche pour deux agents de districts différents.'],
  approval: ['Faire examiner une demande par un agent', 'Transmettez la demande à un agent, puis récupérez sa décision dans votre application.'],
  verify: ['Vérifier une information dans un registre', 'La personne a-t-elle au moins 18 ans ? Obtenez une réponse signée sans connaître sa date de naissance.'],
  connect: ['Relier un système existant à une API standard', 'Rejouez une opération d’écriture hors ligne et examinez les requêtes que recevrait le système source.'],
  appointments: ['Gérer les rendez-vous', 'Observez ce qui se passe quand deux personnes tentent de réserver la dernière place.'],
  procedure: ['Automatiser une procédure dans un service', 'Simulez l’acceptation d’une demande de permis, puis son refus avec la préversion de Flow.'],
  issue: ['Produire un document et prévenir l’usager', 'Générez un PDF. Demandez ensuite l’envoi d’un courriel ou d’un SMS dans une requête distincte.'],
  publish: ['Publier et rechercher des services', 'Publiez la description d’un service, puis indexez le catalogue pour retrouver l’organisme qui le propose.'],
};

export const steps: Record<typeof stages[number]['label'], { label: string; title: string; body: string }> = {
  Request: {
    label: 'Demande', title: 'Un agent propose de lever la suspension',
    body: 'Le registre exige une proposition pour modifier la fiche. L’agent en prépare un brouillon, puis le soumet à sa collègue. L’autorisation d’Amina reste suspendue.',
  },
  Review: {
    label: 'Examen', title: 'Une collègue donne son accord',
    body: 'L’agent qui a soumis la proposition ne peut pas l’approuver. Sa collègue consigne sa décision dans Casework. À ce stade, la fiche reste inchangée.',
  },
  Register: {
    label: 'Registre', title: 'Le registre lève la suspension',
    body: 'Le registre vérifie l’accord et s’assure que la fiche n’a pas changé depuis la proposition. Il lève alors la suspension. L’historique affiche les deux versions de la fiche, la plus récente en premier.',
  },
  Verify: {
    label: 'Vérification', title: 'L’autorisation SUR-0042 est-elle en vigueur ?',
    body: 'Le service de l’urbanisme pose la question avant la décision, puis après la mise à jour du registre. À chaque fois, il reçoit une réponse signée sans avoir accès au reste de la fiche.',
  },
  Notify: {
    label: 'Notification', title: 'L’application demande un PDF, puis l’envoi d’un courriel',
    body: 'La première requête renvoie le courrier au format PDF, sans cachet électronique. La seconde met un courriel en file d’attente pour envoi à une passerelle de test locale. Le code HTTP 202 confirme que le service a accepté la demande. La remise du courriel reste à confirmer.',
  },
};

export const references: Record<string, string> = { flow: 'Configuration', adapter: 'Contrat des opérations', manifest: 'Format du fichier' };
