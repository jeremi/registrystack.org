// After the regular Astro build, export both GovTech editions into a fresh
// directory. Keep the /govtech/ preview intact and never copy the parent site's
// routes, redirects, tracking bridge, domain settings or unrelated media.
// Usage: node scripts/build-govtech-root.mjs [--production] ABSOLUTE_NEW_DIRECTORY [ABSOLUTE_ASTRO_DIST]
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { editions, studioAlternates } from '../src/lib/govtech-locale.ts';
import { serviceOptions as englishOptions } from '../src/data/govtech-commercial.ts';
import { serviceOptions as frenchOptions } from '../src/data/fr/govtech-commercial.ts';

const { values: { production }, positionals } = parseArgs({
  options: { production: { type: 'boolean', default: false } },
  allowPositionals: true,
});
const [destination, dist = fileURLToPath(new URL('../dist/', import.meta.url))] = positionals;
if (positionals.length > 2 || !destination || !isAbsolute(destination) || !isAbsolute(dist)) {
  throw new Error('Specify a new absolute output directory and optionally an absolute Astro build directory.');
}

const origin = 'https://govtech.studio';
const printDescriptions = {
  waterfront: 'A busy waterfront, with neighbourhoods linked by a bridge.',
  'service-designer': 'Two colleagues trace a procedure from a form to a diagram.',
  'service-builder': 'Two colleagues compare a mobile application with service tests on a laptop.',
  pharmacy: 'A neighbourhood pharmacy with a striped awning and an open door.',
  solutions: 'People cross a town square between shops and the town hall.',
  registration: 'A farmer and a field officer compare notes beside a field of beans.',
  licensing: 'A taxi operator hands a document to a licensing officer.',
  applications: 'A shopkeeper shows an officer the number 12 on her shopfront.',
  enrolment: 'A pupil collects a tray of food in the school dining hall.',
  verification: 'A nurse shows a colleague her credentials on a phone.',
  'how-it-works': 'Two people map the steps on a form in a notebook.',
  security: 'A staff member files a document beside a set of keys.',
  services: 'A laptop showing a form and workflow sits above a street map.',
  'service-review': 'Three colleagues review the steps in a service together.',
  pricing: 'Three colleagues discuss a project with a map and a notebook.',
  partners: 'Two partners trace a route on a map together.',
  about: 'A cable car climbs a street overlooking San Francisco Bay.',
  contact: 'An open envelope with a letter and a fountain pen.',
  'registry-studio': 'Stall 12, a fictional market permit example',
};
const frenchPrintDescriptions = {
  waterfront: 'Un pont relie deux quartiers au bord de l’eau, sur des quais animés.',
  'service-designer': 'Deux collègues reprennent les étapes d’un formulaire pour en faire un schéma.',
  'service-builder': 'Deux collègues comparent une application mobile aux tests du service sur un ordinateur portable.',
  pharmacy: 'Une pharmacie de quartier, porte ouverte sous un store rayé.',
  solutions: 'Des passants traversent la place entre les commerces et la mairie.',
  registration: 'Un agriculteur et un agent de terrain comparent leurs notes au bord d’un champ de haricots.',
  licensing: 'Un exploitant de taxis remet un document à un agent du service des licences.',
  applications: 'Une commerçante montre à un agent le numéro 12 sur sa devanture.',
  enrolment: 'Un élève prend un plateau à la cantine scolaire.',
  verification: 'Une infirmière montre son attestation à un collègue sur son téléphone.',
  'how-it-works': 'Deux personnes dessinent dans un carnet les étapes d’une démarche à partir d’un formulaire.',
  security: 'Un agent classe un document à côté d’un trousseau de clés.',
  services: 'Au-dessus d’un plan de ville, un ordinateur portable affiche un formulaire et les étapes de la démarche.',
  'service-review': 'Trois collègues examinent ensemble les étapes d’une démarche.',
  pricing: 'Trois collègues discutent du projet, un plan et un carnet ouverts devant eux.',
  partners: 'Deux partenaires tracent ensemble un itinéraire sur une carte.',
  about: 'Un tramway à câble monte une rue qui surplombe la baie de San Francisco.',
  contact: 'Une enveloppe ouverte, une lettre et un stylo-plume.',
  'registry-studio': '« L’étal 12 », une demande fictive de permis de vente au marché.',
};
const noindex = '<meta name="robots" content="noindex">';

