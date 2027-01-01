import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { guides, quickstart } from '../src/data/quickstart.ts';
import { govTechLinks } from '../src/data/govtech.ts';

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

for (const locale of ['en', 'fr']) {
  const prefix = locale === 'fr' ? 'fr/' : '';
  const studio = govTechLinks(locale);

  test(prefix + 'About retains the maintainer, the independent paths and one route for paid services', () => {
    const about = page(prefix + 'about');
    for (const text of ['Aubex Consulting LLC', 'teamRecordFull', 'OpenSPP', 'ACN', 'SP-DCI', 'GovStack', 'Apache-2.0', 'Service Builder']) {
      assert.ok(about.includes(text), text);
    }
    for (const path of ['community', 'self-hosting', 'for-institutions']) {
      assert.ok(about.includes('/' + prefix + path + '/'), path);
    }
    assert.match(about, /href=\{studio\.services\}/);
    assert.doesNotMatch(about, /describeServiceHref|\/pricing\/|\/ai\/service-design\/|service-inquiry/);
  });

  test(prefix + 'FAQ links technical tasks directly and keeps structured answers in sync', () => {
    const faq = page(prefix + 'faq');
    assert.doesNotMatch(faq, /describeServiceHref|\/(?:solutions|pricing|customization|pilot)\//);
    const data = faq.slice(faq.indexOf('const groups ='), faq.indexOf('\n---\n', faq.indexOf('const groups =')));
    const { groups, faqSchema } = runInNewContext(data + '\n;({ groups, faqSchema })', { guides, quickstart, studio });
    const items = groups.flatMap(group => group.items);
    assert.equal(faqSchema.mainEntity.length, items.length);
    for (const [index, item] of items.entries()) {
      assert.equal(faqSchema.mainEntity[index].name, item.q);
      assert.equal(faqSchema.mainEntity[index].acceptedAnswer.text, item.a);
      if (item.link.href.startsWith('https://docs.') && prefix) assert.equal(item.link.lang, 'en');
    }
    assert.match(faq, /JSON\.stringify\(faqSchema\)/);
    assert.match(faq, /<summary>\{item.q\}<\/summary>[\s\S]*<p>\{item.a\}<\/p>/);
    const links = items.map(item => item.link.href);
    for (const path of ['examples/#models', 'examples/review-changes/', 'examples/check-a-fact/', 'examples/verifiable-credentials/', 'self-hosting/', 'for-institutions/']) {
      assert.ok(links.includes('/' + prefix + path), path);
    }
    assert.equal(links.filter(link => link === studio.pricing).length, 1);
    assert.ok(links.includes('https://marketplace.registrystack.org/'));
  });
}

test('the credential FAQ distinguishes the recorded result from current licence status', () => {
  const answer = page('faq').split('Can we issue verifiable credentials?')[1]?.split('"link"')[0] ?? '';
  assert.match(answer, /fresh check|check again/i);
  assert.match(answer, /expire|expiry/);
  assert.doesNotMatch(answer, /stays valid until/);
});

test('the FAQ explains compatibility and separates paid support from self-hosting', () => {
  const faq = page('faq');
  const maturity = faq.split('How mature is the software?')[1]?.split('"link"')[0] ?? '';
  assert.match(maturity, /versioned releases for self-hosting/i);
  assert.match(maturity, /same release/i);
  assert.match(maturity, /before (?:version )?1\.0/i);
  assert.doesNotMatch(maturity, /proposal|paid services/i);
  const support = faq.split('Do we have to buy support to use the software?')[1]?.split('How mature')[0] ?? '';
  assert.match(support, /"href": "\/self-hosting\/"/);
});

test('model access goes to the Marketplace before the optional enquiry form', () => {
  const contact = page('contact');
  const intro = section(contact, 'contact-title');
  assert.ok(intro.includes('href="/examples/#models"'));
  const french = section(page('fr/contact'), 'contact-title');
  assert.ok(french.includes('href="/fr/examples/#models"'));
  for (const copy of [intro, french]) assert.ok(copy.includes('href={studio.proposal}'));
  assert.match(intro, /request free access/i);
  assert.match(contact.split('const endpoint')[0], /Marketplace/);
  assert.ok(!contact.includes('a proposal or access to a starting configuration'));
});

test('paid support remains optional for a chosen operator and test hosting excludes real data', () => {
  const faq = page('faq');
  assert.match(faq, /annual (?:technical )?support.{0,110}your (?:chosen )?operator/is);
  assert.match(faq, /development and test.{0,70}synthetic data only/is);
  assert.doesNotMatch(faq, /test data or live records/i);
  assert.match(faq, /production hosting and operations.{0,45}separate(?:ly| quote)/i);
  assert.match(page('fr/faq'), /assistance technique annuelle.{0,140}opérateur de votre choix/is);
  assert.match(page('fr/faq'), /environnement de développement et de test.{0,60}données fictives/is);
});

test('the invitation and data limits are visible before the first Studio access link', () => {
  const guide = readFileSync(new URL('../src/components/products/studio/StudioGuide.astro', import.meta.url), 'utf8');
  const lead = guide.split('class="hero-actions"')[0];
  assert.match(lead, /by invitation/i);
  assert.match(lead, /fictional data/i);
  assert.match(lead, /sur invitation/i);
  assert.match(lead, /données fictives/i);
});
