// Snapshot of the free pack cards on https://marketplace.registrystack.org/.
// Each slug is the path segment in the card’s /packs/<slug>/ link.
import packs from '../data/govtech-packs.json' with { type: 'json' };
import frenchPacks from '../data/fr/govtech-packs.json' with { type: 'json' };

export const packCount = packs.length;

const categories = {
  starter: 'registry starters register',
  integration: 'data integrations',
  evidence: 'evidence fact check checks',
};
const frenchCategories = {
  starter: 'registre modèle configuration de départ',
  integration: 'intégration de données',
  evidence: 'vérification information preuve',
};

function words(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

function catalogue(fr) {
  const index = packs.map(pack => {
    const { slug, type } = pack;
    const { title, keywords } = fr ? frenchPacks[slug] : pack;
    const category = fr ? frenchCategories[type] : categories[type];
    const terms = words(`${title} ${slug} ${category} ${keywords}`);
    // Index both regular French forms so a singular on another card cannot hide a plural.
    if (fr) {
      for (const word of words(`${title} ${keywords}`)) {
        if (word.length >= 4) terms.push(word.endsWith('s') ? word.slice(0, -1) : word + 's');
      }
    }
    return { title, slug, name: words(title).join(' '), terms };
  });
  return { index, vocabulary: new Set(index.flatMap(pack => pack.terms)) };
}
const english = catalogue(false);
const french = catalogue(true);
const englishArticles = new Set(['a', 'an', 'the']);
const articles = new Set(['a', 'au', 'aux', 'd', 'de', 'des', 'du', 'l', 'la', 'le', 'les', 'un', 'une']);
const stallTerms = new Set(['etal', 'etals', 'etalage', 'stand', 'stands', 'marche', 'marches']);
const permitTerms = new Set(['permis', 'autorisation', 'autorisations', 'vente', '12']);

// A market permit is a fictional example. Only offer the related register for
// the example or the ambiguous word “marché”, never for “marchés publics”.
export function isStallExample(query, locale = 'en') {
  if (locale === 'en') {
    const phrase = words(query).filter(term => !englishArticles.has(term)).join(' ');
    return /^(market|(?:market )?stalls?(?: 12)?|food vendors?)(?: permits?)?$/.test(phrase);
  }
  const terms = words(query).filter(term => !articles.has(term));
  return terms.some(term => stallTerms.has(term))
    && terms.every(term => stallTerms.has(term) || permitTerms.has(term));
}

export function searchPacks(query, locale = 'en') {
  const { index, vocabulary } = locale === 'fr' ? french : english;
  const tokens = words(query);
  const ignore = locale === 'fr' ? articles : englishArticles;
  const terms = tokens.filter(term => !ignore.has(term));
  if (!terms.length) return [];

  // Complete words take precedence so "tax" does not also find taxis.
  const phrase = tokens.join(' ');
  const key = tokens.join('-');
  const example = isStallExample(query, locale);
  // A search for the English example “market” should not match “marketing”.
  const matches = example && locale === 'en' ? [] : index.filter(pack => terms.every(term => vocabulary.has(term)
    ? pack.terms.includes(term)
    : pack.terms.some(word => word.startsWith(term))));
  if (example) {
    const related = index.find(pack => pack.slug === 'premises-licences');
    if (related && !matches.includes(related)) matches.push(related);
  }
  const rank = ({ name, slug }) => {
    if (name === phrase || slug === key) return 4;
    if (slug.startsWith(key + '-')) return 3;
    if (name.startsWith(phrase)) return 2;
    if (name.includes(phrase)) return 1;
    if (locale === 'fr' && name.startsWith(terms[0] + ' ')) return 0.5;
    return 0;
  };
  return matches
    .sort((a, b) => rank(b) - rank(a) || a.title.localeCompare(b.title, locale))
    .map(({ title, slug }) => ({ title, slug }));
}
