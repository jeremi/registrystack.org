import type { ProductKey } from '../product-guides.ts';

// A full label keeps the article and preposition with the speaker.
const requests: Record<string, string> = {
  officer: 'Requête de l’agent',
  colleague: 'Requête de sa collègue',
  supervisor: 'Requête du responsable',
  application: 'Requête de votre application',
  'planning-office': 'Requête du service de l’urbanisme',
};

export function requestLabel(actor: string) {
  if (!Object.hasOwn(requests, actor)) throw new Error('Missing French request label for ' + actor);
  return requests[actor];
}

// Localize the human-readable summary. API samples keep their recorded values.
const values: Record<string, string> = {
  active: 'En vigueur',
  suspended: 'Suspendue',
  'Outstanding fees paid': 'Arriérés réglés',
  Surveyor: 'Géomètre',
};

export function displayValue(value: string) {
  return Object.hasOwn(values, value) ? values[value] : value;
}

export const exercises: Record<Exclude<ProductKey, 'base-registry'>, { title: string; body: string }> = {
  casework: {
    title: 'Suivez la demande jusqu’à la décision.',
    body: 'L’agent ne peut pas approuver sa propre demande. Une collègue donne son accord, puis le registre lève la suspension.',
  },
  'evidence-gateway': {
    title: 'Posez deux fois la même question.',
    body: 'La réponse vaut false tant que l’autorisation est suspendue. Une fois la levée de la suspension inscrite au registre, elle passe à true.',
  },
  render: {
    title: 'Générez le courrier.',
    body: 'Au démarrage, le test demande le PDF, puis vérifie que le service refuse une demande où le nom de la titulaire manque.',
  },
  messaging: {
    title: 'Testez l’envoi de la notification.',
    body: 'Une passerelle de test sur votre ordinateur simule la remise. Personne ne reçoit de courriel.',
  },
};
