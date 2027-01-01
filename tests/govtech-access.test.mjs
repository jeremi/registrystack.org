import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { transform } from '@astrojs/compiler';
import { accessHeading, draftMailto, enquiryDefaults, enquiryTypes, formatEnquiry } from '../src/lib/govtech-draft.ts';
import { draftTemplate, govtechEnquiry } from '../src/lib/govtech-enquiry.ts';

test('requesting access explains both products and preserves the selected topic in the draft', () => {
  const { label, question, hint } = enquiryTypes.preview;
  assert.equal(label, 'Request access');
  assert.match(question + ' ' + hint, /Service Designer/);
  assert.match(question + ' ' + hint, /Service Builder/);
  assert.match(hint, /by invitation/i);
  assert.match(hint, /selected organisations and partners/i);
  assert.doesNotMatch(hint, /free|30.day|card/i);
  assert.match(hint, /fictional data only/i);

  for (const context of ['GovTech Studio', 'Service Designer', 'Service Builder']) {
    const link = new URL(govtechEnquiry(context, 'preview'), 'http://localhost');
    const defaults = enquiryDefaults(link.searchParams);
    assert.deepEqual(defaults, { type: 'preview', context });
    const text = formatEnquiry({
      ...defaults, message: 'We want to try a market permit.', name: '', organisation: '', email: '',
    });
    assert.equal(text, 'Request access / ' + context + '\n\nWe want to try a market permit.');
    const mail = new URL(draftMailto(draftTemplate(defaults.type), text));
    assert.equal(mail.searchParams.get('subject'), 'GovTech Studio | Request access');
    assert.equal(mail.searchParams.get('body').replaceAll('\r\n', '\n'), text);
  }
});

test('only recognised products can change the invitation title', () => {
  for (const product of ['Service Designer', 'Service Builder']) {
    assert.equal(accessHeading(product), 'Request access to ' + product + '.');
    assert.equal(accessHeading('  ' + product + ' '), accessHeading(product));
  }
  for (const text of ['', 'Licences and permits', 'unrelated message', 'Service Designer beta', 'constructor']) {
    assert.equal(accessHeading(text), 'Request access to GovTech Studio.');
  }
});

test('contact localises the fallback, review, validation and download without sending a message', async () => {
  const file = new URL('../src/components/govtech/Contact.astro', import.meta.url);
  const source = await readFile(file, 'utf8');
  assert.deepEqual((await transform(source, { filename: file.pathname })).diagnostics, []);
  const [page, client] = source.split('<script>');
  const fallback = page.split('id="brief-questions"')[1].split('<form')[0];
  assert.match(fallback, /Écrire à Aubex/);
  assert.match(fallback, /informations confidentielles/);
  assert.ok(page.includes('draftTemplate(type as EnquiryType, fr)'));
  for (const part of [page, client]) assert.ok(part.includes('enquiryTypesFor(fr)'));
  for (const phrase of ['Relire le brouillon', 'Rien n’a été envoyé', 'trop long', 'Télécharger le brouillon', 'Modifier le brouillon']) {
    assert.ok(page.includes(phrase), phrase);
  }
  assert.ok(client.includes("document.documentElement.lang === 'fr'"));
  assert.ok(client.includes('accessHeading(topic.value, fr)'));
  assert.match(client, /formatEnquiry\(\{[^}]+\}, fr\)/);
  assert.match(client, /Décrivez le service ou le projet/);
  assert.match(client, /adresse électronique valide/);
  assert.match(client, /govtech-brouillon\.txt/);
  assert.match(client, /govtech-project-brief\.txt/);
  assert.doesNotMatch(client, /\bfetch\(|\b(?:local|session)Storage|\.submit\(/);
});
