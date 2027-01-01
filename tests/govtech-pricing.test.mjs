import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { studioPages } from '../src/data/govtech-site.ts';
import { studioPages as frenchPages } from '../src/data/fr/govtech-site.ts';
import { priceFor, groupFor, countries, readQuote, quoteMessage, buildWeekFee } from '../src/lib/govtech-pricing.ts';

test('a bilingual software price and evaluation route sit alongside optional implementation', () => {
  for (const pages of [studioPages, frenchPages]) {
    for (const name of ['pricing', 'evaluation', 'services']) {
      assert.equal(pages.find(page => page.key === name)?.href, '/govtech/' + name + '/');
    }
  }
});

test('the country sets annual prices for one active service including the whole team', () => {
  for (const [group, expected] of [
    ['LIC', [1000, 2000, 3000, 12000]],
    ['LMC', [1200, 2400, 3600, 14400]],
    ['UMC', [1600, 3200, 4800, 19200]],
    ['HIC', [2000, 4000, 6000, 24000]],
  ]) {
    const prices = ['Service Designer', 'Service Builder'].flatMap(product =>
      ['Starter', 'Pro'].map(plan => priceFor(group, product, plan)));
    assert.deepEqual(prices, expected);
  }
  assert.equal(buildWeekFee, 15000);
});

test('country selection uses the public institution’s FY27 group in both languages', () => {
  const en = countries(false);
  const fr = countries(true);
  assert.equal(new Set(en.map(c => c.code)).size, 218);
  assert.deepEqual(fr.map(c => c.code).sort(), en.map(c => c.code).sort());
  for (const [group, count] of [['LIC', 25], ['LMC', 47], ['UMC', 59], ['HIC', 87]]) {
    assert.equal(en.filter(c => groupFor(c.code) === group).length, count);
  }
  for (const [code, group] of Object.entries({ BI: 'LIC', CD: 'LIC', CI: 'LMC', SN: 'LMC', KE: 'LMC', PH: 'UMC', LC: 'UMC', FR: 'HIC' })) {
    assert.equal(groupFor(code), group);
  }
  assert.equal(fr.find(c => c.code === 'SN').name, 'Sénégal');
  assert.equal(groupFor('XX'), undefined);
});

test('a quote names one product and plan. Only the local annual rate can reach the draft', () => {
  const valid = { country: 'SN', context: 'Service Builder', plan: 'Pro' };
  const query = new URLSearchParams({ ...valid, price: '0', message: 'private' });
  assert.deepEqual(readQuote(query), valid);
  assert.match(quoteMessage(valid, false), /Service Builder Pro.*Senegal[\s\S]*US\$14,400/);
  assert.match(quoteMessage(valid, true), /Service Builder Pro.*Sénégal[\s\S]*14\s400\s\$\sUS/);
  assert.match(quoteMessage(valid, false), /includes Service Designer/i);
  assert.doesNotMatch(quoteMessage({ ...valid, context: 'Service Designer' }, true), /Builder/);
  for (const [field, value] of [['country', 'XX'], ['context', 'Any'], ['plan', ''], ['plan', 'constructor']]) {
    const bad = new URLSearchParams(query);
    bad.set(field, value);
    assert.equal(readQuote(bad), null);
  }
  assert.equal(readQuote(new URLSearchParams('country=SN&design=1&build=2&services=2')), null);
  const generic = readQuote(new URLSearchParams('context=Service+Designer&plan=Starter'));
  assert.ok(generic);
  assert.match(quoteMessage(generic, false), /Service Designer Starter/);
  assert.doesNotMatch(quoteMessage(generic, false), /\$/);
});

test('both plans distinguish the planned hosted allowance from external coding agent fees', () => {
  const copy = readFileSync(new URL('../src/components/govtech/Pricing.astro', import.meta.url), 'utf8');
  const features = copy.split('const features = [')[1].split('];')[0];
  assert.match(features, /Shared AI allowance \(planned\)/);
  assert.match(features, /Forfait d’IA partagé \(prévu\)/);
  assert.match(copy, /remaining AI allowance/);
  assert.match(copy, /solde du forfait d’IA/);
  const terms = copy.split('How much AI can we use?')[1].split('</details>')[0];
  assert.match(terms, /quote[^.]*hosted AI[^.]*annual allowance[^.]*rate/i);
  assert.match(terms, /devis[^.]*IA hébergée[^.]*forfait annuel[^.]*tarif/i);
  assert.match(terms, /plan to pause[^.]*automatically[^.]*limit.*edit and export/i);
  assert.match(terms, /prévoyons de suspendre automatiquement[^.]*forfait épuisé.*modifier et exporter/i);
  assert.match(terms, /allowance excludes[^.]*external AI coding agents/i);
  assert.match(terms, /forfait ne couvre pas[^.]*assistants de programmation externes/i);
});

test('the privacy notice identifies which annual quote details can travel in a link', () => {
  const privacy = readFileSync(new URL('../src/components/govtech/About.astro', import.meta.url), 'utf8')
    .split('id="privacy-title"')[1].split('</section>')[0];
  assert.match(privacy, /country.*product.*plan/);
  assert.match(privacy, /pays.*produit.*formule/);
  assert.doesNotMatch(privacy, /quantities|durées|calculator/);
});
