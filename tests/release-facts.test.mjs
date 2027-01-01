import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { apiReferences, examples } from '../src/data/explore.ts';
import { companionServices, products } from '../src/data/products.ts';
import { productGuides } from '../src/data/product-guides.ts';
import { guides, quickstart } from '../src/data/quickstart.ts';

const read = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
const flat = path => read(path).replace(/\s+/g, ' ');
const productNames = [...products, ...companionServices].map(({ name }) => name);

test('the terms and both FAQs name every Apache-2.0 product by its current name', () => {
  const terms = flat('pages/terms.astro');
  const licensing = terms.split('id="terms-license-title"')[1].split('<h2')[0];
  const trademarks = terms.split('id="terms-trademarks-title"')[1].split('<h2')[0];
  const answers = [
    read('pages/faq.astro').split('Is there a software licence fee?')[1].split('"link"')[0],
    read('pages/fr/faq.astro').split(/redevance de licence\s\?/)[1].split('link:')[0],
  ];
  for (const text of [licensing, trademarks, ...answers]) {
    for (const name of productNames) assert.ok(text.includes(name), name);
  }
  assert.doesNotMatch(terms, /Evidence Gateway/);
  for (const answer of answers) assert.doesNotMatch(answer, /in the terms|dans les conditions/);
});

// Check the staged packages in release/scripts/client_registry.py and release_roster.py,
// Rust re-exports in crates/registry-stack-client/src/lib.rs and the TypeScript
// package's browser exports. Source-only bindings may be absent from a release.
test('the client table matches the packages in the documented release', () => {
  assert.equal(quickstart.release, 'v0.63.0', 'check the client table again for a new release');
  assert.deepEqual(apiReferences.map(({ name, native, typescript }) => [name, native, typescript]), [
    ['Base Registry Engine', 'all', 'generate'],
    ['Registry Evidence', 'all', 'module'],
    ['Registry Evidence (OpenID4VCI)', 'none', 'server'],
    ['Registry Evidence (OpenID4VP)', 'none', 'module'],
    ['Registry Casework', 'all', 'module'],
    ['Registry Flow', 'none', 'flow'],
    ['Registry Notifications', 'all', 'server'],
    ['Registry Booking', 'all', 'module'],
    ['Registry Discovery', 'all', 'module'],
    ['Registry Document Store', 'none', 'module'],
    ['Registry Document Generation', 'rust', 'server'],
    ['Registry Adapter', 'none', 'sample'],
  ]);
  const table = read('components/explore/Clients.astro');
  assert.match(table, /rust: t\('Rust only', 'Rust uniquement'\)/);
  assert.match(table, /\{natives\[native\]\}/);
  assert.match(table, /document_generation/);
  assert.match(table, /registry-documents-client/);
  assert.match(table, /Registry Session[\s\S]*own runs/);
});

test('the developer pages link to the known limitations of the Beta', () => {
  assert.equal(guides.limitations, 'https://docs.registrystack.org/explanation/known-limitations/');
  for (const path of ['components/home/Ownership', 'components/learn/ReleaseNote', 'components/explore/SelfHosting']) {
    const source = read(path + '.astro');
    assert.match(source, /href=\{guides\.limitations\}/, path);
    assert.match(source, /APIs (?:and deployment requirements )?can change before 1\.0\./, path);
    assert.match(source, /Les API (?:et les conditions de déploiement )?peuvent changer avant la version 1\.0\./, path);
    assert.match(source, /is a Beta\.|t\('Beta', 'Bêta'\)/, path);
  }
  const products = read('components/products/ProductChooser.astro');
  assert.match(products, /href=\{guides\.limitations\}[^>]*>.*Beta limitations/);
  assert.match(products, /APIs can change before 1\.0/);
  assert.match(products, /Les API peuvent évoluer avant la version 1\.0[\s\S]*href=\{guides\.limitations\}/);
  const hero = read('components/home/Home.astro').split('<h1')[0].split('class="release"')[1];
  const [version, notes] = hero.split('</a>');
  assert.doesNotMatch(version, /Example |Exemple /);
  assert.match(version, /href=\{guides\.limitations\}[\s\S]*\{quickstart\.release\} \{t\('Beta', 'Bêta'\)\}/);
  assert.match(notes, /href=\{notes\}[\s\S]*Release notes/);
});

test('both FAQs call the release a Beta and link to its limitations', () => {
  for (const [path, question, wording] of [
    ['pages/faq.astro', 'How mature is the software?', /\$\{quickstart\.release\} is a Beta\./],
    ['pages/fr/faq.astro', 'Quel est le niveau de maturité du logiciel', /\$\{quickstart\.release\} est une version bêta\./],
  ]) {
    const item = read(path).split(question)[1].split(/"?q"?:/)[0];
    assert.match(item, wording);
    assert.match(item, /guides\.limitations/);
  }
});

test('the footer explains the architecture to developers and the adoption guide keeps the portal guide', () => {
  const footer = read('components/SiteFooter.astro');
  assert.match(footer, /href: 'https:\/\/docs\.registrystack\.org\/explanation\/architecture\/', label: 'Architecture', fr: 'Architecture \(en anglais\)'/);
  assert.ok(!footer.includes('/architecture/headless/'));
  assert.ok(read('components/AdoptionGuide.astro').includes("local('/architecture/headless/')"));
});

test('contact and phone extension labels say what the reader will do', () => {
  const community = read('components/Community.astro');
  assert.match(community, /t\('Contact us', 'Nous contacter'\)/);
  assert.doesNotMatch(community, /Contact the team|Écrire à l’équipe/);
  assert.equal(examples('fr').find(({ id }) => id === 'directory').title, 'Ajouter un numéro de poste');
  const links = productGuides('fr')['base-registry'].links;
  assert.equal(links.find(({ href }) => href === '/ai/#directory').label, 'Ajouter un numéro de poste');
});

test('French technical pages use the same release as the English ones', () => {
  for (const route of ['data-spaces', 'architecture/headless']) {
    const source = read('pages/fr/' + route + '.astro');
    assert.ok(source.includes('/tree/${quickstart.release}/products'), route);
    assert.doesNotMatch(source, /\bv\d+\.\d+\.\d+\b/, route);
  }
});

test('the French offer includes a chosen operator and limits our test hosting to synthetic data', () => {
  for (const route of ['faq']) {
    const text = flat('pages/fr/' + route + '.astro').replace(/<[^>]+>/g, '');
    assert.match(text, /assistance technique annuelle.{0,140}(?:opérateur|prestataire) (?:de votre choix|que vous désignez)/i, route);
    assert.match(text, /environnement de développement et de test.{0,60}données fictives/i, route);
    assert.match(text, /hébergement et l’exploitation en production.{0,40}devis (?:distinct|séparé)/i, route);
    assert.doesNotMatch(text, /équipes qui mettent en œuvre et exploitent|disponible lorsque votre équipe l’exploite|avec des fiches réelles/i, route);
  }
});

test('the French homepage has the same calm hero as the English one', () => {
  assert.doesNotMatch(read('components/home/Home.astro'), /skyline|illustrations\/city/);
});
