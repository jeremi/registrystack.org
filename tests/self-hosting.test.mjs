import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const page = readFileSync(new URL('../src/components/explore/SelfHosting.astro', import.meta.url), 'utf8');
const deployment = page.split('id="deployment"')[1].split('id="handoff"')[0];
const handoff = page.split('id="handoff"')[1].split('</section>')[0];

test('operators see the fresh installation requirement before the first task in both languages', () => {
  const first = deployment.split('<ol')[0];
  for (const phrase of ['fresh installation', 'new databases', 'audit history',
    'nouvelle installation', 'nouvelles bases de données', 'journal d’audit']) {
    assert.ok(first.includes(phrase), phrase);
  }
  assert.ok(first.includes('/operate/advanced/upgrade-and-retire/#install-v0630-separately'));
  assert.doesNotMatch(handoff, /Test the release’s migration path|Testez la migration|Review the upgrade path/);
  assert.ok(handoff.includes('same release') && handoff.includes('même version'));
});

test('the Linux container instructions pair serving and operator images from one authenticated manifest', () => {
  for (const phrase of ['both digests', 'same verified release manifest', 'les deux empreintes',
    'même manifeste de version vérifié', 'registry-service-runtime', 'registry-service-tools']) {
    assert.ok(deployment.includes(phrase), phrase);
  }
  assert.ok(page.includes('/blob/${quickstart.release}/release/SERVICE-RUNTIME.md#use-a-numbered-release'));
  assert.ok(deployment.includes('href={imageGuide}'));
  const activation = deployment.split('Test and activate the package')[1];
  assert.match(activation, /bregctl verify[\s\S]*bregctl doctor[\s\S]*GET \/ready/);
});

test('the BReg runtime instructions tie the listener address to TLS and network exposure', () => {
  for (const field of ['listener.tlsTermination', 'listener.bind', 'listener.networkExposure']) {
    assert.ok(deployment.includes('<code>' + field + '</code>'), field);
  }
  assert.ok(deployment.includes('where TLS ends') && deployment.includes('où se termine la connexion TLS'));
  assert.ok(deployment.includes('/operate/breg/#write-the-runtime-configuration'));
});

test('operators can follow the licence from a local check to each optional service', () => {
  assert.match(deployment, /\/get-started\/#licence-start/);
  const optional = page.split('id="components"')[1].split('id="handoff"')[0];
  for (const service of ['casework','render','messaging','evidence-gateway']) {
    assert.ok(optional.includes('operators[' + JSON.stringify(service) + '].operations'), service);
  }
  assert.match(optional, /Registry Document Generation/);
  assert.match(optional, /Registry Notifications/);
});
