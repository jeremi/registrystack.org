import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { correctionSteps, securityReferences } from '../src/data/govtech-delivery.ts';

test('the office requests and approves the change, with a draft and staff review in between', () => {
  assert.deepEqual(correctionSteps.map(step => step.id), ['brief', 'draft', 'tests', 'handover']);
  const [brief, draft, tests, handover] = correctionSteps;
  assert.equal(brief.owner, 'Civil registration office');
  assert.equal(handover.owner, brief.owner);
  assert.equal(draft.owner, 'Delivery team');
  assert.match(brief.body, /Service Designer/);
  assert.match(brief.body, /AI/);
  assert.match(brief.body, /request[^.]*own record/i);
  assert.match(draft.body, /Service Builder/);
  assert.match(draft.body, /AI/);
  assert.match(tests.owner, /staff/);
  assert.match(tests.body, /request[^.]*address/i);
  assert.match(handover.body, /office approves version 5/);
  for (const step of correctionSteps) {
    assert.ok(step.rows.length);
    assert.equal(new Set(step.rows.map(([label]) => label)).size, step.rows.length);
  }
});

test('version 5 lets residents submit their own corrections and preserves refusals', () => {
  const tests = correctionSteps.find(step => step.id === 'tests');
  assert.deepEqual(Object.fromEntries(tests.rows), {
    'My phone number': 'Allowed',
    'My contact address': 'Allowed',
    'Someone else’s record': 'Refused',
    'Change my date of birth': 'Refused',
  });
});

test('evaluators can inspect documentation and software without contacting a provider', () => {
  const links = securityReferences.map(item => new URL(item.href));
  assert.ok(links.some(url => url.href === 'https://docs.registrystack.org/security/'));
  assert.ok(links.some(url => url.href === 'https://docs.registrystack.org/explanation/known-limitations/'));
  assert.ok(links.some(url => url.href === 'https://github.com/registrystack/registry-stack'));
  assert.ok(links.some(url => url.pathname.endsWith('/release/VERIFY.md')));
  assert.equal(new Set(links.map(url => url.href)).size, links.length);
  assert.ok(links.every(url => url.protocol === 'https:' && !url.search));
});

test('the security page names the product used by the linked signed answer tutorial', () => {
  const page = readFileSync(new URL('../src/components/govtech/Security.astro', import.meta.url), 'utf8');
  assert.match(page, /first-evidence-assertion\/"[^>]*>Registry Evidence\{en\}<\/a>/);
  assert.match(page, /at the time of the check/i);
  assert.match(page, /verification\/'[^>]*>[^<]*nurs[^<]*licence[^<]*infirmière/i);
});

test('the team can enter at design or implementation and keep its work independently', () => {
  const read = name => readFileSync(new URL('../src/components/govtech/' + name + '.astro', import.meta.url), 'utf8');
  const page = read('HowItWorks');
  for (const destination of ['service-designer', 'service-builder', 'demo']) {
    assert.ok(page.includes('/govtech/' + destination + '/'), destination);
  }
  assert.match(page, /existing specification/i);
  assert.match(page, /without (?:a|an) (?:running )?AI model/i);
  assert.doesNotMatch(page, /Registry Studio/);
  const old = read('RegistryStudio');
  assert.match(old, /service-builder\//);
  assert.match(old, /StallFilm/);
  assert.doesNotMatch(old, /Ask about Preview access/);
});

test('the standards example specifies which system holds the official record', () => {
  const page = readFileSync(new URL('../src/components/govtech/HowItWorks.astro', import.meta.url), 'utf8');
  const example = page.split('id="integrations"')[1].split('</section>')[0];
  assert.match(example, /official record/i);
  assert.match(example, /checks permission/i);
});
