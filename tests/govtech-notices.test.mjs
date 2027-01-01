import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = name => readFileSync(new URL('../src/pages/' + name + '.astro', import.meta.url), 'utf8').replace(/\s+/g, ' ');

test('the legal notice describes the public GovTech site and the invitation-only Service Builder Preview separately', () => {
  const copy = page('imprint');
  assert.match(copy, /GovTech Studio.*public website/);
  assert.match(copy, /Service Builder Preview.*invitation/);
});

test('live service planning includes software limitations and upgrade responsibilities', () => {
  for (const path of ['faq', 'fr/faq']) assert.match(page(path), /guides\.limitations/);
  assert.match(page('pricing'), /<SiteMove/);
});

test('the public GovTech demo and the private workspace have distinct privacy disclosures', () => {
  const copy = page('privacy');
  const section = copy.split('id="privacy-govtech-title"')[1].split('<h2')[0];
  assert.match(section, /public website.*demo.*by invitation/i);
  assert.match(section, /directly from govtech\.studio/);
  assert.match(section, /films play directly from govtech\.studio/i);
  assert.match(section, /Service Designer.*sav.*project/i);
  assert.match(section, /Service Builder.*Git working copy.*saved but not committed/i);
  assert.match(section, /searches.*drafts.*browser/);
  assert.match(section, /country, product and plan/);
  assert.match(section, /email app/);
  assert.match(section, /no analytics/);
  assert.match(section, /synthetic data/);
  assert.match(section, /14 days/);
  assert.match(section, /hour after your last edit and when you sign out/);
  assert.doesNotMatch(section, /youtube/i);
  assert.match(copy, /YouTube only when you choose to watch it/);
});
