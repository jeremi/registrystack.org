import { access as grants, stages as steps } from '../documents-guide.ts';

const states = {
  before: {
    label: 'Avant',
    note: 'Les deux fichiers sont prêts. L’agent peut utiliser le service, mais il n’a accès à aucun des deux fichiers.',
  },
  active: {
    label: 'Accès actif',
    note: 'L’agent désigné peut ouvrir le PDF validé pendant 24 heures. La première version reste confidentielle.',
  },
  revoked: {
    label: 'Accès retiré',
    note: 'L’agent ne peut plus lancer de téléchargement. Le service conserve le PDF validé.',
  },
};

const instructions = [
  {
    title: 'Préparer et vérifier les deux PDF',
    detail: 'Réservez un emplacement par fichier en précisant sa taille, son type de contenu et son empreinte SHA-256. Chacun reçoit ses propres identifiants documentId et versionId. Déposez les deux fichiers et attendez que le vérificateur attribue à chacun le statut ready.',
  },
  {
    title: 'Donner accès à un agent',
    detail: 'Le service qui conserve le document désigne l’agent et indique le versionId de la copie validée. L’agent doit aussi se connecter avec un profil qui autorise le téléchargement.',
  },
  {
    title: 'Retirer l’accès',
    detail: 'À la fin de la mission, votre application doit retirer l’accès. Un téléchargement en cours peut se terminer. Vous ne pouvez pas récupérer une copie déjà enregistrée par l’agent.',
  },
];

export const access = grants.map(grant => ({ ...grant, ...states[grant.id] }));
export const stages = steps.map((step, index) => ({ ...step, ...instructions[index] }));
