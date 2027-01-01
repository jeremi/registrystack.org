import { reviewSteps as steps } from '../casework-guide.ts';

const requests: Record<string, { label: string; title: string; body: string }> = {
  claim: {
    label: 'Prendre en charge', title: 'L’agent ne peut pas traiter sa propre demande',
    body: 'Les deux agents font partie du même service. Un seul accord suffit, mais la règle exclut l’agent qui a soumis la proposition. Sa collègue peut encore prendre en charge la demande.',
  },
  decision: {
    label: 'Décider', title: 'Sa collègue approuve la proposition',
    body: 'Une collègue habilitée prend en charge la demande et approuve la levée de la suspension. La réponse HTTP 204 confirme que Casework a enregistré sa décision. Consultez le registre pour savoir si la fiche a changé.',
  },
  history: {
    label: 'Vérifier le registre', title: 'Base Registry Engine applique la modification',
    body: 'Le registre vérifie l’accord et compare la version actuelle de la fiche à celle de la proposition. Si elles correspondent, il lève la suspension. L’historique présente la version la plus récente en premier.',
  },
};

export const reviewSteps = steps.map(step => ({ ...step, ...requests[step.id] }));