function structuredData(key, url, fr) {
  if (key !== 'home' && key !== 'services') return '';
  const serviceOptions = fr ? frenchOptions : englishOptions;
  const aubex = {
    '@type': 'Organization', '@id': 'https://registrystack.org/#organization',
    name: 'Aubex', legalName: 'Aubex Consulting LLC', url: 'https://registrystack.org/about/',
  };
  const provider = { '@id': aubex['@id'] };
  const name = 'GovTech Studio';
  const entities = key === 'home'
    ? [{ '@type': 'WebSite', '@id': url + '#website', url, name, publisher: provider }]
    : serviceOptions.map(option => ({
        '@type': 'Service', name: option.name, url: url + '#' + option.id,
        brand: { '@type': 'Brand', name }, provider,
        description: option.need + ' ' + option.fee + '.',
      }));
  const data = { '@context': 'https://schema.org', '@graph': [aubex, ...entities] };
  return `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;
}

function productionHead(html, url, { key, href, print: cover, fr }) {
  const alternates = Object.entries(studioAlternates(href))
    .map(([lang, path]) => `<link rel="alternate" hreflang="${lang}" href="${origin + path}">`)
    .join('\n');
  const print = { home: 'waterfront', demo: 'pharmacy', evaluation: 'service-review' }[key] ?? cover ?? key;
  const poster = key === 'registry-studio';
  const image = origin + (poster ? '/films/govtech-stall-12-poster.png'
    : key === 'pricing' ? '/illustrations/govtech/partners.webp' : '/illustrations/govtech/prints/' + print + '.webp');
  const imageText = (fr ? frenchPrintDescriptions : printDescriptions)[print];
  if (!imageText) throw new Error('Missing social image description for ' + url);
  const alt = imageText.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  // Reuse the rendered text and HTML entities from GovTech.astro.
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1].replaceAll('"', '&quot;');
  const description = html.match(/<meta name="description" content="([^"]+)">/)?.[1];
  if (!title || !description || !html.includes(noindex) || html.includes('rel="canonical"')) {
    throw new Error('Unexpected GovTech preview metadata for ' + url);
  }
  return html.replace(noindex, () => `<link rel="canonical" href="${url}">
${alternates}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${fr ? 'GovTech Studio par Aubex' : 'GovTech Studio by Aubex'}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
${poster ? '<meta property="og:image:width" content="1280"><meta property="og:image:height" content="720">' : ''}
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">
<meta name="twitter:image:alt" content="${alt}">${structuredData(key, url, fr)}`);
}

function atRoot(source, path) {
  // Match quoted route starts in attributes, inline scripts and bundled modules.
  // Asset paths such as /illustrations/govtech/ keep their original prefix.
  const text = source.replace(/(["'`])\/govtech\//g, '$1/');
  if (/data-website-id|umami|mautic|tracking-bridge|http-equiv=["']refresh/i.test(text)) {
    throw new Error('Unexpected tracking or redirect in ' + path);
  }
  const loopback = /\/\/(?:localhost|127\.\d+\.\d+\.\d+|\[::1\])/i;
  const preview = /(?<!\/illustrations)\/govtech[/?#"'`]/i;
  if (production && (loopback.test(text) || preview.test(text))) {
    throw new Error('Found a preview URL in ' + path + '. Rebuild with public developer links.');
  }
  return text;
}

// Both transcripts are rendered inline. Include their accessible sources alongside the video as well.
const assets = new Set(['/films/govtech-stall-12-transcript.md', '/films/govtech-stall-12-transcript-fr.md']);
const pages = new Map();
const textAssets = new Map();
const urls = [];
const read = path => readFileSync(join(dist, path), 'utf8');
const collect = text => {
  for (const match of text.matchAll(/\/(?:_astro\/|illustrations\/govtech\/|films\/govtech-)[\w./-]+/g)) {
    if (match[0].split('/').includes('..')) throw new Error('Unexpected asset path');
    assets.add(match[0]);
  }
};

for (const edition of editions) {
  const { href } = edition;
  if (!/^\/govtech\/(?:[a-z0-9-]+\/)*$/.test(href)) throw new Error('Unexpected Studio route ' + href);
  const route = href.slice('/govtech'.length);
  const url = origin + route;
  const source = atRoot(read(href + 'index.html'), href);
  const page = production ? productionHead(source, url, edition) : source;
  collect(page);
  pages.set(route + 'index.html', page);
  urls.push(url);
}

// Follow only the assets used by these pages, including fonts and shared chunks.
for (const path of assets) {
  if (!/\.(css|js)$/.test(path)) continue;
  const source = atRoot(read(path), path);
  collect(source);
  textAssets.set(path, source);
  if (path.endsWith('.js')) {
    for (const item of source.matchAll(/(?:from|import)\s*\(?\s*['"](\.\/[\w.-]+\.js)['"]/g)) {
      assets.add('/_astro/' + item[1].slice(2));
    }
  }
}

// mkdir without recursive mode fails if the destination already exists.
mkdirSync(destination);
for (const [path, html] of pages) {
  const output = join(destination, path);
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, html, { flag: 'wx' });
}
for (const path of assets) {
  const output = join(destination, path);
  mkdirSync(dirname(output), { recursive: true });
  if (textAssets.has(path)) writeFileSync(output, textAssets.get(path), { flag: 'wx' });
  else copyFileSync(join(dist, path), output);
}
if (production) {
  const entries = urls.map(url => `  <url><loc>${url}</loc></url>`).join('\n');
  writeFileSync(join(destination, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`);
  writeFileSync(join(destination, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
}
console.log('Exported ' + pages.size + ' GovTech pages and ' + assets.size + ' assets to ' + destination);
