import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { transform } from '@astrojs/compiler';
import { exampleModels } from '../src/data/example-models.ts';
import { registerFamilies, starterOrderForArea } from '../src/data/solutions.ts';
import { registerFamilies as frenchFamilies } from '../src/data/fr/solutions.ts';
import catalogue from '../src/data/starters.json' with { type: 'json' };
import { isArchiveOnlyStarter, marketplaceCollectionHref, marketplacePackHref } from '../src/lib/marketplace-routes.mjs';

test('all seven family bookmarks lead to the same models in either language', () => {
  for (const [locale, areas] of [['en', registerFamilies], ['fr', frenchFamilies]]) {
    const { families, archived } = exampleModels(catalogue.starters, locale);
    assert.equal(families.length, 7);
    for (const [i, area] of areas.entries()) {
      const family = families[i];
      assert.equal(family.id, 'models-' + area.key);
      assert.equal(family.name, area.name);
      assert.equal(family.href, marketplaceCollectionHref(area.key));
      const ids = starterOrderForArea(area).filter(id => !isArchiveOnlyStarter(id));
      assert.deepEqual(family.models.map(model => model.href), ids.map(marketplacePackHref));
    }
    const links = families.flatMap(family => family.models.map(model => model.href));
    assert.equal(links.length, 83);
    assert.equal(new Set(links).size, 83);
    assert.ok(links.includes('https://marketplace.registrystack.org/packs/programme-enrollment/'));
    assert.deepEqual(archived.map(model => model.href), ['/starters/firearms-possessors/']);
  }
});

test('every model has a distinct French label and keeps its English destination', () => {
  function links(locale) {
    const { families, archived } = exampleModels(catalogue.starters, locale);
    return [...families.flatMap(family => family.models), ...archived];
  }
  const en = links('en');
  const fr = links('fr');
  assert.equal(new Set(fr.map(model => model.title)).size, catalogue.starters.length);
  for (const [i, model] of en.entries()) {
    assert.equal(fr[i].href, model.href);
    assert.ok(fr[i].title.trim(), model.href);
    assert.notEqual(fr[i].title, model.title, model.href);
  }
});

test('the renamed listing describes programme enrolment without assuming a social programme', () => {
  for (const [locale, title] of [['en', 'Programme enrolment register'], ['fr', 'Registre des inscriptions aux programmes']]) {
    const { families } = exampleModels(catalogue.starters, locale);
    const models = families.flatMap(family => family.models);
    assert.equal(models.find(model => model.href.endsWith('/programme-enrollment/')).title, title);
  }
});

test('a missing model fails the build with its catalogue identifier', () => {
  const incomplete = catalogue.starters.filter(model => model.id !== 'farmer-registry');
  assert.throws(() => exampleModels(incomplete, 'en'), /farmer-registry/);
});

test('model links and target families are available without scripts or opening a disclosure', async () => {
  const file = new URL('../src/components/explore/ExampleModels.astro', import.meta.url);
  const source = await readFile(file, 'utf8');
  const { diagnostics, scripts } = await transform(source, { filename: file.pathname });
  assert.deepEqual(diagnostics.filter(item => item.severity === 1), []);
  assert.equal(scripts.length, 0);
  assert.doesNotMatch(source, /<details|display:\s*none|\/solutions\//);
  assert.match(source, /<section id="models"/);
  const introduction = source.split('class="directory"')[0];
  assert.match(introduction, /v0\.59\.0/);
  assert.match(introduction, /README\.md/);
  assert.match(introduction, /[Mm]odèles.*(?:ciblent|prévus|conçus)/);
  assert.match(source, /<section id=\{family\.id\}/);
  assert.match(source, /family\.models\.map[\s\S]*?<ExploreLink href=\{model\.href\}/);
  assert.match(source, /archived\.map[\s\S]*?<ExploreLink href=\{model\.href\}/);
});
