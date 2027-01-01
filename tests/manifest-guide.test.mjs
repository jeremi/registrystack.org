import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { files, validation, publish } from '../src/data/manifest-guide.ts';

test('the public service and its verification API share one identifier across the two catalogues', () => {
  const [service, api] = files;
  assert.equal(service.name, 'cpsv-ap.jsonld');
  assert.equal(service.fields['@type'], 'cpsv:PublicService');
  assert.equal(service.fields['dcterms:title'], 'Health-linked child support eligibility review');
  assert.equal(api.name, 'dcat.jsonld');
  assert.equal(api.fields['@type'], 'dcat:DataService');
  assert.equal(api.fields['@id'], 'https://health.example.gov/data-services/coverage-verification');
  assert.deepEqual(service.fields['registry_manifest:usesDataService'], [{ '@id': api.fields['@id'] }]);
  assert.equal(api.fields['dcat:endpointURL'], 'https://health.example.gov/api/coverage/verify');
  assert.equal(api.fields['dcterms:title'], 'Health coverage verification API');
  assert.ok(!('dcat:endpointURL' in service.fields));
});

test('the refusal and the accepted excerpt differ only by the missing URL scheme', () => {
  const [before, after] = validation;
  assert.equal(before.source.replace('baseUrl: ', 'baseUrl: https://'), after.source);
  assert.match(after.source, /kind: ManifestMetadata\ncatalog:\n  id: health-linked-child-support\n  baseUrl: https:\/\/child-support.example.gov$/);
  assert.equal(before.exit, 1);
  assert.match(before.result, /manifest.metadata.invalid-url[\s\S]*\/catalog\/baseUrl/);
  assert.equal(after.exit, 0);
  assert.match(after.result, /0 errors, 0 warnings in 1 file/);
});

test('the offline exercise stages a fresh directory, checks DCAT and compares published metadata with the preview', () => {
  const parsed = spawnSync('/bin/sh', ['-n'], { input: publish, encoding: 'utf8' });
  assert.equal(parsed.status, 0, parsed.stderr);
  assert.match(publish, /products\/manifest\/fixtures\/cpsv-ap\/health-linked-child-support.metadata.yaml/);
  assert.match(publish, /mktemp -d/);
  assert.match(publish, /validate "\$fixture"[\s\S]*render "\$fixture" --artifact-format dcat/);
  assert.match(publish, /publish "\$fixture"[\s\S]*--output "\$site\/metadata" --site-root "\$site"/);
  assert.match(publish, /validate-dcat "\$site\/metadata\/dcat.jsonld"[\s\S]*--document-url https:\/\/child-support.example.gov\/metadata\/dcat.jsonld/);
  assert.ok(publish.includes("jq -se '.[0] == .[1]'"));
  assert.doesNotMatch(publish, /curl|rstack update/);
  const page = readFileSync(new URL('../src/components/products/manifest/Guide.astro', import.meta.url), 'utf8');
  assert.match(page, /productKey="manifest"/);
  assert.match(page, /href=\{l\('\/products\/discovery\/'\)\}/);
  assert.match(page, /application\/ld\+json/);
  assert.match(page, /copy of (?:your|the) (?:original )?YAML/);
});
