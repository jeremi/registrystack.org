import test from 'node:test';
import assert from 'node:assert/strict';
import { studioPages, solutionPages, challenges } from '../src/data/govtech-site.ts';
import { studioPages as frenchPages } from '../src/data/fr/govtech-site.ts';
import { servicesFor, pricingTopic, govtechEnquiry, draftTemplate } from '../src/lib/govtech-enquiry.ts';
import { enquiryTypes, enquiryDefaults, formatEnquiry, draftMailto } from '../src/lib/govtech-draft.ts';
import { contactEmail } from '../src/data/contact.ts';

test('each public service and challenge has a route in the local preview', () => {
  const routes = new Set(studioPages.map(page => page.href));
  assert.equal(studioPages.length, 29);
  assert.ok(routes.has('/govtech/pricing/'));
  assert.ok(routes.has('/govtech/evaluation/'));
  assert.equal(studioPages[0].title, 'Design and build public services with AI.');
  assert.ok(routes.has('/govtech/registry-studio/'));
  assert.equal(routes.size, studioPages.length);
  assert.equal(new Set(studioPages.map(page => page.label)).size, studioPages.length);
  assert.deepEqual(solutionPages.map(page => page.key).sort(),
    ['applications', 'enrolment', 'licensing', 'registration', 'verification']);
  assert.ok(solutionPages.every(page => routes.has('/govtech/solutions/' + page.key + '/')));
  assert.equal(challenges.length, 5);
  for (const item of challenges) {
    const [route, anchor] = item.href.split('#');
    assert.ok(routes.has(route) && anchor, item.label);
  }
});

test('the interactive demo has its own address and identifies the fictional pharmacy licence example', () => {
  const demo = studioPages.find(page => page.key === 'demo');
  assert.equal(demo?.href, '/govtech/demo/');
  assert.equal(demo.label, 'Interactive AI demo');
  assert.match(demo.description ?? demo.lead, /fictional pharmacy licence/i);
});

test('search summaries identify fictional examples and name the provider behind the public mailbox', () => {
  for (const page of solutionPages) {
    assert.match(page.description ?? page.lead, /fictional/i, page.key);
  }
  const contact = studioPages.find(page => page.key === 'contact');
  const summary = contact.description ?? contact.lead;
  assert.match(summary, /Aubex Consulting LLC/);
  assert.match(summary, /GovTech Studio/);
  assert.ok(summary.includes(contactEmail));
});

test('public topic and intent reach the private enquiry without any contact details', () => {
  for (const type of ['service', 'partner', 'proposal', 'preview']) {
    const link = new URL(govtechEnquiry('  Licences & permits  ', type), 'http://localhost');
    assert.equal(link.pathname, '/govtech/contact/');
    assert.deepEqual(enquiryDefaults(link.searchParams), { type, context: 'Licences & permits' });
    assert.equal(link.searchParams.size, 2);
  }
  assert.equal(govtechEnquiry('A'.repeat(201)), '/govtech/contact/?type=service');
  for (const query of ['?type=invalid&context=A%0AB', '?context=+++', '?context=' + 'x'.repeat(201)]) {
    assert.deepEqual(enquiryDefaults(new URLSearchParams(query)), { type: 'service', context: '' });
  }
});

test('Preview is an enquiry about the commercial tool, with a fictional-data limit', () => {
  const preview = enquiryTypes.preview;
  assert.match(preview.label, /Request access/);
  assert.match(preview.hint, /invitation/i);
  assert.match(preview.hint, /fictional/i);
  assert.equal(enquiryDefaults(new URLSearchParams('type=constructor')).type, 'service');
  const bookmark = new URLSearchParams('type=preview&context=Registry+Studio');
  assert.deepEqual(enquiryDefaults(bookmark), { type: 'preview', context: 'Service Builder' });
});

