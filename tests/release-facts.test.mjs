import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { apiReferences, examples } from '../src/data/explore.ts';
import { companionServices, products } from '../src/data/products.ts';
import { productGuides } from '../src/data/product-guides.ts';
import { guides, quickstart } from '../src/data/quickstart.ts';
import { translator } from '../src/i18n.ts';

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

// Checked against v0.60.0: crates/registry-stack-client/src/lib.rs (Rust facade),
// release/scripts/release_roster.py (RENDER_CLIENT_FIRST_RELEASE is unset, so the
// Python and Node.js packages omit Render), and the `serverOnly` list in
// clients/typescript/generate-service.ts.
test('the client table matches the packages in the documented release', () => {
  assert.equal(quickstart.release, 'v0.60.0', 'check the client table again for a new release');
  assert.deepEqual(apiReferences.map(({ name, native, typescript }) => [name, native, typescript]), [
    ['Base Registry Engine', 'all', 'generate'],
    ['Registry Evidence', 'all', 'module'],
    ['Registry Casework', 'all', 'module'],
    ['Registry Coordinator', 'all', 'server'],
    ['Registry Messaging', 'all', 'server'],
    ['Registry Scheduling', 'all', 'module'],
    ['Registry Discovery', 'all', 'module'],
    ['Registry Document Store', 'none', 'module'],
    ['Registry Render', 'rust', 'server'],
    ['Registry Adapter', 'none', 'sample'],
  ]);
  const table = read('components/explore/Clients.astro');
  assert.match(table, /rust: t\('Rust only', 'Rust uniquement'\)/);
  assert.match(table, /\{natives\[native\]\}/);
});

test('the developer pages link to the known limitations of the Beta', () => {
  assert.equal(guides.limitations, 'https://docs.registrystack.org/explanation/known-limitations/');
  for (const path of ['components/home/Ownership', 'components/learn/GetStarted', 'components/explore/SelfHosting', 'components/products/ProductIndex']) {
    const source = read(path + '.astro');
    assert.match(source, /href=\{guides\.limitations\}/, path);
    assert.match(source, /APIs (?:and deployment requirements )?can change before 1\.0\./, path);
    assert.match(source, /Les API (?:et les conditions de déploiement )?peuvent changer avant la version 1\.0\./, path);
    assert.match(source, /is a Beta\.|t\('Beta', 'Bêta'\)/, path);
  }
  const hero = read('components/home/Home.astro').split('<h1')[0].split('class="release"')[1];
  const [version, notes] = hero.split('</a>');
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

test('the footer explains the architecture to developers and the solution pages keep the portal guide', () => {
  const footer = read('components/SiteFooter.astro');
  assert.match(footer, /href: 'https:\/\/docs\.registrystack\.org\/explanation\/architecture\/', label: 'Architecture', fr: 'Architecture \(en anglais\)'/);
  assert.ok(!footer.includes('/architecture/headless/'));
  assert.match(read('pages/solutions/index.astro'), /href="\/architecture\/headless\/"/);
  assert.match(read('pages/fr/solutions/index.astro'), /href="\/fr\/architecture\/headless\/"/);
});

test('contact and phone extension labels say what the reader will do', () => {
  const community = read('components/Community.astro');
  assert.match(community, /t\('Contact us', 'Nous contacter'\)/);
  assert.doesNotMatch(community, /Contact the team|Écrire à l’équipe/);
  const t = translator('en');
  assert.equal(examples(t).find(({ id }) => id === 'directory').title, 'Add a phone extension field');
  const links = productGuides('en')['base-registry'].links;
  assert.equal(links.find(({ href }) => href === '/ai/#directory').label, 'Add a phone extension field');
});

test('French technical pages use the same release as the English ones', () => {
  for (const route of ['data-spaces', 'architecture/headless']) {
    const source = read('pages/fr/' + route + '.astro');
    assert.ok(source.includes('/tree/${quickstart.release}/products'), route);
    assert.doesNotMatch(source, /\bv\d+\.\d+\.\d+\b/, route);
  }
});

test('the French offer includes a chosen operator and limits our test hosting to synthetic data', () => {
  for (const route of ['pricing', 'faq']) {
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
