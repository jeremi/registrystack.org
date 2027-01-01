import assert from 'node:assert/strict';
import test from 'node:test';
import { isStallExample, packCount, searchPacks } from '../src/lib/govtech-search.mjs';
import packs from '../src/data/govtech-packs.json' with { type: 'json' };
import { solutionPages as englishExamples } from '../src/data/govtech-site.ts';
import { solutionPages } from '../src/data/fr/govtech-site.ts';

const slugs = query => searchPacks(query).map(pack => pack.slug);

test('French catalogue search preserves every pack and ranks its localised title first', () => {
  for (const { slug, title } of packs) {
    const result = searchPacks(slug, 'fr')[0];
    assert.equal(result.slug, slug);
    if (!['dhis2-tracker', 'odk-central'].includes(slug)) assert.notEqual(result.title, title);
    assert.deepEqual(searchPacks(result.title, 'fr')[0], result);
  }
});

test('French searches support accents, professions, plain language and catalogue categories', () => {
  const first = query => searchPacks(query, 'fr')[0]?.slug;
  assert.equal(first('  ÉLEVEUR / exploitation '), 'farmer-registry');
  assert.equal(first('infirmière'), 'professional-licensing');
  assert.equal(first('autorisation d’ouverture d’une pharmacie'), 'pharmaceutical-operator-licensing');
  assert.equal(first('inscription programme'), 'programme-enrollment');
  assert.equal(first('taxi'), 'road-transport-licensing');
  assert.equal(first('intégration'), 'odk-central');
  assert.deepEqual(searchPacks('infirmière taxi', 'fr'), []);
});

test('French service examples find the relevant configuration in singular and plural', () => {
  const examples = {
    registration: ['farmer-registry', 'exploitation agricole', 'inscrire des exploitations agricoles'],
    licensing: ['road-transport-licensing', 'licence de taxi', 'renouveler des licences de taxis'],
    applications: ['business-register', 'rectifier les adresses des commerces', 'immatriculation des sociétés',
      'immatriculation de société', 'registre des sociétés', 'registre des entreprises'],
    enrolment: ['programme-enrollment', 'vérifier les inscriptions', 'inscriptions à des programmes'],
    verification: ['professional-licensing', 'autorisation d’exercice', 'vérifier des autorisations d’exercice',
      'infirmières', 'infirmiers', 'infirmier', 'infirmière'],
  };
  for (const { key, example } of solutionPages) {
    const [slug, ...variants] = examples[key];
    for (const query of [example, ...variants]) {
      assert.equal(searchPacks(query, 'fr')[0]?.slug, slug, query);
    }
  }
});

test('French market searches retain procurement and identify the related licensing model', () => {
  const results = query => searchPacks(query, 'fr').map(pack => pack.slug);
  for (const query of ['marché', 'marches']) {
    assert.ok(isStallExample(query, 'fr'));
    assert.deepEqual(results(query).sort(), ['premises-licences', 'supplier-prequalification'], query);
  }
  for (const query of ['marché public', 'marchés publics']) {
    assert.ok(!isStallExample(query, 'fr'));
    assert.deepEqual(results(query), ['supplier-prequalification'], query);
  }
  for (const query of ['étal', 'étals', 'L’étal 12', 'permis de vente au marché']) {
    assert.ok(isStallExample(query, 'fr'));
    assert.deepEqual(results(query), ['premises-licences'], query);
  }
  assert.ok(!isStallExample('marché financier', 'fr'));
  assert.deepEqual(results('marché financier'), []);
});

test('English example names and market searches find the related registers', () => {
  const relevant = {
    registration: 'farmer-registry', licensing: 'road-transport-licensing', applications: 'business-register',
    enrolment: 'programme-enrollment', verification: 'professional-licensing',
  };
  for (const {key, example} of englishExamples) assert.equal(slugs(example)[0], relevant[key], example);
  for (const phrase of ['market', 'market stall permit', 'Stall 12', 'food vendor']) {
    assert.ok(isStallExample(phrase, 'en'));
    assert.deepEqual(slugs(phrase), ['premises-licences']);
  }
  assert.deepEqual(slugs('marketing'), ['contact-preferences']);
  assert.ok(!isStallExample('marketing', 'en'));
});

test('all listed packs are searchable by task, without a display limit or the proposed kit', () => {
  const starters = slugs('registry starter');
  assert.equal(starters.length, 83);
  assert.deepEqual(slugs('integration'), ['odk-central']);
  assert.deepEqual(slugs('fact checks'), ['dhis2-tracker', 'opencrvs-event-search']);
  const all = [...starters, ...slugs('integration'), ...slugs('fact checks')];
  assert.equal(packCount, 86);
  assert.equal(new Set(all).size, packCount);
  assert.ok(all.every(slug => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)));
  assert.ok(!all.includes('licensing-service'));
});

test('title and slug matches rank first and only public titles and slugs are returned', () => {
  assert.deepEqual(searchPacks('farmer')[0], {
    title: 'Farmer registry and agricultural holdings',
    slug: 'farmer-registry',
  });
  assert.equal(slugs('business')[0], 'business-register');
  assert.equal(slugs('business-register')[0], 'business-register');
  assert.ok(slugs('business').includes('food-business-establishments'));
  assert.deepEqual(slugs('tax').sort(), ['tax-regime-catalogue', 'taxpayer-registration']);
});

test('service terms find the live licensing and social packs', () => {
  assert.ok(slugs('licence').includes('professional-licensing'));
  assert.deepEqual(slugs('nursing'), ['professional-licensing']);
  assert.deepEqual(slugs('social'), ['social-insurance-contributors', 'programme-enrollment']);
  assert.deepEqual(slugs('programme enrolment'), ['programme-enrollment']);
});

test('search accepts partial words, accents and punctuation, and requires every term', () => {
  assert.deepEqual(slugs('  FÁRMÉR / regis  '), ['farmer-registry']);
  assert.deepEqual(slugs('NURSING-licence'), ['professional-licensing']);
  assert.deepEqual(slugs('DHIS2: fact-check'), ['dhis2-tracker']);
  for (const query of ['', '   ', '.*[]{}', 'unlistedquux', 'farmer nursing']) {
    assert.deepEqual(searchPacks(query), []);
  }
});
