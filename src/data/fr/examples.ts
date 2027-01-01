import type { exampleFolders } from '../licence-example.ts';

// Use the same people, sequence and outcomes as the French homepage.
export { tourFr as stories } from './home.ts';

export const projects = {
  'first-step': {
    title: 'Tenir le registre',
    body: 'Un agent enregistre l’autorisation puis tente de modifier son statut. Le registre exige une proposition de modification.',
  },
  'licence-register': {
    title: 'Faire examiner une demande',
    body: 'L’agent propose de lever la suspension. Une collègue donne son accord, puis le registre applique la modification.',
  },
  'licence-evidence': {
    title: 'Vérifier le droit d’exercer',
    body: 'Le service de l’urbanisme pose la même question avant et après la levée de la suspension. La réponse signée passe de « non » à « oui ».',
  },
  'licence-letter': {
    title: 'Préparer un courrier',
    body: 'Registry Document Generation remplit un modèle avec les données de l’autorisation et produit un PDF.',
  },
  'licence-notice': {
    title: 'Prévenir Amina',
    body: 'Une passerelle de test sur votre ordinateur reçoit la notification. Aucun message n’est envoyé à Amina.',
  },
  'licence-client': {
    title: 'Envoyer la demande depuis votre application',
    body: 'Proposez la levée de la suspension depuis un programme en Node.js ou en Python.',
  },
} satisfies Record<typeof exampleFolders[number], { title: string; body: string }>;
