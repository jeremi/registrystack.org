import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { catalogue } from '../src/data/product-overview.ts';
import { hasFrenchPage } from '../src/i18n.ts';
import { screens } from '../src/data/screens.ts';
import { people } from '../src/data/licence-example.ts';
import { requestLabel } from '../src/data/fr/licence.ts';

const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('each 0.63 guide has a walkthrough and local exercise, in English and French', () => {
  for (const part of catalogue.filter(part => !part.example)) {
    const sourcePath = 'src/pages/products/' + part.key + '.astro';
    const guide = 'products/' + part.key + '/Guide.astro';
    const page = source('src/components/' + guide);
    assert.ok(source(sourcePath).includes(guide));
    assert.ok(source('src/pages/fr/products/' + part.key + '.astro').includes(guide));
    assert.ok(page.includes('rstack install ' + part.key), part.name);
    assert.doesNotMatch(page, /0\.63 (?:preview|development)|cargo run|rustup|unreleased|\/dev\//i);
    if (['manifest', 'discovery'].includes(part.key)) assert.match(page, /href=\{releaseSource\}>Registry Stack \{quickstart\.release\}/);
    assert.ok(page.includes('productKey="' + part.key + '"'), part.key);
    assert.ok(page.includes('id="try-it"'), part.key);
    assert.equal(hasFrenchPage(part.href), true);
    assert.equal(existsSync(new URL('../src/pages/fr/products/' + part.key + '.astro', import.meta.url)), true);
  }
  const hero = source('src/components/products/GuideHero.astro');
  assert.match(hero, /Run it locally.*Tester en local/);
  assert.match(hero, /localizedPath\('\/products\/#compatibility', locale\)/);
  assert.doesNotMatch(source('src/components/products/ComponentDirectory.astro'), /Guide \(en anglais\)/);
});

test('French product labels describe the task in the guide', () => {
  const label = key => catalogue.find(part => part.key === key).fr;
  assert.match(label('discovery'), /organisme/);
  assert.match(label('messaging'), /courriel.*SMS/);
  assert.match(label('flow'), /procédure/);
});

test('each recorded request identifies its author in French and each screenshot carries a French description', () => {
  for (const actor of Object.keys(people)) assert.match(requestLabel(actor), /^Requête /);
  assert.throws(() => requestLabel('unknown'), /Missing French/);
  for (const shot of Object.values(screens)) {
    assert.ok(shot.fr?.length > 40);
    assert.notEqual(shot.alt, shot.fr);
  }
  assert.match(screens.record.fr, /SUR-0042/);
});

test('French editorial content covers every directory item without forking examples or destinations', async () => {
  const { groups, cards, choices, steps } = await import('../src/data/fr/product-overview.ts');
  const { tasks } = await import('../src/data/product-overview.ts');
  const { stages } = await import('../src/data/licence-trace.ts');
  const { platformGroups } = await import('../src/data/platform.ts');
  assert.deepEqual(Object.keys(groups).sort(), platformGroups.map(g => g.key).sort());
  assert.deepEqual(Object.keys(cards).sort(), catalogue.map(c => c.key).sort());
  assert.deepEqual(Object.keys(choices).sort(), tasks.map(t => t.id).sort());
  assert.deepEqual(Object.keys(steps).sort(), stages.map(s => s.label).sort());
  for (const [key, card] of Object.entries(cards)) {
    assert.equal(typeof card, 'string', key);
    assert.ok(card.length > 40);
    assert.doesNotMatch(card, /https?:|coordinator|scheduling/i);
  }
  for (const [key, stage] of Object.entries(steps)) {
    assert.ok(stage.title && stage.label && stage.body, key);
    assert.ok(!('calls' in stage), key);
  }
  assert.doesNotMatch(source('src/components/learn/BuildWithAi.astro'), /commande de l’accueil/);
});
