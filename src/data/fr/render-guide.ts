import { letterCalls as calls, letterFields as fields, licence } from '../render-guide.ts';
import { displayValue } from './licence.ts';

const labels: Record<string, string> = {
  reference: 'Numéro', holder: 'Titulaire', status: 'Statut', date: 'Date',
  complete: 'Avec le nom', missing: 'Sans le nom',
};
export const letterDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(licence.date)).replace(/^1 /, '1er ');

// The PDF stays as captured. Only the annotations use French labels and values.
export const letterFields = fields.map(({ id, value }) => ({
  id, label: labels[id],
  value: id === 'date' ? letterDate : displayValue(value),
}));
export const letterCalls = calls.map(call => ({ ...call, label: labels[call.id] }));
