import { attempts as queries } from '../discovery-guide.ts';

const labels = { exact: 'Territoire précisé', missing: 'Sans territoire' };

export const attempts = queries.map(query => ({ ...query, label: labels[query.id] }));
