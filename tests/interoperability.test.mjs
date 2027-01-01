import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { standards, standardsCatalogue, integrations } from '../src/data/interoperability.ts';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('the homepage covers 20 in-use standards plus the documented GovStack draft profile', () => {
  const used = [
    'dcat', 'bregdcat-ap', 'cpsv-ap', 'ogc-api-records', 'openapi', 'geojson',
    'shacl', 'skos', 'json-schema', 'json-ld', 'oid4vci', 'sd-jwt-vc',
    'cccev', 'odrl', 'w3c-did', 'pades', 'pdf-a', 'pdf-ua', 'rfc-3161', 'eclipse-dsp',
  ];
  const entries = standardsCatalogue.flatMap(group => group.items);
  assert.deepEqual(entries.map(row => row.id).sort(), [...used, 'govstack-digital-registries'].sort());
  for (const { id, href, en, fr } of entries) {
    const override = {
      'govstack-digital-registries': 'configure/adapter-consultation/#reads',
      'eclipse-dsp': 'configure/discovery/#add-a-dcat-or-dsp-catalogue',
    };
    assert.equal(href, 'https://docs.registrystack.org/' + (override[id] ?? 'reference/standards/#' + id));
    assert.ok(en && fr && en !== fr, id);
  }
  assert.ok(standards.every(entry => entries.includes(entry)));
  assert.match(entries.find(item => item.id === 'w3c-did').en, /did:jwk/);
  const draft = entries.find(item => item.id === 'govstack-digital-registries');
  assert.match(draft.name, /GovStack/);
  assert.match(draft.en, /Digital Registries.*draft.*(?:lookup|search)/i);
  const dsp = entries.find(item => item.id === 'eclipse-dsp');
  assert.match(dsp.en, /2025-1.*public catalogue/i);
  assert.match(dsp.en, /experimental/i);
  assert.match(draft.fr, /Digital Registries.*projet.*recherche/i);
  assert.match(dsp.fr, /2025-1.*métadonnées.*publics.*expérimental/);
});

test('the integration examples separate reads from workflows with provider requirements', () => {
  const examples = Object.fromEntries(integrations.map(row => [row.name, row]));
  assert.equal(integrations.length, 8);
  assert.equal(examples.GovStack.group, 'read');
  assert.match(examples.GovStack.scope.en, /Digital Registries.*draft/i);
  assert.match(examples.GovStack.href, /adapter-consultation\/#reads/);
  for (const row of integrations) {
    assert.ok(row.en && row.scope.en, row.name);
    assert.ok(row.fr && row.en !== row.fr && row.scope.fr, row.name);
    assert.match(row.href, /^https:\/\/(?:docs\.registrystack\.org\/|github\.com\/registrystack\/)/);
  }
  for (const name of ['OpenSPP', 'OpenCRVS', 'DHIS2']) {
    assert.match(examples[name].href, new RegExp('/v0\\.63\\.0/products/adapter/examples/' + name.toLowerCase() + '-consultation$'));
  }
  assert.match(examples.OpenSPP.scope.en, /synthetic/i);
  assert.match(examples.OpenCRVS.en, /tracking ID/i);
  assert.match(examples.DHIS2.en, /Tracker/);
  assert.match(examples['MOSIP eSignet'].scope.en, /provider/i);
  assert.match(examples['Inji Wallet'].href, /#check-wallet-interoperability/);
  const openfn = examples.OpenFn;
  assert.match(openfn.en, /correction.*review/i);
  assert.match(openfn.scope.en, /pilot/i);
  assert.doesNotMatch(openfn.en + openfn.scope.en, /earlier|previous|older|0\.45/i);
  const mifos = examples['Mifos Payment Hub EE'];
  assert.match(mifos.en, /approved.*payment.*status/i);
  assert.match(mifos.scope.en, /provider pack/i);
  assert.match(examples.GovStack.scope.fr, /projet/i);
  assert.match(mifos.fr, /paiement.*approuvé.*statut/);
  assert.match(mifos.scope.fr, /opérateur/);
  assert.match(openfn.fr, /correction.*approbation/i);
  assert.doesNotMatch(openfn.scope.fr, /antérieur|0\.45/);
  assert.match(mifos.href, /configure\/adapter\/#typed-payment-hosting/);
});

test('the assistant guide distinguishes the two profiles, the workflow pilot and the payment provider', () => {
  const text = read('src/data/llms.txt');
  assert.match(text, /GovStack.*Digital Registries/i);
  assert.match(text, /Dataspace Protocol 2025-1/i);
  assert.match(text, /Mifos Payment Hub EE.*provider pack/i);
  assert.match(text, /OpenFn.*correction/i);
  assert.doesNotMatch(text, /earlier OpenFn|OpenFn.*(?:earlier|0\.45)/i);
});

test('the banner features the registry and dataspace profiles early without duplicate links', async () => {
  const { bannerStandards } = await import('../src/data/interoperability.ts');
  const entries = standardsCatalogue.flatMap(group => group.items);
  assert.deepEqual(bannerStandards.slice(0, 4).map(row => row.id),
    ['openapi', 'json-schema', 'govstack-digital-registries', 'eclipse-dsp']);
  assert.equal(new Set(bannerStandards).size, bannerStandards.length);
  assert.deepEqual(new Set(bannerStandards), new Set(entries));
});
