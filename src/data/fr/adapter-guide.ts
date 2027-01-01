import { exchanges as steps } from '../adapter-guide.ts';

const requests = {
  application: {
    label: 'Application',
    note: 'L’application envoie une seule requête avec une clé Idempotency-Key. Si les deux appels au système source réussissent, elle reçoit le code 201.',
  },
  draft: {
    label: 'Brouillon',
    note: 'Le système source reçoit uniquement le nom. Il attribue son propre identifiant au brouillon.',
  },
  finalise: {
    label: 'Validation',
    note: 'La route reprend l’identifiant du brouillon dans la réponse. Elle envoie une commande prédéfinie pour finaliser la fiche.',
  },
};

export const exchanges = steps.map(step => ({ ...step, ...requests[step.id] }));
