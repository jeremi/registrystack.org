import assert from 'node:assert/strict';
import { exchanges, excerpts, commands } from '../src/data/adapter-guide.ts';

export async function checkGuide(page, js) {
  const trace = page.locator('#adapter-trace');
  assert.match(await trace.locator('figcaption').innerText(), /simulation/i);
  assert.equal(await trace.locator('[data-controls]').isVisible(), js);
  assert.equal(await trace.locator('[data-pane]:visible').count(), js ? 1 : exchanges.length);
  for (const { id, label, route, input, output, status } of exchanges) {
    const pane = trace.locator('#exchange-' + id);
    assert.ok(await pane.isVisible(), id);
    assert.equal(await pane.locator('.route').textContent(), route);
    assert.equal(await pane.locator('.status').textContent(), String(status));
    assert.deepEqual(JSON.parse(await pane.locator('.request').textContent()), input);
    const reply = pane.locator('.reply');
    const summary = pane.locator('summary');
    if (id === 'application') {
      assert.equal(await reply.isVisible(), false);
      await summary.press('Enter');
    }
    assert.ok(await reply.isVisible(), id);
    assert.deepEqual(JSON.parse(await reply.textContent()), output);
    if (id === 'application') await summary.press('Enter');
    if (js) {
      const button = trace.getByRole('button', { name: label, exact: true });
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
      assert.equal(await button.getAttribute('aria-controls'), 'exchange-' + id);
      await button.press('ArrowRight');
    }
  }
  assert.ok(await trace.locator('#exchange-application').isVisible());

  const mapping = page.locator('#walkthrough');
  assert.equal(await mapping.locator('[data-controls]').isVisible(), js);
  assert.equal(await mapping.locator('[data-pane]:visible').count(), js ? 1 : excerpts.length);
  for (const { id, file, code } of excerpts) {
    if (js) await mapping.getByRole('button', { name: file, exact: true }).press('Enter');
    const pane = mapping.locator('#mapping-' + id);
    assert.ok(await pane.isVisible(), file);
    assert.equal(await pane.locator('pre').textContent(), code);
  }
  if (js) await mapping.getByRole('button', { name: 'pack.yaml' }).press('ArrowLeft');
  assert.ok(await mapping.locator('#mapping-project').isVisible());
  const local = page.locator('#try-it');
  assert.equal(await local.locator('[data-copy-text]').textContent(), commands);
  assert.equal(await local.locator('[data-copy]').isVisible(), js);
  assert.match(await local.innerText(), /one simulated write/i);
}
