import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const page = name => readFileSync(new URL('../src/pages/' + name + '.astro', import.meta.url), 'utf8');

test('the Adapter example explains who can reach records and where to restrict them', () => {
  const card = page('data-spaces').split('Connect a system you already use</h3>')[1].split('</article>')[0];
  assert.match(card, /trusted machine clients/i);
  assert.match(card, /every record.*source credential/i);
  assert.match(card, /restricted (?:source )?view/i);
  assert.match(card, /\/security\/adapter\//);
});

test('a credential status check and a fresh licence check answer different questions', () => {
  for (const [prefix, status, withdrawal, current, policy] of [
    ['', /status list entry/i, /suspend.*revoke/i, /fresh check/i, /version 2 verification policy/i],
    ['fr/', /liste de statuts/i, /suspendre.*révoquer/i, /nouvelle vérification/i, /politique de vérification de version 2/i],
  ]) {
    const [example, faq] = page(prefix + 'examples/verifiable-credentials').split('<SolutionFaq');
    assert.match(example, withdrawal);
    assert.match(example, current);
    assert.match(faq, status);
    assert.match(faq, policy);
    assert.match(faq, current);
    assert.match(faq, /\/operate\/evidence-credential-status\//);
    assert.match(faq, /\/configure\/verify-an-evidence-answer\/#check-a-credentials-status/);
    assert.doesNotMatch(faq, /v0\.60\.0|cannot suspend or revoke|ni révocation/i);
  }
});

test('a fresh licence check asks the register and accounts for old extracts', () => {
  const faq = page('examples/check-a-fact').split('<SolutionFaq')[1];
  assert.match(faq, /licence status/i);
  assert.match(faq, /fresh check/i);
  assert.match(faq, /extract/i);
  assert.match(faq, /\/examples\/verifiable-credentials\//);
});
