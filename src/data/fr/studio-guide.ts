import { identifiers as originals, reviewDesigns as designs } from '../studio-guide.ts';
import { displayValue } from './licence.ts';

const labels: Record<string, string> = {
  holder: 'Titulaire',
  reference: 'Nº d’autorisation',
  currentStatus: 'Statut',
  reason: 'Motif',
};

function localizeField(field: typeof originals[number]) {
  const value = field.key === 'currentStatus' || field.key === 'reason'
    ? displayValue(field.value) : field.value;
  return { ...field, label: labels[field.key], value };
}

const summaries: Record<string, { label: string; note: string }> = {
  current: {
    label: 'Version actuelle',
    note: 'La collègue voit le nom de la titulaire. Le numéro d’autorisation reste dans le registre.',
  },
  proposed: {
    label: 'Version proposée',
    note: 'La collègue verrait le numéro d’autorisation à la place du nom. La fiche du registre resterait inchangée.',
  },
};

export const identifiers = originals.map(localizeField);
export const reviewDesigns = designs.map(design => ({
  ...design, ...summaries[design.id], fields: design.fields.map(localizeField),
}));

export const designBrief = `Pour l’action reinstate-licence, affichez le numéro d’autorisation à la place du nom de la titulaire lors de l’examen de la demande. Gardez le statut et le motif. Ne modifiez ni la fiche du registre ni la règle d’approbation.

Proposez un diff pour reviewContext et readableContextFields dans registry/registry.yaml. Expliquez comment mettre à jour le schéma de Casework et son contrat. Proposez un test qui vérifie que les données transmises pour examen incluent reference et excluent holder. Présentez votre plan avant de modifier les fichiers.`;
