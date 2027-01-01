// Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ORGANIZATION_ID,
  SITE_LOGO_URL,
  articleLd,
  organizationLd,
  websiteLd,
} from '../src/lib/structured-data.ts';
import { authorFor } from '../src/data/authors.ts';

test('the publisher is Aubex, with the same identity across its sites', () => {
  const org = organizationLd();
  assert.equal(org['@type'], 'Organization');
  assert.equal(org['@id'], ORGANIZATION_ID);
  assert.equal(org['@id'], 'https://registrystack.org/#organization');
  assert.equal(org.name, 'Aubex');
  assert.equal(org.legalName, 'Aubex Consulting LLC');
  assert.equal(org.url, 'https://registrystack.org/about/');
  assert.doesNotMatch(JSON.stringify(org), /github\.com|icon-512/);
});

test('the website node names the site and points at the organization', () => {
  const site = websiteLd();
  assert.equal(site['@type'], 'WebSite');
  assert.equal(site['@id'], 'https://registrystack.org/#website');
  assert.equal(site.name, 'Registry Stack');
  assert.equal(site.url, 'https://registrystack.org/');
  assert.deepEqual(site.publisher, { '@id': ORGANIZATION_ID });
});

test('the homepage links Registry Stack software to its source and publisher', () => {
  const software = websiteLd().about;
  assert.equal(software['@type'], 'SoftwareSourceCode');
  assert.equal(software['@id'], 'https://registrystack.org/#software');
  assert.equal(software.name, 'Registry Stack');
  assert.equal(software.image, SITE_LOGO_URL);
  assert.equal(SITE_LOGO_URL, 'https://registrystack.org/icon-512.png');
  assert.equal(software.codeRepository, 'https://github.com/registrystack/registry-stack');
  assert.deepEqual(software.sameAs, ['https://github.com/registrystack']);
  assert.deepEqual(software.publisher, { '@id': ORGANIZATION_ID });
});

const article = {
  headline: 'A field guide',
  description: 'What it covers.',
  url: 'https://registrystack.org/blog/a-field-guide/',
  image: 'https://registrystack.org/blog-field-notes-og.png',
  publishedAt: '2026-07-30T00:00:00.000Z',
};

test('a named author is marked up as a person with a profile link', () => {
  const ld = articleLd({ ...article, author: 'Jeremi Joslin' });
  assert.equal(ld['@type'], 'BlogPosting');
  assert.equal(ld.author['@type'], 'Person');
  assert.equal(ld.author.name, 'Jeremi Joslin');
  assert.match(ld.author.url, /^https:\/\//);
  assert.deepEqual(ld.publisher, { '@id': ORGANIZATION_ID });
});

test('an organization byline stays an organization', () => {
  const ld = articleLd({ ...article, author: 'Registry Stack' });
  assert.equal(ld.author['@type'], 'Organization');
  assert.equal(ld.author.name, 'Registry Stack');
  assert.deepEqual(ld.publisher, { '@id': ORGANIZATION_ID });
});

test('the modified date appears only when the post records one', () => {
  assert.equal(articleLd({ ...article, author: 'Registry Stack' }).dateModified, undefined);
  const updated = articleLd({ ...article, author: 'Registry Stack', updatedAt: '2026-11-05T00:00:00.000Z' });
  assert.equal(updated.dateModified, '2026-11-05T00:00:00.000Z');
});

test('an unknown author name fails instead of silently becoming the organization', () => {
  assert.throws(() => authorFor('Jeremy Joslin'), /unknown blog author/);
});

test('every person author has a short visible bio', () => {
  const person = authorFor('Jeremi Joslin');
  assert.equal(person.kind, 'person');
  assert.ok(person.bio.length > 0 && person.bio.length < 320, 'bio stays two lines or so');
  assert.ok(!person.bio.includes('—'), 'bio has no em dash');
});
