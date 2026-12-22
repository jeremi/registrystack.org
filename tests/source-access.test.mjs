import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { quickstart } from '../src/data/quickstart.ts';

const page = name => readFileSync(new URL('../src/pages/' + name + '.astro', import.meta.url), 'utf8');

test('the Adapter example explains who can reach records and where to restrict them', () => {
  const card = page('data-spaces').split('Connect a system you already use</h3>')[1].split('</article>')[0];
  assert.match(card, /trusted machine clients/i);
  assert.match(card, /every record.*source credential/i);
  assert.match(card, /restricted (?:source )?view/i);
  assert.match(card, /\/security\/adapter\//);
});

test('the licence example and FAQ scope credential status to the documented release', () => {
  const [example, faq] = page('solutions/verifiable-credentials').split('<SolutionFaq');
  for (const section of [example, faq]) {
    assert.ok(section.includes(quickstart.release));
    assert.match(section, /revok|revocation/i);
    assert.match(section, /fresh check/i);
  }
  assert.match(faq, /no (?:credential )?status list/i);
  assert.match(faq, /does not check.*revok|cannot detect.*revok/i);
  assert.doesNotMatch(faq, /current software cannot revoke/i);
});

test('a fresh licence check asks the register and accounts for old extracts', () => {
  const faq = page('solutions/check-a-fact').split('<SolutionFaq')[1];
  assert.match(faq, /licence status/i);
  assert.match(faq, /fresh check/i);
  assert.match(faq, /extract/i);
  assert.match(faq, /\/solutions\/verifiable-credentials\//);
});
