import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = path => readFileSync(new URL('../src/' + path + '.astro', import.meta.url), 'utf8');

test('citizen services separate the assistant’s draft from the person’s submission', () => {
  for (const locale of ['', 'fr/']) {
    const citizen = source('pages/' + locale + 'ai/citizen-access');
    assert.match(citizen, /\/configure\/citizen-chat-assistant\//);
    assert.doesNotMatch(citizen, /\/configure\/breg-mcp\//);
    for (const copy of [citizen, source('pages/' + locale + 'architecture/headless')]) {
      assert.match(copy, /Registry MCP/);
      assert.match(copy, /Registry Confirmation/);
      assert.match(copy, locale ? /assistant ne peut (?:pas |ni )?(?:envoyer|déposer)/i : /assistant cannot submit/i);
    }
  }
});

test('the service examples distinguish provider acceptance, delivery and sealed copies', () => {
  const notice = source('components/products/messaging/NoticeExplorer');
  assert.match(notice, /Delivery is still unconfirmed.*SMTP/);
  assert.match(notice, /La remise reste à confirmer.*SMTP/);
  const pdf = source('components/products/render/Integration');
  assert.match(pdf, /unsigned PDF[\s\S]*Two sealed copies can differ/);
  assert.match(pdf, /PDF non signé[\s\S]*Deux exemplaires peuvent différer/);
  for (const locale of ['', 'fr/']) {
    assert.match(source('pages/' + locale + 'examples/check-a-fact'), /\/tutorials\/control-who-can-request-evidence\//);
  }
  for (const copy of [source('components/ProductServiceJourney'), source('components/RenderLicenceIllustration')]) {
    assert.match(copy, /Registry Document Generation/);
    assert.doesNotMatch(copy, /Registry (?:Render|Messaging)|render-determinism/);
  }
});

test('the licence and trademark lists use the same names as the service FAQs', () => {
  for (const path of ['pages/terms', 'pages/faq', 'pages/fr/faq']) {
    const page = source(path).replace(/\s+/g, ' ');
    const copy = path === 'pages/terms' ? page : page.split(/Installation (and compatibility|et compatibilité)/)[0];
    assert.doesNotMatch(page, /Registry (?:Render|Messaging|Scheduling)/);
    for (const name of ['Registry Document Generation', 'Registry Notifications', 'Registry Booking', 'Registry Flow']) {
      assert.equal(copy.split(name).length - 1, path === 'pages/terms' ? 2 : 1, path + ' ' + name);
    }
    assert.doesNotMatch(copy, /Registry Coordinator/);
  }
});
