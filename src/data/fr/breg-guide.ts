import { permissions as profiles, policyRuns as runs, rules as topics } from '../breg-guide.ts';

// Keep the captured excerpts and outcomes with their original identifiers.
const descriptions: Record<string, { label: string; title: string; body: string }> = {
  records: {
    label: 'Fiches', title: 'Définissez une route par type de fiche.',
    body: 'Pour consulter la fiche d’Amina, utilisez la route licences. La réponse contient les champs de son autorisation d’exercer dans l’objet domainData.',
  },
  permissions: {
    label: 'Droits d’accès', title: 'Qui peut modifier une fiche ?',
    body: 'L’agent a le droit de modifier la fiche, mais il doit d’abord soumettre une proposition. Comparez ses droits à ceux du profil en lecture seule créé dans l’exercice avec l’IA.',
  },
  validation: {
    label: 'Validation', title: 'Précisez les valeurs autorisées.',
    body: 'Le champ status accepte uniquement les valeurs prévues dans la liste. Essayez plusieurs statuts. Ce test vérifie la valeur sans modifier la fiche.',
  },
  actions: {
    label: 'Actions', title: 'Donnez un nom à la modification.',
    body: 'Quand la modification exige un accord, l’agent indique l’autorisation concernée et le motif de sa demande. L’action reinstate-licence définit le nouveau statut.',
  },
  proposals: {
    label: 'Propositions', title: 'Soumettez la proposition à une collègue.',
    body: 'La requête crée un brouillon. Quand l’agent le soumet, Registry Casework demande à une collègue de se prononcer. Même après son accord, l’autorisation reste suspendue.',
  },
  history: {
    label: 'Historique', title: 'Vérifiez la version avant la mise à jour.',
    body: 'Le registre vérifie l’accord et s’assure que la fiche n’a pas changé depuis la proposition. Une fois la modification appliquée, les personnes habilitées peuvent consulter les deux versions.',
  },
};

const access: Record<string, { name: string; reason: string }> = {
  officer: { name: 'Agent', reason: 'L’agent doit proposer la modification.' },
  clerk: { name: 'Lecture seule', reason: 'Ce profil ne permet pas de modifier une fiche.' },
};

const outcomes: Record<string, { label: string; result: string; note: string }> = {
  required: {
    label: 'Avec la règle', result: 'Modification refusée',
    note: 'L’autorisation reste suspendue. Le registre a refusé la modification comme le prévoyait le test.',
  },
  removed: {
    label: 'Sans la règle', result: 'Modification acceptée',
    note: 'L’agent peut désormais lever la suspension directement. Le test échoue et révèle que la règle manque.',
  },
};

export const rules = topics.map(topic => ({ ...topic, ...descriptions[topic.id] }));
export const permissions = profiles.map(profile => ({ ...profile, ...access[profile.id] }));
export const policyRuns = runs.map(run => ({ ...run, ...outcomes[run.id] }));
