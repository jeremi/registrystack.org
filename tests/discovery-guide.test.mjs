import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { attempts, listing, searchPath, local } from '../src/data/discovery-guide.ts';

test('only the exact jurisdiction resolves the tutorial requirement', () => {
  const [withArea, missing] = attempts;
  assert.deepEqual(missing.request, { requirementId: 'urn:example:requirement:adult-status' });
  assert.deepEqual(withArea.request, { ...missing.request, jurisdiction: 'urn:example:jurisdiction' });
  assert.deepEqual(missing.alternatives, []);
  assert.equal(withArea.alternatives.length, 1);
  assert.deepEqual(withArea.alternatives[0].evidenceTypeIds, ['urn:example:evidence-type:adult-status']);
  assert.equal(withArea.alternatives[0].mappingId, 'urn:example:mapping:adult-status');
});

test('the service query uses the resolved type, never a subject or an access token', () => {
  const url = new URL(searchPath, 'http://127.0.0.1:38080');
  assert.equal(url.pathname, '/v1/services');
  assert.deepEqual([...url.searchParams], [
    ['serviceKind', 'evidence'],
    ['evidenceType', attempts[0].alternatives[0].evidenceTypeIds[0]],
  ]);
  assert.equal(listing.serviceKind, 'evidence');
  assert.equal(listing.endpointUrl, 'https://evidence.example.org');
  assert.equal(listing.originUrl, 'http://127.0.0.1:38090/evidence.jsonld');
  assert.equal(listing.recordId, 'urn:registrystack:discovery:record:sha256:676659c10ce5cc9d353f4fd2816673c7947e612151efbbe1cc4d42372d9be9d5');
  assert.equal(listing.bindingId, 'urn:registrystack:discovery:binding:sha256:2f9ccc4629c7ea2409d986a9c0ee6e3afe6e63326ca7b1be7d9eb8c69082d96c');
});

test('the local exercise separates the publication server from the immutable index and the application', () => {
  for (const commands of Object.values(local)) {
    const parsed = spawnSync('/bin/sh', ['-n'], { input: commands, encoding: 'utf8' });
    assert.equal(parsed.status, 0, parsed.stderr);
    assert.doesNotMatch(commands, /https:\/\/evidence\.example\.org|Authorization|rstack update/);
  }
  assert.match(local.source, /tutorial\/publication_server\.py[\s\S]*--descriptions products\/discovery\/fixtures\/descriptions\/v1/);
  assert.match(local.index, /products\/discovery\/tutorial\/project/);
  assert.match(local.index, /check [\s\S]*--posture development[\s\S]*package [\s\S]*--output [\s\S]*--posture development/);
  assert.match(local.index, /DISCOVERY_PACKAGE_ROOT=[\s\S]*--runtime-config [\s\S]*--posture development/);
  assert.ok(local.query.includes(JSON.stringify(attempts[0].request)));
  assert.ok(local.query.includes(searchPath));
  assert.equal(local.query.match(/--write-out '\\n'/g)?.length, 2, 'print each JSON response on a separate line');
  assert.match(local.query, /127\.0\.0\.1:38080/);
  const page = readFileSync(new URL('../src/components/products/discovery/Guide.astro', import.meta.url), 'utf8');
  assert.match(page, /productKey="discovery"/);
  assert.match(page, /href=\{l\('\/products\/manifest\/'\)\}/);
  assert.match(page, /href=\{l\('\/products\/evidence-gateway\/'\)\}/);
  assert.match(page, /GET \/v1\/catalog/);
  assert.match(page, /catalogRevision[\s\S]*mappingRevision/);
  assert.match(page, /grants no access/);
  assert.match(page, /profile: registry-discovery-v1/);
  assert.match(page, /type alone[\s\S]*jurisdictions/);
});
