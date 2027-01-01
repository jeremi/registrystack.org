import { answers as checks, timeout as failure } from '../evidence-gateway-guide.ts';

const labels = { before: 'Avant examen', after: 'Après mise à jour' };

export const answers = checks.map(answer => ({ ...answer, label: labels[answer.id] }));
export const timeout = { ...failure, label: 'Délai dépassé' };
