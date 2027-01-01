import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { solutionDetails } from '../src/data/govtech-solutions.ts';
import packs from '../src/data/govtech-packs.json' with { type: 'json' };
import { marketplacePackHref } from '../src/lib/marketplace-routes.mjs';

const relevantPacks = {
  registration: 'farmer-registry',
  licensing: 'road-transport-licensing',
  applications: 'business-register',
  enrolment: 'programme-enrollment',
  verification: 'professional-licensing',
};

test('each solution leads to the current configuration for its example', () => {
  assert.deepEqual(solutionDetails.map(page => page.slug), Object.keys(relevantPacks));
  for (const page of solutionDetails) {
    assert.equal(page.configurations[0].href, marketplacePackHref(relevantPacks[page.slug]));
    for (const link of page.configurations) {
      const pack = packs.find(item => marketplacePackHref(item.slug) === link.href);
      assert.ok(pack, link.href);
      assert.equal(link.title, pack.title);
    }
  }
});

test('solution pages explain access and preserve the solution topic when asking for a production quote', () => {
  const page = readFileSync(new URL('../src/components/govtech/SolutionDetail.astro', import.meta.url), 'utf8');
  const setup = page.split('id="configurations"')[1].split('</section>')[0];
  assert.match(setup, /free on request/i);
  assert.match(setup, /review[^.]*email/i);
  assert.ok(setup.includes("href={link(servicesFor(slug) + '#hosting')}"));
});

test('each example gives four distinct choices with a readable record at every stage', () => {
  for (const page of solutionDetails) {
    assert.match(page.caption, /fictional/i, page.slug);
    assert.equal(page.stages.length, 4);
    assert.equal(new Set(page.stages.map(stage => stage.label)).size, 4);
    assert.equal(new Set(page.stages.map(stage => JSON.stringify(stage.fields))).size, 4);
    for (const stage of page.stages) {
      assert.ok(stage.title && stage.action && stage.source);
      assert.equal(stage.fields.length, 3);
      for (const [field, value] of stage.fields) assert.ok(field && value);
    }
  }
});

test('the duplicate check searches an existing farm register before adding a single holding', () => {
  const { stages } = solutionDetails.find(page => page.slug === 'registration');
  const counts = stages.map(stage => Number.parseInt(stage.fields.at(-1)[1], 10));
  assert.ok(counts[0] > 0, 'there must be earlier records to search');
  assert.deepEqual(counts, [counts[0], counts[0], counts[0], counts[0] + 1]);
  assert.match(stages[2].action, /both names/i);
});

test('the permit office needs a report confirming a pass before the officer can decide', () => {
  const permit = readFileSync(new URL('../src/components/GovTechPermit.astro', import.meta.url), 'utf8');
  const outcome = permit.split("key: 'passed'")[1].split('},')[0];
  assert.match(outcome, /report received/i);
  assert.match(outcome, /officer can now decide/i);
  assert.match(outcome, /does not issue a permit/i);
});

test('approval leaves the official record unchanged until an authorised update', () => {
  for (const slug of ['registration', 'licensing', 'applications', 'enrolment']) {
    const { stages } = solutionDetails.find(page => page.slug === slug);
    const decision = stages.findIndex(stage => /approves/i.test(stage.action));
    assert.ok(decision > 0 && decision < stages.length - 1, slug);
    const official = index => stages[index].fields.at(-1);
    assert.deepEqual(official(decision), official(decision - 1), slug);
    assert.notDeepEqual(official(decision), official(decision + 1), slug);
    assert.match(stages[decision + 1].action, /authorised|permission/i);
  }
});

test('the licence credential discloses the permitted answer and leaves hiring to the hospital', () => {
  const { stages } = solutionDetails.find(page => page.slug === 'verification');
  const issued = stages[1].fields;
  assert.match(issued.flat().join(' '), /current/i);
  assert.doesNotMatch(issued.flat().join(' '), /licence number|history/i);
  assert.match(stages.at(-1).action, /hospital decides/i);
  assert.match(stages.at(-1).action, /wallet/i);
  assert.match(stages.at(-1).action, /this request/i);
  const { connections, questions } = solutionDetails.find(page => page.slug === 'verification');
  assert.match(connections, /reuse|replay|used twice|same presentation/i);
  assert.match(questions.flat().join(' '), /revoke|revocation/i);
});

test('a dated licence answer and the status of the credential are separate checks', () => {
  const { questions } = solutionDetails.find(page => page.slug === 'verification');
  const [, answer] = questions.find(([question]) => question.includes('suspended'));
  assert.match(answer, /3 June/);
  assert.match(answer, /if .*status/i);
  assert.doesNotMatch(answer, /status list|can suspend or revoke/i);
  assert.match(answer, /2 June/);
  assert.match(answer, /fresh check/i);
  assert.doesNotMatch(answer, /no status list|no way to revoke/i);
});

test('the service library offers a shortcut to the catalogue alongside the five stories', () => {
  const page = readFileSync(new URL('../src/components/govtech/Solutions.astro', import.meta.url), 'utf8');
  const services = page.split('id="services"')[1].split('</section>')[0];
  assert.ok(services.includes('href="#marketplace"'));
  assert.ok(page.includes('<GovTechMarketplace />'));
});

test('readers can explore both hosted tools from a service example or the permit comparison', () => {
  for (const component of ['govtech/SolutionDetail', 'GovTechPermit']) {
    const page = readFileSync(new URL('../src/components/' + component + '.astro', import.meta.url), 'utf8');
    for (const [slug, label] of [['service-designer', 'Service Designer'], ['service-builder', 'Service Builder']]) {
      const link = page.split("href={link('/govtech/" + slug + "/')}")[1]?.split('</a>')[0];
      assert.ok(link?.includes(label), component + ' links to ' + label);
    }
  }
});
