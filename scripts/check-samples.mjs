import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { people } from '../src/data/licence-example.ts';

// Compare what a reader sees in each code sample with the example file it
// came from. The unit test checks the data. This checks the finished page.
const subset = (part, whole, at) => {
  if (part && typeof part === 'object') {
    assert.ok(whole && typeof whole === 'object', at);
    if (Array.isArray(part)) assert.equal(part.length, whole.length, at);
    for (const [key, value] of Object.entries(part)) subset(value, whole[key], at + '/' + key);
  } else assert.equal(part, whole, at);
};

export async function checkSamples(page, name) {
  assert.equal(await page.locator('.exchange :is(button, input, [role=tab], [role=tablist])').count(), 0, name);
  const parts = page.locator('.exchange [data-from]');
  assert.ok(await parts.count(), name + ' has no samples');
  for (const part of await parts.all()) {
    assert.ok(await part.isVisible(), name);
    const { source, decoded, kind, line, key, bar, code, cut } = await part.evaluate(node => ({
      source: node.dataset.from,
      decoded: 'decoded' in node.dataset,
      kind: ['rule', 'request', 'response'].find(value => node.classList.contains(value)),
      line: node.querySelector('.line:not(.key)')?.textContent.replace(/\s+/g, ' ').trim(),
      key: node.querySelector('.key')?.textContent.trim(),
      bar: node.querySelector('.label')?.textContent,
      code: node.querySelector('pre')?.textContent,
      cut: Boolean(node.querySelector('.cut')),
    }));
    const file = readFileSync(source, 'utf8');
    if (kind === 'rule') {
      const flat = value => value.split('\n').map(row => row.trim()).join('\n');
      assert.ok(flat(file).includes(flat(code)), name + ' ' + source);
      continue;
    }
    const saved = JSON.parse(file);
    const whole = decoded ? saved.decodedPayload : saved[kind].body;
    if (kind === 'request') {
      assert.equal(line, saved.request.method + ' ' + saved.request.path, name);
      assert.equal(key, saved.request.idempotencyKey && 'Idempotency-Key: ' + saved.request.idempotencyKey, name + ' key');
      assert.equal(bar, 'Request from ' + people[saved.as], name + ' ' + source);
    }
    else assert.ok(line.startsWith(String(saved.response.status)), name + ' ' + line);
    if (code) subset(JSON.parse(code), whole, name + ' ' + source);
    else assert.equal(whole, null, name + ' ' + source + ' hides a body');
    assert.equal(cut, code ? JSON.stringify(JSON.parse(code)) !== JSON.stringify(whole) : false, name + ' ' + source + ' label');
  }
}