test('the two tools have their own routes and the film keeps its original address', () => {
  for (const [key, label, output] of [
    ['service-designer', 'Service Designer', /specification/i],
    ['service-builder', 'Service Builder', /Registry Stack/i],
  ]) {
    const page = studioPages.find(item => item.key === key);
    assert.equal(page?.href, '/govtech/' + key + '/');
    assert.equal(page.label, label);
    assert.ok(page.description.includes(label));
    assert.match(page.description, output);
    const link = new URL(govtechEnquiry(page.label, 'preview'), 'http://localhost');
    assert.deepEqual(enquiryDefaults(link.searchParams), { type: 'preview', context: label });
  }
  for (const [pages, name] of [[studioPages, 'Stall 12'], [frenchPages, 'L’étal 12']]) {
    const film = pages.find(page => page.key === 'registry-studio');
    assert.equal(film.href, '/govtech/registry-studio/');
    assert.ok(film.label.includes(name));
    assert.match(film.label, /Service Builder/);
    assert.match(film.description, /Service Builder/);
    assert.match(film.description, /film/i);
    assert.doesNotMatch([film.label, film.title, film.description, film.lead].join(' '),
      /Registry Studio|formerly|is now|renamed|anciennement|devient|prend le nom/i);
  }
});

test('a team with a new mandate can start with the specification before choosing delivery support', () => {
  const challenge = challenges.find(item => item.label === 'Launch a new service');
  assert.equal(challenge.href, '/govtech/service-designer/#specification');
});

test('the example index distinguishes checking evidence from changing the register', () => {
  const index = studioPages.find(page => page.key === 'solutions');
  assert.match(index.lead, /what another service (?:may|can) check/i);
  assert.match(solutionPages.find(page => page.key === 'registration').title, /twice/i);
});

test('an email draft only addresses the public mailbox and never promotes user text to a header', () => {
  const text = 'Fictional council & partner\nBcc: outsider@example.org\n?body=hello#site + 50%';
  const url = new URL(draftMailto(draftTemplate('preview'), text));
  assert.equal(url.protocol, 'mailto:');
  assert.equal(url.pathname, contactEmail);
  assert.deepEqual([...url.searchParams.keys()], ['subject', 'body']);
  assert.match(url.searchParams.get('subject'), /Request access/);
  assert.doesNotMatch(url.searchParams.get('subject'), /Bcc|Fictional/);
  assert.equal(url.searchParams.get('body').replaceAll('\r\n', '\n'), text);
  assert.equal(url.hash, '');
  assert.equal(draftMailto(draftTemplate('proposal'), '試'.repeat(4000)), null, 'Keep a long draft intact for copying or download');
});

test('comparison links carry only known service topics and never pass private notes through', () => {
  for (const page of [...solutionPages, studioPages.find(item => item.key === 'partners')]) {
    const from = new URL(servicesFor(page.key), 'http://localhost');
    assert.equal(from.pathname, '/govtech/services/');
    assert.equal(from.searchParams.size, 1);
    assert.equal(pricingTopic(from.searchParams).label, page.label);
  }
  for (const key of ['home', 'services', 'contact', 'unrecognised topic', 'constructor', 'toString']) {
    assert.equal(servicesFor(key), '/govtech/services/');
    assert.equal(pricingTopic(new URLSearchParams({ for: key })), undefined);
  }
});

test('the locally prepared brief omits empty fields and keeps the reader’s original message', () => {
  const brief = formatEnquiry({
    type: 'partner', context: 'Registration', organisation: 'Civic Works', name: 'A. Example',
    email: '', message: '  We have a form.\nCan we reuse it?  ',
  });
  assert.match(brief, /partner/i);
  assert.match(brief, /Civic Works/);
  assert.match(brief, /A\. Example/);
  assert.match(brief, /Registration/);
  assert.match(brief, /We have a form\.\nCan we reuse it\?/);
  assert.doesNotMatch(brief, /Email|undefined|null|localhost|http:|\?type=/);
});

test('sharing the homepage or Builder explains where the service can run', () => {
  for (const key of ['home', 'service-builder']) {
    const page = studioPages.find(item => item.key === key);
    const description = page.description ?? page.lead;
    assert.match(description, /service[^.]*on premises or in your own cloud/i);
    assert.doesNotMatch(description, /(?:host|run) (?:Service Builder|GovTech Studio)/i);
  }
});

test('the shared Designer description leaves the choice of platform to the reader', () => {
  const { description } = studioPages.find(page => page.key === 'service-designer');
  assert.match(description, /export[^.]*specification/i);
  assert.match(description, /any platform/i);
});

test('partners can start from the authority’s specification on their own platform', () => {
  const { lead } = studioPages.find(page => page.key === 'partners');
  assert.match(lead, /specification[^.]*any platform/i);
});
