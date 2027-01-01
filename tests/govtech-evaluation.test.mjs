import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { transform } from '@astrojs/compiler';

const file = new URL('../src/components/govtech/Evaluation.astro', import.meta.url);

test('the invitation request and public examples have separate localised routes', async () => {
  const page = await readFile(file, 'utf8');
  assert.deepEqual((await transform(page, { filename: file.pathname })).diagnostics, []);
  assert.match(page, /<h1[^>]*>\{page\.title\}<\/h1>/);
  assert.ok(page.includes("link(govtechEnquiry('GovTech Studio', 'preview'))"));
  for (const route of ['demo/', 'demo/#outputs', 'service-designer/', 'service-builder/', 'pricing/', 'security/#responsibilities']) {
    assert.ok(page.includes("link('/govtech/" + route + "')"), route);
  }
  assert.match(page, /without an account/i);
  assert.match(page, /sans compte/i);
  assert.doesNotMatch(page, /<form|<script|mailto:/);
});

test('both editions explain invitation terms and an independent handover', async () => {
  const page = await readFile(file, 'utf8');
  assert.doesNotMatch(page, /Download the specification as a PDF|Téléchargez le cahier des charges au format PDF/i);
  for (const [en, fr] of [
    [/by invitation/i, /sur invitation/i],
    [/invitation.*how long/i, /invitation.*durée/i],
    [/invitation.*whether.*AI allowance/i, /invitation.*si.*forfait d’IA/i],
    [/scripted AI responses/i, /réponses de l’IA sont simulées/i],
    [/before any paid use/i, /avant tout engagement payant/i],
    [/fictional data/i, /données fictives/i],
    [/blank public forms/i, /formulaires publics vierges/i],
    [/browser.*print.*Save as PDF/i, /impression.*navigateur.*Enregistrer au format PDF/i],
    [/any platform/i, /plateforme de son choix/i],
    [/your own specification/i, /votre propre cahier des charges/i],
    [/without (?:your )?help/i, /sans (?:votre )?aide/i],
    [/before .*ends/i, /avant la fin de votre accès/i],
  ]) {
    assert.match(page, en);
    assert.match(page, fr);
  }
});

test('access is selective in both languages and has no fixed trial length', async () => {
  const { studioPages } = await import('../src/data/govtech-site.ts');
  const french = await import('../src/data/fr/govtech-site.ts');
  const description = pages => pages.find(page => page.key === 'evaluation').lead;
  assert.match(description(studioPages), /selected organisations and partners/i);
  assert.match(description(french.studioPages), /organisations et partenaires.*sélectionn/i);
  const copy = [JSON.stringify(studioPages), JSON.stringify(french.studioPages), await readFile(file, 'utf8')];
  for (const page of copy) assert.doesNotMatch(page, /free trial|30[ -](?:day|jours)|essai gratuit|credit card|carte bancaire/i);
});
