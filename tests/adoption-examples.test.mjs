import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = path => readFileSync(new URL('../src/' + path + '.astro', import.meta.url), 'utf8');
const walkthroughs = ['check-a-fact', 'review-changes', 'verifiable-credentials'];
const retired = /\/(?:solutions|customization|pricing|pilot|ai\/service-design)\/|describeServiceHref|HomeServiceMockup/;

test('both adoption routes keep evaluation open and paid implementation optional', () => {
  for (const locale of ['', 'fr/']) {
    assert.match(source('pages/' + locale + 'for-institutions'), /<AdoptionGuide\b/);
  }
  const guide = source('components/AdoptionGuide');
  assert.doesNotMatch(guide, retired);
  for (const id of ['open-source', 'registers', 'shared-work', 'developers', 'products', 'project-status', 'start-testing', 'customization', 'pilot-title']) {
    assert.ok(guide.includes('id="' + id + '"'), id);
  }
  for (const path of ['/get-started/', '/examples/#models', '/products/', '/self-hosting/', '/security/', ...walkthroughs.map(slug => '/examples/' + slug + '/')]) {
    assert.ok(guide.includes("local('" + path + "')"), path);
  }
  assert.match(guide, /Apache-2\.0/);
  assert.match(guide, /SUR-0042/);
  assert.match(guide, /href=\{repository\}/);
  assert.match(guide, /href=\{docs\}/);
  assert.equal(guide.match(/govTechLinks\(locale\)\.services/g)?.length, 1);
  assert.match(guide, /paid implementation/i);
  assert.match(guide, /mise en œuvre payante/i);
});

test('technical walkthroughs preserve bookmarks, the civil register diagram and working guide links', () => {
  for (const [component, id] of [['SolutionFit', 'fit'], ['SolutionFaq', 'faq'], ['SolutionExample', 'example']]) {
    const shared = source('components/' + component);
    assert.ok(shared.includes('id="' + id + '"'), id);
    assert.doesNotMatch(shared, retired);
  }
  const layout = source('layouts/Solution');
  assert.match(layout, /<Resource\b/);
  assert.doesNotMatch(layout, retired);
  for (const locale of ['', 'fr/']) {
    const [check, review, credential] = walkthroughs.map(slug => source('pages/' + locale + 'examples/' + slug));
    for (const page of [check, review, credential]) {
      assert.match(page, /<SolutionFit\b/);
      assert.match(page, /<SolutionFaq\b/);
      assert.doesNotMatch(page, retired);
      assert.doesNotMatch(page, /DocsHandoff|govTechLinks|Work with us|Travaillons ensemble/);
    }
    assert.match(check, /id="example"/);
    assert.match(check, /<MinimizationFunnel\b/);
    assert.match(check, /href=\{evidence\.tutorialHref\}/);
    assert.match(check, /\/examples\/verifiable-credentials\//);
    assert.match(review, /<SolutionExample\b/);
    assert.match(review, /id="what-your-office-calls-it"/);
    assert.match(review, /\/products\/casework\/#fit/);
    assert.match(review, /casework\.tutorialHref/);
    assert.match(review, /\/tutorials\/review-breg-changes-in-casework\//);
    assert.match(credential, /<SolutionExample\b/);
    assert.match(credential, /\/examples\/check-a-fact\//);
    assert.match(credential, /\/configure\/evidence-oid4vci\//);
    assert.match(credential, /\/operate\/evidence-credential-status\//);
    assert.match(credential.split('<SolutionFaq')[0], locale ? /suspendre.*révoquer/ : /suspend.*revoke/);
  }
});
