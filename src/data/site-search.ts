import { govTechLinks } from './govtech.ts';
import { englishHreflang, localizedPath, translator, type Locale } from '../i18n.ts';
import { integrations, standardsCatalogue } from './interoperability.ts';

type Link = { href: string; label: string };
type SearchSources = {
  navigation: Link[];
  capabilities: (Record<Locale, string> & { name: string; href: string })[];
  products: readonly { href: string; name: string; intent: string; tutorialHref: string; tutorialLabel: string }[];
  solutions: readonly { slug: string; name: string }[];
};
export type SearchEntry = Link & { keywords: string };

// Astro supplies the catalogues at build time. The browser only needs short
// labels, aliases and links for the current language.
export function buildSearchIndex(locale: Locale, sources: SearchSources, trials = false): SearchEntry[] {
  const t = translator(locale);
  const entries = new Map<string, SearchEntry>();
  const aliases: Record<string, string> = {
    '/ai/': 'coding assistant programmation patch champ field',
    '/community/': 'releases versions issues contribute contribuer contributions',
    '/get-started/': t('developer', ''),
    '/products/casework/': t('approval case management', ''),
    '/solutions/licensing/': t('licence', ''),
  };
  function add(path: string, label: string, keywords = '') {
    const href = localizedPath(path, locale);
    if (englishHreflang(href, locale) && !label.endsWith('(en anglais)')) label += ' (en anglais)';
    const slug = path.startsWith('/') ? localizedPath(path, 'en') : '';
    const terms = [keywords, aliases[slug]].filter(Boolean).join(' ');
    entries.set(href, { href, label, keywords: slug + ' ' + terms });
  }

  add('/get-started/', t('Get started', 'Démarrer'), t('quickstart rstack cli docker installation', 'quickstart rstack cli docker installation annuaire directory'));
  add('/get-started/#model', t('Get the example project', 'Concevoir un modèle de registre'), t('archive download', 'PublicSchema record types types de fiches registry.yaml'));
  add('/get-started/#customize', t('Customise a registry model', 'Adapter un modèle'), t('fields permissions registry.yaml', 'fields permissions champs droits'));
  add('/clients/', t('SDKs and APIs', 'SDK et API'), 'SDKs APIs Python Rust Node.js TypeScript OpenAPI HTTP');
  add('/examples/', t('Examples', 'Exemples'), t('demos samples age check', 'demos samples age check contacts'));
  add('/self-hosting/', t('Self-hosting', 'Auto-hébergement'), 'deployment PostgreSQL OIDC backups déploiement sauvegardes autohébergement');
  add('/products/', t('Products', 'Produits'), 'components composants');
  for (const { href, label } of sources.navigation) {
    if (!entries.has(href)) add(href, label, label.startsWith('Docs') ? 'documentation' : '');
  }

  for (const row of sources.capabilities) {
    const product = sources.products.find(entry => entry.href === row.href);
    const keywords = [row[locale], product?.intent, row.href === '/products/base-registry/' ? 'BReg' : ''].join(' ');
    add(row.href, row.name, keywords);
    if (product) {
      add(product.tutorialHref, t('Tutorial', 'Tutoriel') + ' · ' + product.name, product.tutorialLabel + ' tutorials tutoriels ' + keywords);
    }
  }
  add('/#standards', t('Open standards and profiles', 'Normes et profils ouverts'),
    standardsCatalogue.flatMap(group => group.items).filter(item => item[locale]).map(item => item.name).join(' ') +
      t(' standards Digital Registries Eclipse DSP 2025-1 data space', ' standards'));
  add('/#integrations', t('Integration examples', 'Exemples d’intégration'),
    integrations.filter(item => item[locale]).map(item => item.name).join(' ') +
      t(' interoperability PaymentHub PH-EE Lightning', ' interoperability GovStack interopérabilité'));
  add('/products/studio/', t('Registry Studio · Preview', 'Registry Studio · préversion'), 'editor éditeur');
  add('/architecture/headless/', t('Headless architecture', 'Architecture headless'), 'portal portail integration');
  add('/security/', t('Security', 'Sécurité'), 'audit permissions access accès');
  add('/', t('Registry Stack home', 'Accueil de Registry Stack'));
  add('/for-institutions/', t('For institutions', 'Pour les institutions'));
  add('/solutions/', t('All solutions', 'Toutes les solutions'), 'use cases usages');
  for (const area of sources.solutions) add(area.slug, area.name);
  add('/solutions/local-government/', t('Local government', 'Collectivités locales'));
  add('/ai/service-design/', t('Service design', 'Conception de services'));
  add('/ai/citizen-access/', t('Citizen access', 'Accès des citoyens'));
  add('/customization/', t('Customisation', 'Adaptation'));
  add('/digital-public-infrastructure/', t('Digital public infrastructure', 'Infrastructure publique numérique'), 'DPI');
  add('/data-spaces/', t('Data spaces', 'Espaces de données'));
  add('/pricing/', t('Implementation and pricing', 'Mise en œuvre et tarifs'), t('cost prix', 'support cost prix'));
  add('/faq/', t('Frequently asked questions', 'Questions fréquentes'));
  add('/about/', t('About Aubex', 'À propos d’Aubex'));
  add('/contact/', 'Contact');
  add('/blog/', t('Field notes', 'Notes de terrain'), 'articles');
  add('https://marketplace.registrystack.org/', t('Marketplace', 'Catalogue'), 'marketplace starters configurations');
  if (locale === 'en') {
    if (trials) {
      add('/get-started/#trials', 'Run a local trial', 'npx launcher requirements');
      add('/get-started/#try-breg', 'Try a writable register', 'breg trial contact docker');
      add('/get-started/#try-evidence', 'Try a signed age check', 'evidence trial');
      add('/ai/#skills', 'Install skills for Claude Code and Codex', 'plugin agent');
      add('/ai/#model', 'Design a register with the registry-model skill');
    } else {
      add('/ai/#model', 'Project skill for Claude Code and Codex', 'skills');
    }
    add('/ai/#brief', 'Add a clerk with AI and test it', 'permission exercise prompt');
    add('/#example', 'See who can review a change', 'self approval initiator licence');
    add('https://docs.registrystack.org/tutorials/derive-a-registry-from-publicschema/', 'Start from PublicSchema');
    const studio = govTechLinks(locale);
    add('/pricing/#support', 'Annual support', 'implementation cost');
    add(studio?.partners ?? '/for-institutions/#open-source', 'Delivery partners', 'implementation partner implementers');
    add(studio?.services ?? '/pricing/#scope', 'GovTech Studio services', 'Aubex');
    add(studio?.operations ?? '/pricing/#hosting', 'Production hosting and operations', 'managed hosting operator GovTech Studio');
  }
  return [...entries.values()];
}

function normalise(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('œ', 'oe')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function search(entries: SearchEntry[], query: string): SearchEntry[] {
  if (!query.trim()) return entries.slice(0, 5);
  const phrase = normalise(query);
  if (!phrase) return [];
  const terms = phrase.split(' ');
  // Prefixes match while typing. Prefer a page name over a mention in a tutorial.
  const matches = (text: string) => terms.every(term => (' ' + text).includes(' ' + term));
  return entries.flatMap(entry => {
    const title = normalise(entry.label);
    if (title === phrase) return [{ entry, score: 3 }];
    if (matches(title)) return [{ entry, score: 2 }];
    return matches(title + ' ' + normalise(entry.keywords)) ? [{ entry, score: 1 }] : [];
  }).sort((a, b) => b.score - a.score).map(match => match.entry);
}
