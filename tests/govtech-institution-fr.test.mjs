import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { deliveryTutorials, serviceOptions } from '../src/data/govtech-commercial.ts';
import { correctionSteps, securityReferences } from '../src/data/govtech-delivery.ts';

const read = name => readFileSync(new URL('../src/components/govtech/' + name + '.astro', import.meta.url), 'utf8');

test('French offers preserve the five proposal topics, fees and operating responsibilities', async () => {
  const fr = await import('../src/data/fr/govtech-commercial.ts');
  assert.deepEqual(fr.serviceOptions.map(o => o.id), serviceOptions.map(o => o.id));
  const page = read('Services');
  assert.match(page, /comparisonTopicsFor\(fr\)/);
  for (const [i, {id, name, need, fee}] of fr.serviceOptions.entries()) {
    const section = page.split('id="' + id + '"')[1].split('</section>')[0];
    assert.ok(section.includes("link(govtechEnquiry(t('") && section.includes("', '" + name + "'), 'proposal')"), id);
    assert.notEqual(need, serviceOptions[i].need);
    assert.deepEqual(fee.match(/\d+/g), serviceOptions[i].fee.match(/\d+/g));
    if (fee.match(/\d/)) assert.match(fee, /À partir de [\d ]+ \$ US/);
  }
  assert.match(fr.serviceOptions[2].need, /données fictives/);
  assert.match(fr.serviceOptions[3].need, /exploite/);
  assert.match(fr.serviceOptions[4].fee, /devis séparé/i);
  assert.deepEqual(fr.deliveryTutorials.map(t => t.tutorialHref), deliveryTutorials.map(t => t.tutorialHref));
  assert.ok(fr.deliveryTutorials.every(t => t.tutorialLabel.endsWith('(en anglais)')));
});

test('the French example keeps staff authority, all four tests and the same technical references', async () => {
  const fr = await import('../src/data/fr/govtech-delivery.ts');
  assert.deepEqual(fr.correctionSteps.map(s => s.id), correctionSteps.map(s => s.id));
  const [brief, draft, tests, release] = fr.correctionSteps;
  assert.match(brief.body, /Service Designer.*IA/);
  assert.match(draft.body, /Service Builder.*IA/);
  assert.deepEqual(tests.rows.map(r => r[1]), ['Autorisée', 'Autorisée', 'Refusée', 'Refusée']);
  assert.equal(brief.owner, release.owner);
  assert.match(release.body, /approuve la version 5/);
  assert.deepEqual(fr.securityReferences.map(r => r.href), securityReferences.map(r => r.href));
  for (const [i, ref] of fr.securityReferences.entries()) {
    assert.notEqual(ref.label, securityReferences[i].label);
    assert.notEqual(ref.detail, securityReferences[i].detail);
  }
});

test('institutional pages localise navigation and identify English-only resources', () => {
  for (const name of ['Services', 'Partners', 'About', 'Security', 'HowItWorks']) {
    const page = read(name);
    assert.match(page, /studioLocale\(Astro\.url\.pathname\)/, name);
    assert.match(page, /link\(registryStack\.home\)/, name);
    assert.doesNotMatch(page, /href="\/govtech\//, name);
    for (const [, attrs, text] of page.matchAll(/<a ([^>]+)>(.*?)<\/a>/gs)) {
      if (!/href=(?:"https:|\{(?:registryStack\.selfHosting|tutorialHref|item\.href)\})/.test(attrs)) continue;
      assert.match(attrs, /hreflang=\{english\}/, name);
      assert.match(text, /\{en\}|\{tutorialLabel\}/, name);
    }
  }
});

test('both languages separate the website film from the hosted service privacy notice', () => {
  const page = read('About');
  assert.match(page, /directly from this site/);
  assert.match(page, /directement (?:depuis|sur) ce site/);
  assert.match(page, /privacy notice for (?:the |our )?hosted/);
  assert.match(page, /confidentialité des services hébergés/);
  const privacy = page.split('id="privacy-title"')[1].split('</section>')[0];
  assert.match(privacy, /public demo/i);
  assert.match(privacy, /démo publique/i);
  assert.match(privacy, /directly from this site/);
  assert.match(privacy, /directement (?:depuis|sur) ce site/);
  assert.match(privacy, /by invitation/);
  assert.match(privacy, /sur invitation/);
  for (const product of ['designer', 'builder']) {
    assert.ok(page.includes("/govtech/service-" + product + "/#film"));
  }
  assert.match(page, /films.*English and French/i);
  assert.match(page, /films.*français et en anglais/i);
  assert.match(page, /14 jours/);
  assert.match(page, /une heure après votre dernière modification/);
  assert.match(page, /autres membres du projet/i);
});
