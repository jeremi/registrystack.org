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
  assert.match(page('products/studio'), /save the changes to the product’s configuration files/);
  assert.doesNotMatch(page('products/studio'), /hand(?:\s|-)?(?:it )?over/i);
  assert.match(page('fr/products/studio'), /enregistrer les modifications dans les fichiers de configuration/);
  assert.doesNotMatch(page('fr/products/studio'), /informations de transfert|avant son transfert/);
});
