import { capabilityRows } from './developer.ts';
import { products } from './products.ts';

type Key = typeof capabilityRows[number]['key'];
export const platformGroups = [
  { key: 'records', name: 'Records', job: 'Keep official records, their history and supporting files.' },
  { key: 'services', name: 'Service delivery', job: 'Run a procedure, review a request or arrange an appointment.' },
  { key: 'connect', name: 'Integration', job: 'Connect existing systems and share signed answers.' },
  { key: 'publish', name: 'Publication and Discovery', job: 'Publish a service description or find a provider.' },
] as const;
type Group = typeof platformGroups[number]['key'];

function guide(key: Key, group: Group, frenchLabel?: string) {
  const part = capabilityRows.find(entry => entry.key === key);
  if (!part) throw new Error('Missing product guide for ' + key);
  const example = products.some(product => product.key === key);
  const href = example ? part.href : '/products/' + key + '/';
  return { ...part, key, group, href, fr: frenchLabel ?? part.fr, example };
}

export const platformParts = [
  guide('base-registry', 'records', 'Tenir un registre et suivre les modifications'),
  guide('documents', 'records'),
  guide('flow', 'services'),
  guide('casework', 'services', 'Attribuer les dossiers à examiner'),
  guide('booking', 'services', 'Réserver un créneau'),
  guide('render', 'services'),
  guide('messaging', 'services', 'Envoyer un courriel ou un SMS'),
  guide('evidence-gateway', 'connect'),
  guide('adapter', 'connect'),
  guide('manifest', 'publish', 'Décrire un service et son API'),
  guide('discovery', 'publish', 'Trouver un organisme compétent'),
] as const;
