import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registryStackLinks } from '../src/lib/govtech-links.ts';

test('developer links default to the public root and published operator guide', () => {
  for (const value of [undefined, '', 'https://registrystack.org', 'https://registrystack.org/']) {
    assert.deepEqual(registryStackLinks(value), {
      home: 'https://registrystack.org/', selfHosting: 'https://docs.registrystack.org/operate/',
    });
  }
});

test('an explicit loopback preview accepts only an origin and a valid port', () => {
  for (const base of ['http://127.0.0.1:43802', 'http://localhost:4321', 'http://[::1]:8080']) {
    for (const value of [base, base + '/']) {
      assert.deepEqual(registryStackLinks(value), { home: base + '/', selfHosting: base + '/self-hosting/' });
    }
  }
  for (const value of [
    'https://example.org/', 'https://registrystack.org/products/studio/', '//localhost:4321',
    'http://127.0.0.1:4321@elsewhere.example/', 'http://user@localhost:5454/',
    'http://localhost:0/', 'http://localhost:65536/', 'http://localhost:5/a/../',
    'http://localhost:89/?x', 'http://localhost:80/#', 'http://localhost.evil.example:4321/',
    'http://127.0.0.1', 'http://0.0.0.0:4001/', 'http://127.0.0.1:5432/\n',
  ]) assert.throws(() => registryStackLinks(value), /PUBLIC_REGISTRY_STACK_URL/);
});
