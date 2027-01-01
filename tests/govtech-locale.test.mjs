import assert from 'node:assert/strict';
import test from 'node:test';
import { studioLocale, editions } from '../src/lib/govtech-locale.ts';
import * as en from '../src/data/govtech-site.ts';
import * as fr from '../src/data/fr/govtech-site.ts';
import { comparisonTopicsFor, draftTemplate } from '../src/lib/govtech-enquiry.ts';
import { accessHeading, draftMailto, formatEnquiry, enquiryTypesFor } from '../src/lib/govtech-draft.ts';

test('returning to Registry Stack preserves French on both linked and public sites', () => {
  for (const home of ['https://registrystack.org/', 'http://127.0.0.1:4360/']) {
    assert.equal(studioLocale('/govtech/fr/', home).link(home), home + 'fr/');
    assert.equal(studioLocale('/govtech/', home).link(home), home);
  }
});

test('each English page has a French edition with a matching address, topic and action', () => {
  assert.equal(editions.length, 58);
  assert.equal(new Set(editions.map(item => item.href)).size, 58);
  assert.deepEqual(fr.studioPages.map(p => p.key), en.studioPages.map(p => p.key));
  for (const original of en.studioPages) {
    const local = fr.studioPages.find(p => p.key === original.key);
    assert.equal(local.href, original.href);
    assert.equal(local.jump, original.jump);
    for (const field of ['title','lead','action','description']) {
      if (!original[field]) continue;
      assert.ok(local[field] && local[field] !== original[field], original.key + ' ' + field);
    }
    const route = studioLocale('/govtech/fr/').link(local.href);
    assert.ok(editions.some(item => item.href === route && item.key === original.key && item.fr));
  }
  assert.deepEqual(fr.challenges.map(c => c.href), en.challenges.map(c => c.href));
  for (const page of fr.solutionPages) {
    assert.match(page.description, /ficti/);
    for (const field of ['example', 'summary', 'question', 'prompt']) assert.ok(page[field]);
  }
});

test('French previews give the same task and permit as the interactive examples', () => {
  const demo = fr.studioPages.find(p => p.key === 'demo');
  const film = fr.studioPages.find(p => p.key === 'registry-studio');
  assert.match(demo.title, /ouvrir une pharmacie/i);
  assert.match(demo.lead, /échange simulé/);
  assert.match(film.description, /permis de vente au marché/);
});

test('localise internal destinations once without changing filters, bookmarks or assets', () => {
  const {link, english, en: label, t} = studioLocale('/govtech/fr/services/');
  assert.equal(link('/govtech/'), '/govtech/fr/');
  const url = '/govtech/services/?for=enrolment#running';
  assert.equal(link(url), '/govtech/fr/services/?for=enrolment#running');
  assert.equal(link(link(url)), link(url));
  assert.equal(link('https://registrystack.org/'), 'https://registrystack.org/fr/');
  for (const stable of ['#example','/illustrations/govtech/file.svg','https://docs.registrystack.org/','mailto:test@example.org']) {
    assert.equal(link(stable), stable);
  }
  assert.equal(t('Run', 'Exploiter'), 'Exploiter');
  assert.equal(english, 'en');
  assert.equal(label,' (en anglais)');
  assert.equal(studioLocale('/govtech/').link(url),url);
  assert.equal(studioLocale('/govtech/services/').english, undefined);
});

test('French enquiries keep the right recipient, language, topic and exact message', () => {
  const types = enquiryTypesFor(true);
  for(const [type, fields] of Object.entries(types)){
    const query = new URL(draftTemplate(type, true));
    assert.equal(query.pathname, new URL(draftTemplate(type)).pathname);
    assert.equal(query.searchParams.get('subject'), 'GovTech Studio | ' + fields.label);
    assert.notEqual(fields.question, enquiryTypesFor(false)[type].question);
  }
  assert.equal(accessHeading('Service Designer', true), 'Demander un accès à Service Designer.');
  assert.equal(accessHeading('n’importe quoi', true), 'Demander un accès à GovTech Studio.');
  const context = comparisonTopicsFor(true).find(item => item.key === 'licensing').label;
  const message = 'À quelles conditions puis-je adapter l’outil ?';
  const draft = formatEnquiry({type:'proposal',context,message,name:'',organisation:'',email:''},true);
  assert.equal(draft, 'Demander une proposition / Licences et permis\n\n' + message);
  const mailto = draftMailto(draftTemplate('proposal',true), draft);
  assert.equal(new URL(mailto).searchParams.get('body').replaceAll('\r\n','\n'),draft);
  assert.match(types.preview.hint,/ficti/i);
  assert.match(types.preview.hint,/invitation/i);
});
