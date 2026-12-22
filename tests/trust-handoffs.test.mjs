import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const page = name => readFileSync(new URL('../src/pages/' + name + '.astro', import.meta.url), 'utf8');
const section = (source, id) => source.split('id="' + id + '"')[1]?.split('</section>')[0] ?? '';

test('security evidence links to the overview and product controls without promising a questionnaire', () => {
  const security = page('security');
  assert.ok(security.includes("'https://docs.registrystack.org/security/'"));
  assert.ok(security.includes('https://docs.registrystack.org/security/#product-security-models'));
  assert.ok(!/self-assessment|\/spec\/rs-sec-g\//i.test(security));
});

for (const name of ['ai/citizen-access', 'fr/ai/citizen-access']) {
  test(name + ' links to the citizen assistant section of the security model', () => {
    assert.ok(page(name).includes('https://docs.registrystack.org/security/#ai-assistants-acting-for-a-citizen'));
  });
}

test('the institutional guide offers annual support independently of pilot implementation', () => {
  const guide = page('for-institutions');
  const intro = section(guide, 'hero-title');
  const beforeEnquiry = intro.split('data-journey="service-inquiry"')[0];
  assert.match(beforeEnquiry, /GovTech Studio by Aubex/i);
  assert.match(beforeEnquiry, /paid implementation/i);
  assert.match(intro, /href="\/pricing\/#pilot"/);
  assert.match(intro, /href="\/pricing\/#support"/);
  assert.doesNotMatch(intro, /paid services start with/i);
  assert.match(section(guide, 'open-source'), /href="\/self-hosting\/"/);
});

test('a hosted test environment stays separate from production operations', () => {
  for (const route of ['pricing', 'faq']) {
    const source = page(route);
    assert.match(source, /development and test.{0,70}synthetic data only/is, route);
    assert.doesNotMatch(source, /test data or live records/i, route);
  }
  for (const route of ['pricing', 'faq', 'security']) {
    assert.match(page(route), /production hosting and operations.{0,45}separate(?:ly| quote)/i, route);
  }
});

test('the proposal defines maintenance for service-specific code separately from product support', () => {
  const pricing = page('pricing');
  const support = pricing.split('<article id="support"')[1]?.split('</article>')[0] ?? '';
  assert.match(support, /products and versions/i);
  assert.match(support, /service-specific code/i);
  assert.match(support, /proposal|agreement/i);
  assert.doesNotMatch(support, /For teams that implement and operate Registry Stack/);
});

test('the credential FAQ distinguishes the recorded result from current licence status', () => {
  const answer = page('faq').split('Can we issue verifiable credentials?')[1]?.split('"link"')[0] ?? '';
  assert.match(answer, /fresh check|check again/i);
  assert.match(answer, /expire|expiry/);
  assert.doesNotMatch(answer, /stays valid until/);
});

test('pricing offers a direct route to operating requirements and keeps the tutorials', () => {
  const pricing = page('pricing');
  assert.match(section(pricing, 'pricing-title'), /href="\/self-hosting\/"/);
  const selfService = section(pricing, 'self-service');
  assert.match(selfService, /href="\/self-hosting\/"/);
  assert.match(selfService, /href="\/examples\/#catalogue"/);
});

test('the FAQ explains release compatibility and limits written agreements to paid work', () => {
  const faq = page('faq');
  const maturity = faq.split('How mature is the software?')[1]?.split('"link"')[0] ?? '';
  assert.match(maturity, /versioned releases for self-hosting/i);
  assert.match(maturity, /same release/i);
  assert.match(maturity, /before (?:version )?1\.0/i);
  assert.match(maturity, /if you (?:buy|pay for|choose).*in writing/i);
  const support = faq.split('Do we have to buy support to use the software?')[1]?.split('How mature')[0] ?? '';
  assert.match(support, /"href": "\/self-hosting\/"/);
});

test('model access goes to the Marketplace before the optional enquiry form', () => {
  const contact = page('contact');
  const intro = section(contact, 'contact-title');
  assert.match(intro, /href="https:\/\/marketplace\.registrystack\.org\/"/);
  assert.match(intro, /request free access/i);
  assert.match(contact.split('const endpoint')[0], /Marketplace/);
  assert.ok(!contact.includes('a proposal or access to a starting configuration'));
});

test('support remains separate when the institution appoints an operator', () => {
  for (const route of ['pricing', 'for-institutions', 'faq', 'about']) {
    const text = page(route).replace(/<[^>]+>/g, '');
    assert.match(text, /(?:annual (?:technical )?support.{0,110}your (?:chosen )?operator|your (?:chosen )?operator.{0,110}annual (?:technical )?support)/is, route);
    assert.doesNotMatch(text, /if your (?:own )?team (?:builds|implements) and runs|teams that implement and operate Registry Stack themselves/i, route);
  }
});

test('the invitation and data limits are visible before the first Studio access link', () => {
  const lead = page('products/studio').split('class="hero-actions"')[0];
  assert.match(lead, /by invitation/i);
  assert.match(lead, /fictional data/i);
});
