import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { platformParts, platformGroups } from '../src/data/platform.ts';
import { hasFrenchPage, localizedPath } from '../src/i18n.ts';
import { catalogue, releaseSource, tasks } from '../src/data/product-overview.ts';
import { cards, choices, steps } from '../src/data/fr/product-overview.ts';

const source = name => readFileSync(new URL('../src/components/products/' + name + '.astro', import.meta.url), 'utf8');

test('the product guides, overview and homepage use the same catalogue in each available language', () => {
  const routes = ['/', '/products/', '/products/studio/', ...platformParts.map(part => part.href)];
  for (const route of routes) {
    assert.equal(hasFrenchPage(route), true, route);
    assert.equal(localizedPath(route, 'fr'), '/fr' + route, route);
  }
  assert.equal(hasFrenchPage('/products/unknown/'), false);
  assert.match(source('ProductIndex'), /<ProductChooser[\s\S]*<LicenceTrace[\s\S]*<ComponentDirectory[\s\S]*<FlowPreview[\s\S]*<Applications/);
});

test('each component on the map has a unique card, glyph and actionable reference', () => {
  assert.deepEqual(catalogue.map(item => item.key), platformParts.map(item => item.key));
  assert.deepEqual(platformGroups.map(group => catalogue.filter(item => item.group === group.key).length), [2, 5, 2, 2]);
  assert.equal(new Set(catalogue.map(item => item.id)).size, 11);
  const directory = source('ComponentDirectory');
  assert.match(directory, /Licence guides[\s\S]*quickstart\.release/);
  assert.deepEqual(catalogue.filter(part => part.earlierName).map(part => part.earlierName), ['Render', 'Messaging']);
  const glyphs = source('ProductGlyph');
  for (const item of catalogue) {
    assert.ok(glyphs.includes("productKey === '" + item.key + "'"), item.key);
    assert.ok(item.job && item.operation && item.boundary, item.key);
    assert.match(item.reference, /^https:\/\/(docs\.registrystack\.org\/(?!dev\/)|github\.com\/registrystack\/registry-stack\/)/);
    assert.ok(item.tutorial && item.reference !== item.tutorial, item.name);
    assert.doesNotMatch([item.id, item.name, item.tutorial, item.reference].join(' '), /coordinator|scheduling|messaging|Registry Render|\/(?:first-)?render(?:-document)?\//i);
  }
  assert.equal(catalogue.find(item => item.key === 'render').operation, 'POST /v1/render/{documentType}');
  assert.equal(catalogue.find(item => item.key === 'messaging').operation, 'POST /v1/messages');
  assert.equal(catalogue.find(item => item.key === 'booking').operation, 'POST /v1/holds');
});

test('all eleven components lead to dedicated guides and preserve the matching release tutorials', () => {
  const newPages = catalogue.filter(item => !item.example);
  assert.deepEqual(newPages.map(part => part.key), ['documents', 'flow', 'booking', 'adapter', 'manifest', 'discovery']);
  for (const part of catalogue) {
    assert.equal(part.href, '/products/' + part.key + '/', part.name);
    assert.ok(part.tutorial.startsWith('https://docs.registrystack.org/'), part.name);
    assert.doesNotMatch(part.tutorial, /\/dev\//);
    assert.notEqual(part.href, part.tutorial);
  }
  assert.equal(new Set(catalogue.map(part => part.href)).size, 11);
  assert.equal(catalogue.find(part => part.key === 'adapter').tutorial, 'https://docs.registrystack.org/configure/adapter/');
});

test('the task chooser recommends a starting component and tutorial with no hidden dependencies', () => {
  const choices = Object.fromEntries(tasks.map(task => [task.id, task.components.map(item => item.id)]));
  assert.deepEqual(choices, {
    register: ['base-registry'], approval: ['casework'], verify: ['evidence'], connect: ['adapter'],
    appointments: ['booking'], procedure: ['flow'], issue: ['document-generation', 'notifications'],
    publish: ['manifest', 'discovery'],
  });
  assert.equal(tasks.length, 8);
  for (const task of tasks) {
    assert.ok(task.label && task.result);
    assert.ok(task.components.every(part => part.tutorial && catalogue.includes(part)));
  }
});

test('the 0.63 directory separates new installations and earlier recordings', () => {
  const overview = source('ProductChooser');
  assert.equal(releaseSource, 'https://github.com/registrystack/registry-stack/tree/v0.63.0');
  assert.match(overview, /0\.63/);
  const versionLabel = overview.split('class="dev-kicker">')[1].split('</p>')[0];
  assert.match(versionLabel, /quickstart\.release/, 'the product banner follows the installer');
  assert.match(overview, /new installations only/i);
  assert.match(overview, /original Coordinator installation/);
  assert.match(overview, /no migration to Flow/i);
  assert.match(overview, /new databases/);
  assert.match(overview, /nouvelles bases de données/);
  assert.doesNotMatch(overview, /0\.63 preview|préversion 0\.63|blob\/main/i);
  assert.match(source('LicenceTrace'), /Recorded API calls[\s\S]*captureRelease/);
  assert.match(source('ComponentDirectory'), /captureRelease/);
  assert.doesNotMatch(source('ComponentDirectory'), /Coordinator|Scheduling|Messaging|Registry Render/);
});

test('the French age check asks about the tutorial’s threshold, not legal status', () => {
  assert.match(choices.verify[1], /18\sans/);
  assert.doesNotMatch(choices.verify[1], /majeur/i);
});

test('the French notifications card and walkthrough distinguish queuing from confirmed delivery', () => {
  assert.match(cards.messaging, /file d’attente/);
  assert.match(cards.messaging, /prestataire[^.]*remise/);
  assert.match(steps.Notify.body, /202.*remise/i);
});
