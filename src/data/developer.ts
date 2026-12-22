import { localizedPath, translator, type Locale } from '../i18n.ts';
import { products, companionServices } from './products.ts';

export const repository = 'https://github.com/registrystack/registry-stack';
export const docs = 'https://docs.registrystack.org/';

export function buildNavigation(locale: Locale) {
  const t = translator(locale);
  const local = (href: string) => localizedPath(href, locale);
  return [
    { href: local('/products/'), label: t('Products', 'Produits') },
    { href: docs, label: t('Docs', 'Docs (en anglais)') },
    { href: local('/clients/'), label: t('APIs & SDKs', 'API et SDK') },
    { href: local('/ai/'), label: t('Build with AI', 'Créer avec l’IA') },
    { href: local('/examples/'), label: t('Examples', 'Exemples') },
    { href: local('/community/'), label: t('Community', 'Communauté') },
    { href: repository, label: t('GitHub', 'GitHub (en anglais)') },
  ];
}

// Responses from the synthetic contacts exercise, abbreviated for display.
// A read by ID and a list have different outcomes for an out-of-district caller.
export const districtResponses = [
  { id: 'a', caller: 'editor', status: '200 OK', body: 'extension: "042"' },
  { id: 'b', caller: 'foreign-editor', status: '404 Not Found', body: 'resource.not-found' },
] as const;

// Null means the source could not supply the record. There is no age verdict.
export const midnightCases = [
  { id: 'before', day: 13, time: '23:59:59', answer: false },
  { id: 'after', day: 14, time: '00:00:00', answer: true },
  { id: 'missing', day: 14, time: '00:00:00', answer: null },
] as const;

export const capabilityGroups = {
  all: ['All', 'Tout'],
  records: ['Records', 'Registres'],
  services: ['Service delivery', 'Services'],
  connect: ['Integration', 'Intégration'],
} as const;
type Group = Exclude<keyof typeof capabilityGroups, 'all'>;
type Row = {
  key: typeof catalogue[number]['key'];
  group: Group;
  name: string;
  href: string;
  en: string;
  fr: string;
};
const catalogue = [...products, ...companionServices];
const product = (key: typeof catalogue[number]['key'], group: Group, en: string, fr: string): Row => {
  const entry = catalogue.find(item => item.key === key);
  if (!entry) throw new Error('Unknown product ' + key);
  return { key, group, name: entry.name, href: entry.href, en, fr };
};

export const capabilityRows: Row[] = [
  product('base-registry', 'records', 'Keep records and their history', 'Tenir les fiches et leur historique'),
  product('evidence-gateway', 'connect', 'Answer a question with a signed result', 'Fournir une réponse signée'),
  product('casework', 'services', 'Route a request to a reviewer', 'Confier une demande à un agent'),
  product('render', 'services', 'Generate and seal a PDF', 'Produire un PDF et y apposer un cachet'),
  product('messaging', 'services', 'Send a notice through your provider', 'Envoyer un avis par votre prestataire'),
  product('scheduling', 'services', 'Book an available appointment', 'Réserver un créneau disponible'),
  product('documents', 'records', 'Store supporting documents', 'Conserver les pièces justificatives'),
  product('coordinator', 'connect', 'Run a sequence of service calls', 'Enchaîner les appels de services'),
  product('adapter', 'connect', 'Connect an existing system', 'Relier un système existant'),
  product('manifest', 'records', 'Publish a description of a register', 'Publier la description d’un registre'),
  product('discovery', 'connect', 'Find providers for a question', 'Trouver un fournisseur pour une question'),
];
