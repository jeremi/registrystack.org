import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { transform } from '@astrojs/compiler';
import { specification } from '../src/data/govtech-specification.ts';
import { outcomes, publicEntry, serviceStep } from '../src/lib/govtech-pharmacy.ts';

test('each Designer case opens the corresponding Builder test with no decision yet', () => {
  const cases = specification.find(item => item.id === 'scenarios').rows;
  assert.equal(outcomes.length, cases.length);
  for (const [index, word] of [/no letter/, /disputes/, /no reply/].entries()) {
    assert.match(cases[index][0], word);
    const outcome = outcomes[index];
    assert.equal(outcome, ['confirmed', 'disputed', 'missing'][index]);
    assert.equal(serviceStep(outcome, 'configuration', 'try'), 'applicant');
    assert.equal(serviceStep(outcome, 'applicant', 'approve'), 'applicant');
    assert.equal(serviceStep(outcome, 'applicant', 'submit'), 'officer');
    assert.equal(serviceStep(outcome, 'officer', 'public'), 'officer');
  }
});

test('without a Companies Office reply the officer cannot confirm either fact', async () => {
  const file = new URL('../src/components/govtech/PharmacyService.astro', import.meta.url);
  const source = await readFile(file, 'utf8');
  const checks = source.split('data-step="officer"')[1].split('</dl>')[0];
  const statuses = [...checks.matchAll(/<dd data-when="([^"]+)">([^<]+)<\/dd>/g)];
  const shown = outcome => statuses.filter(([, cases]) => cases.split(' ').includes(outcome))
    .map(([, , status]) => status).join(' ');
  assert.match(shown('confirmed'), /Registration confirmed.*Immatriculation confirmée/);
  assert.match(shown('disputed'), /Registration confirmed.*Immatriculation confirmée/);
  assert.doesNotMatch(shown('missing'), /Registration confirmed|Immatriculation confirmée/);
  assert.match(shown('missing'), /Awaiting confirmation of registration.*Immatriculation en attente de confirmation/);
  assert.match(shown('missing'), /No reply from the Companies Office.*Aucune réponse du Registre des sociétés/);
});

test('a disputed appointment and an absent reply cannot issue a licence or publish a record', () => {
  for (const outcome of ['disputed', 'missing']) {
    assert.equal(serviceStep(outcome, 'officer', 'ask'), 'pending');
    for (const step of ['officer', 'pending']) {
      for (const action of ['approve', 'licence', 'public']) {
        assert.equal(serviceStep(outcome, step, action), step);
      }
    }
    assert.equal(serviceStep(outcome, 'pending', 'back'), 'officer');
  }
});

test('the confirmed example needs a reviewer decision and each output can be reopened', () => {
  assert.equal(serviceStep('confirmed', 'officer', 'approve'), 'issued');
  for (const output of ['licence', 'public']) {
    assert.equal(serviceStep('confirmed', 'issued', output), output);
    assert.equal(serviceStep('confirmed', output, 'back'), 'issued');
  }
  assert.deepEqual(publicEntry, {
    Pharmacy: 'Lydessa Hill Pharmacy',
    Site: '5 Hill Street',
    Term: '1 January to 31 December 2027',
  });
});

test('the demo has a readable fallback and takes no application data', async () => {
  for (const name of ['PharmacyDemo', 'PharmacyService']) {
    const file = new URL('../src/components/govtech/' + name + '.astro', import.meta.url);
    const source = await readFile(file, 'utf8');
    assert.deepEqual((await transform(source, { filename: file.pathname })).diagnostics, []);
    assert.doesNotMatch(source, /<(form|input|textarea)\b|\bfetch\(|\b(?:local|session)Storage/);
    if (name === 'PharmacyService') {
      // Keep it readable even with scripting on and the demo module blocked.
      assert.doesNotMatch(source, /<noscript>/);
      assert.match(source, /<div class="transcript">[\s\S]*independent reviewer[\s\S]*<\/div>/);
    }
  }
});
