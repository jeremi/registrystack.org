import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const example = path => JSON.parse(read('examples/licence-register/' + path));
const route = read('src/pages/products/studio.astro');
const page = read('src/components/products/studio/StudioGuide.astro');

test('the current review uses the declared fields and the licence as it stood before approval', async () => {
  const { reviewDesigns: [current] } = await import('../src/data/studio-guide.ts');
  const schema = example('casework/schemas/reinstate-licence.schema.json');
  const { input } = example('responses/propose-reinstatement.json').request.body;
  const before = example('responses/read-history.json').response.body.items.find(item => item.revisionId === '1');
  assert.equal(input.licence, before.recordId);
  assert.deepEqual(current.fields.map(field => field.key).sort(), schema.required.toSorted());
  assert.deepEqual(current.fields.map(field => field.value), [before.domainData.holder, before.domainData.status, input.reason]);
  assert.equal(before.domainData.status, 'suspended');
});

test('the proposed summary replaces only the holder with the licence number', async () => {
  const { reviewDesigns, designBrief } = await import('../src/data/studio-guide.ts');
  const [current, proposed] = reviewDesigns;
  assert.deepEqual(reviewDesigns.map(design => design.id), ['current', 'proposed']);
  assert.deepEqual(proposed.fields.map(field => field.key), ['reference', 'currentStatus', 'reason']);
  assert.equal(proposed.fields[0].value, 'SUR-0042');
  assert.deepEqual(proposed.fields.slice(1), current.fields.slice(1));
  assert.doesNotMatch(JSON.stringify(proposed.fields), /Amina Diallo/);
  const registry = read('examples/licence-register/registry/registry.yaml');
  assert.match(registry, /readableContextFields: \[holder, currentStatus, reason\]/);
  for (const key of ['reinstate-licence', 'reviewContext', 'readableContextFields', 'holder', 'reference']) {
    assert.ok(designBrief.includes(key), key);
  }
  assert.match(designBrief, /Casework/);
  assert.match(designBrief, /test/i);
  assert.doesNotMatch(designBrief, /Amina Diallo|SUR-0042/);
});

test('Service Builder keeps its product and access links, film, bookmarks and separate authoring terms', () => {
  assert.match(route, /<Developer\b/);
  assert.doesNotMatch(route + page, /GuideHero|GuideExercise/);
  assert.match(page, /govTechLinks\(locale\)/);
  assert.ok(page.includes('href={studio.builder}'));
  assert.ok(page.includes('href={studio.builderAccess}'));
  const lead = page.split('class="hero-actions"')[0];
  for (const phrase of [/design a public service/i, /Preview/, /by invitation/i, /fictional data/i]) {
    assert.match(lead, phrase);
  }
  for (const id of ['studio-title', 'workspace', 'model-title', 'fit', 'review-title', 'access-title']) {
    assert.ok(page.includes('id="' + id + '"'), id);
  }
  assert.match(route, /<Film\s+name="registry-stack-studio-film"/);
  for (const locale of ['en', 'fr']) {
    const captions = read('public/films/registry-stack-studio-film-' + locale + '.vtt');
    assert.match(captions.split(/\r?\n\r?\n/)[1], /Service Builder/);
  }
  for (const destination of ['studio.design', 'studio.customization']) {
    assert.ok(page.includes('href={' + destination + '}'), destination);
  }
  assert.ok(page.includes('href="/privacy/#privacy-govtech-title" hreflang={english}'));
  assert.match(page, /separate licensing terms/);
  assert.match(page, /run Registry Stack without Service Builder/);
});

test('the hosted workflow explains how uncommitted changes are shared and separates Git from MCP', () => {
  const text = page.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  for (const fact of [/project members/i, /uncommitted/i, /hour after/i, /sign out/i, /AI coding agent/i,
    /Claude Code/, /Codex/, /OpenCode/, /Goose/, /Git/, /Model Context Protocol/, /MCP/, /test environment/]) {
    assert.match(text, fact);
  }
  for (const tool of ['check', 'run_preview', 'deploy_test']) {
    assert.ok(page.includes('<code>' + tool + '</code>'), tool);
  }
});

test('both languages use the Service Builder name throughout the developer journey', () => {
  for (const file of [
    'components/SiteHeader.astro', 'components/SiteFooter.astro', 'components/home/Applications.astro',
    'components/learn/AssistantExercise.astro', 'components/products/studio/StudioGuide.astro',
    'data/llms.txt', 'data/site-search.ts', 'pages/imprint.astro', 'pages/terms.astro',
    ...['', 'fr/'].flatMap(prefix => ['about', 'faq', 'products/studio'].map(name => 'pages/' + prefix + name + '.astro')),
  ]) {
    const source = read('src/' + file);
    assert.match(source, /Service Builder/, file);
    assert.doesNotMatch(source, /Registry Studio|calls this tool|cet outil porte le nom de/, file);
  }
});

test('the two Service Builder pages share the invitation-only workspace and a localised brief', async () => {
  for (const source of [route, read('src/pages/fr/products/studio.astro')]) {
    assert.match(source, /<Developer\b[\s\S]*<StudioGuide>[\s\S]*<Film\s+name="registry-stack-studio-film"/);
  }
  assert.match(page, /sur invitation/);
  assert.match(page, /données fictives/);
  assert.match(page, /une heure après/);
  assert.match(page, /déconnexion/);
  assert.match(page, /conditions de licence distinctes/);
  const { designBrief, reviewDesigns } = await import('../src/data/fr/studio-guide.ts');
  const { reviewDesigns: english } = await import('../src/data/studio-guide.ts');
  for (const key of ['reinstate-licence', 'reviewContext', 'readableContextFields', 'registry/registry.yaml', 'holder', 'reference']) {
    assert.ok(designBrief.includes(key), key);
  }
  assert.match(designBrief, /test/);
  assert.match(designBrief, /avant de modifier/);
  assert.doesNotMatch(designBrief, /Amina Diallo|SUR-0042/);
  assert.deepEqual(reviewDesigns.map(design => design.fields.map(field => field.label)), [
    ['Titulaire', 'Statut', 'Motif'],
    ['Nº d’autorisation', 'Statut', 'Motif'],
  ]);
  for (const [i, design] of reviewDesigns.entries()) {
    const original = english[i];
    assert.equal(design.id, original.id);
    assert.notEqual(design.label, original.label);
    assert.notEqual(design.note, original.note);
    assert.deepEqual(design.fields.map(field => field.key), original.fields.map(field => field.key));
    assert.deepEqual(design.fields.map(field => field.value), [original.fields[0].value, 'Suspendue', 'Arriérés réglés']);
  }
  assert.doesNotMatch(JSON.stringify(reviewDesigns[1].fields), /Amina Diallo/);
});
