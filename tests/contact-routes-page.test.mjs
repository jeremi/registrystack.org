// Run with: node --test tests/contact-routes-page.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';

const root = new URL('../', import.meta.url);
const pagesDir = new URL('src/pages/', root);

const pageFiles = async (dir) => {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const path = join(dir.pathname, entry.name);
    if (entry.isDirectory()) return pageFiles(new URL(`file://${path}/`));
    return entry.isFile() && entry.name.endsWith('.astro') ? [path] : [];
  }));
  return nested.flat();
};

test('website enquiry prompts use contextual contact routes', async () => {
  const files = await pageFiles(pagesDir);
  const sources = new Map(await Promise.all(files.map(async (file) => [
    relative(root.pathname, file),
    await readFile(file, 'utf8'),
  ])));

  for (const [file, source] of sources) {
    if (file === 'src/pages/contact.astro' || file === 'src/pages/imprint.astro') continue;
    assert.doesNotMatch(source, /mailto:contact@registrystack\.org|\bcontactEmail\b/, `${file} bypasses the contact form`);
  }

  for (const prefix of ['', 'fr/']) {
    const file = 'src/pages/' + prefix;
    assert.match(sources.get(file + 'for-institutions.astro'), /<AdoptionGuide/);
    const contact = sources.get(file + 'contact.astro');
    assert.ok(contact.includes('/' + prefix + 'examples/#models'));
    assert.ok(contact.includes('studio.proposal'));
    for (const page of ['pricing', 'customization', 'pilot', 'ai/service-design']) {
      assert.match(sources.get(file + page + '.astro'), /<SiteMove/);
    }
  }
  assert.match(sources.get('src/pages/faq.astro'), /askQuestionHref\(\)/);
  assert.match(sources.get('src/pages/privacy.astro'), /contactHref\('privacy'/);
  assert.match(sources.get('src/pages/terms.astro'), /contactHref\('terms'/);

  for (const [file, source] of sources) {
    if (file.includes('/solutions/')) assert.match(source, /<SiteMove/, file);
  }
});

test('developers can get started, and contact, legal and security routes stay distinct', async () => {
  const [header, footer, product, imprint, security] = await Promise.all([
    readFile(new URL('src/components/SiteHeader.astro', root), 'utf8'),
    readFile(new URL('src/components/SiteFooter.astro', root), 'utf8'),
    readFile(new URL('src/layouts/Product.astro', root), 'utf8'),
    readFile(new URL('src/pages/imprint.astro', root), 'utf8'),
    readFile(new URL('src/pages/security.astro', root), 'utf8'),
  ]);

  assert.match(header, /href=\{l\('\/get-started\/'\)\}/);
  assert.doesNotMatch(header, /mailto:|contactEmail/);
  assert.match(footer, /askQuestionHref\(undefined, locale\)/);
  assert.doesNotMatch(footer, /mailto:|contactEmail/);
  assert.match(product, /href=\{product\.tutorialHref\}/);
  assert.match(product, /href=\{guide\.operations\}/);
  assert.doesNotMatch(product, /contactEmail|email/i);
  assert.match(imprint, /mailto:contact@registrystack\.org/);
  assert.match(security, /github\.com\/registrystack\/registry-stack\/security\/advisories\/new/);
  assert.doesNotMatch(security, /mailto:contact@registrystack\.org|\bcontactEmail\b/);
});
