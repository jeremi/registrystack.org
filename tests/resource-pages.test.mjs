import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const page = name => readFileSync(new URL('../src/pages/' + name + '.astro', import.meta.url), 'utf8');

for (const [name, title] of [['security', 'Security.'], ['fr/security', 'Sécurité.']]) {
  test(name + ' opens with the threat model, release verification and private reporting', () => {
    const source = page(name);
    const opening = source.split('id="security-hero-title"')[1].split('</section>')[0];
    assert.ok(opening.startsWith('>' + title + '</h1>'));
    for (const target of ['securityDocsHref', 'releaseVerifyHref', 'securityReportHref']) {
      assert.ok(opening.includes('href={' + target + '}'), target);
    }
    assert.ok(source.includes("securityDocsHref = 'https://docs.registrystack.org/security/'"));
    assert.ok(source.includes('https://docs.registrystack.org/security/#product-security-models'));
    assert.doesNotMatch(source, /self-assessment|\/spec\/rs-sec-g\//);
  });
}

test('Studio saves configuration files and does not promise handover material', () => {
  const guide = readFileSync(new URL('../src/components/products/studio/StudioGuide.astro', import.meta.url), 'utf8');
  for (const route of ['products/studio', 'fr/products/studio']) assert.match(page(route), /<StudioGuide>/);
  assert.match(guide, /save the changes to the product’s configuration files/);
  assert.doesNotMatch(guide, /hand(?:\s|-)?(?:it )?over/i);
  assert.match(guide, /enregistrez les modifications dans les fichiers de configuration/);
  assert.doesNotMatch(guide, /informations de transfert|avant son transfert/);
});

for (const prefix of ['', 'fr/']) {
  test(prefix + 'About and FAQ connect independent evaluation to the developer guides', () => {
    const about = page(prefix + 'about');
    const faq = page(prefix + 'faq');
    for (const source of [about, faq]) {
      assert.match(source, /<Resource\b/);
      assert.doesNotMatch(source, /<SiteHeader|<main\b|<SiteFooter/);
    }
    const header = about.split('id="about-hero-title"')[1].split('</section>')[0];
    for (const path of ['community', 'self-hosting']) assert.ok(header.includes('/' + prefix + path + '/'));
    assert.match(header, /Apache-2\.0/);
    assert.ok(faq.includes('/' + prefix + 'products/#compatibility'));
    assert.ok(faq.includes('/' + prefix + 'products/flow/'));
    assert.match(faq, /Registry Coordinator/);
    assert.match(faq, /mainEntity: groups\.flatMap/);
    assert.match(faq, /href=\{[^}]*#faq-group-/);
  });
  test(prefix + 'Security identifies the version whose files readers are checking', () => {
    const security = page(prefix + 'security');
    assert.match(security, /releaseVerifyHref = guides\.verify/);
    assert.match(security, /href=\{releaseVerifyHref\}[^<]*\{quickstart\.release\}/);
  });
}
test('Community pairs the current downloads with local installation restrictions', () => {
  const community = readFileSync(new URL('../src/components/Community.astro', import.meta.url), 'utf8');
  assert.match(community, /l\('\/products\/#compatibility'\)/);
  assert.match(community, /guides\.assets[\s\S]*guides\.verify/);
});
