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

test('quote requests ask about AI usage and renewal without assuming an allowance', () => {
  for (const context of ['Service Designer', 'Service Builder']) {
    for (const plan of ['Starter', 'Pro']) {
      const quote = { context, plan };
      assert.match(quoteMessage(quote, false), /How much hosted AI use.*included.*\?.*terms.*renewal/i);
      assert.match(quoteMessage(quote, true), /Quel volume.*IA hébergée.*inclus.*\?.*conditions.*renouvellement/i);
    }
  }
});

test('both plans show quoted AI terms and the reasons to choose Pro', () => {
  const copy = readFileSync(new URL('../src/components/govtech/Pricing.astro', import.meta.url), 'utf8');
  const features = copy.split('const features = [')[1].split('];')[0];
  assert.match(features, /Shared AI allowance.*quote/i);
  assert.match(features, /Forfait d’IA partagé.*devis/i);
  assert.doesNotMatch(copy, /\(planned\)|\(prévu\)|automatically|automatiquement|integration tests|tests entre systèmes|version comparison|par version|connected test systems|version précédente/i);
  assert.match(copy, /quote[^.]*whether[^.]*remaining AI allowance/i);
  assert.match(copy, /devis[^.]*si[^.]*solde du forfait d’IA/i);
  const pro = copy.split('When would we need Pro?')[1].split('</details>')[0];
  assert.match(pro, /several rounds of review and approval.*larger AI allowance.*priority support/i);
  assert.match(pro, /plusieurs étapes de relecture et de validation.*forfait d’IA plus important.*assistance prioritaire/i);
  const terms = copy.split('How much AI can we use?')[1].split('</details>')[0];
  assert.match(terms, /written quote[^.]*hosted AI[^.]*annual allowance[^.]*rate/i);
  assert.match(terms, /devis[^.]*IA hébergée[^.]*forfait annuel[^.]*tarif/i);
  assert.match(terms, /only charge[^.]*you approve/i);
  assert.match(terms, /facturons[^.]*avec votre accord/i);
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
