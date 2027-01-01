import { notices as previews, submissions as calls } from '../messaging-guide.ts';

// Show the French template first. The retry scenario uses the English request.
export const notices = [...previews].reverse();

const descriptions: Record<string, { label: string; outcome: string }> = {
  first: {
    label: 'Première requête',
    outcome: 'L’application reçoit un identifiant. Le courriel est en file d’attente. Le prestataire n’a pas encore confirmé sa remise.',
  },
  retry: {
    label: 'Même requête',
    outcome: 'L’application répète la requête avec la même clé. Elle reçoit le même identifiant. Aucun autre courriel ne s’ajoute à la file d’attente.',
  },
  changed: {
    label: 'Date modifiée',
    outcome: 'L’application change la date et réutilise la clé. Le service refuse la nouvelle requête. La notification initiale reste inchangée.',
  },
};

export const submissions = calls.map(call => ({ ...call, ...descriptions[call.id] }));
