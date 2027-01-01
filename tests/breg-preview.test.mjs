import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const preview = readFileSync(new URL('../src/components/products/BregPreview.astro', import.meta.url), 'utf8');

test('the document rule example identifies the installation requirement', () => {
  assert.match(preview, /id="breg-preview"/);
  assert.match(preview, /Base Registry Engine · \{quickstart\.release\}/);
  assert.match(preview, /new installations only/i);
  assert.match(preview, /fictional licence application/i);
  assert.match(preview, /domestic applicant/i);
});

test('both document rules and submission errors are readable before the controls load', () => {
  assert.match(preview, /data-switch data-initial="passport"/);
  assert.match(preview, /data-controls hidden/);
  assert.match(preview, /import '\.\.\/home\/interactions'/);
  for (const [choice, label, rule, error] of [
    ['passport', 'Passport', /birth certificate is not allowed/i, '422 attachment.not-allowed'],
    ['national-id', 'National ID card', /birth certificate is required/i, '422 attachment.required'],
  ]) {
    const button = preview.match(new RegExp(`<button [^>]*data-choice="${choice}"[^>]*>(.*?)</button>`));
    assert.ok(button, label);
    assert.ok(button[1].includes(`t('${label}',`), label);
    assert.match(button[0], /type="button"/);
    const panel = preview.match(new RegExp(`<p data-pane="${choice}"([^>]*)>(.*?)</p>`, 's'));
    assert.ok(panel, choice);
    assert.doesNotMatch(panel[1], /hidden/);
    const id = panel[1].match(/id="([^"]+)"/)[1];
    assert.ok(button[0].includes(`aria-controls="${id}"`));
    assert.ok(panel[2].includes(label));
    assert.match(panel[2], rule);
    assert.ok(panel[2].includes(error));
  }
});

test('developers can follow each example into its published guide', () => {
  assert.match(preview, /submissionSchema/);
  assert.match(preview, /rstack breg check \./);
  assert.match(preview, /revisionAccess: true/);
  assert.match(preview, /rstack breg plan/);
  assert.match(preview, /openProposals/);
  assert.ok(preview.includes('registry-stack/blob/v0.63.0/products/breg/CHANGELOG.md'));
  for (const destination of [
    'configure/breg-proposals/#ask-for-documents-that-depend-on-the-answers',
    'reference/breg-api/#actions-in-metadata',
    'operate/breg-changes/#read-what-a-plan-does-to-open-work',
  ]) {
    assert.ok(preview.includes(`href="https://docs.registrystack.org/${destination}"`), destination);
  }
});

test('the French guide identifies the release boundary and both document rules', () => {
  assert.match(preview, /La version 0\.63/i);
  assert.match(preview, /nouvelles installations/i);
  assert.match(preview, /Passeport[\s\S]*acte de naissance[\s\S]*422 attachment\.not-allowed/);
  assert.match(preview, /Carte nationale d’identité[\s\S]*acte de naissance[\s\S]*obligatoire[\s\S]*422 attachment\.required/);
});
