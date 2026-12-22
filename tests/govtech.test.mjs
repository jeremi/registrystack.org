import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { govTechLinks } from '../src/data/govtech.ts';

test('the Pages build only opts into the fixed public Studio origin once it is live', () => {
  const workflow = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');
  const build = workflow.split('run: npm run check')[1].split('- name:')[0];
  assert.ok(build.includes("PUBLIC_GOVTECH_STUDIO_URL: ${{ vars.GOVTECH_STUDIO_LIVE == 'true' && 'https://govtech.studio/' || '' }}"));
});

test('without a published destination the existing local journeys stay available', () => {
  assert.equal(govTechLinks('en', ''), undefined);
  assert.equal(govTechLinks('fr', 'https://govtech.studio/'), undefined);
});

test('English links go directly to the corresponding GovTech Studio pages', () => {
  assert.deepEqual(govTechLinks('en', 'https://govtech.studio'), {
    operations: 'https://govtech.studio/services/#running',
    services: 'https://govtech.studio/services/',
    studio: 'https://govtech.studio/registry-studio/',
    project: 'https://govtech.studio/contact/',
    partners: 'https://govtech.studio/partners/',
  });
});

test('a local review build can use the nested Studio preview', () => {
  const links = govTechLinks('en', 'http://127.0.0.1:8080/govtech/');
  assert.equal(links.operations, 'http://127.0.0.1:8080/govtech/services/#running');
  assert.equal(links.studio, 'http://127.0.0.1:8080/govtech/registry-studio/');
});

test('bad origins, ambiguous paths and tracking parameters never become enquiry links', () => {
  for (const input of [
    'https://govtech.studio.invalid/', 'http://govtech.studio/', '//govtech.studio/',
    'https://govtech.studio/contact/', 'https://user@govtech.studio/',
    'https://govtech.studio/?campaign=sample', 'https://govtech.studio/#other',
    'http://127.0.0.1:8080/govtech', 'https://govtech.studio:4430/',
    'http://localhost:0/', 'http://127.0.0.1:65536/',
  ]) assert.throws(() => govTechLinks('en', input), /PUBLIC_GOVTECH_STUDIO_URL/);
});
