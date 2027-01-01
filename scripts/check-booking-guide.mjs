import assert from 'node:assert/strict';
import { counterScenarios, bookingCalls, bookingCommands } from '../src/data/booking-guide.ts';

export async function checkGuide(page, js) {
  const counter = page.locator('#counter');
  assert.match(await counter.locator('figcaption').innerText(), /Simulation/);
  assert.equal(await counter.locator('[data-controls]').isVisible(), js);
  for (const { id, allocations } of counterScenarios) {
    const pane = counter.locator('#counter-' + id);
    assert.ok(await pane.isVisible());
    assert.equal(await counter.locator('[data-pane]:visible').count(), js ? 1 : 2);
    assert.deepEqual(await pane.locator('dd code').allTextContents(), allocations);
    if (js) {
      const current = counter.locator('[aria-pressed=true]');
      assert.equal(await current.getAttribute('aria-controls'), 'counter-' + id);
      await current.press('ArrowRight');
    } else {
      assert.ok(await pane.locator('.status').isVisible());
    }
  }
  assert.ok(await counter.locator('#counter-both').isVisible());

  const api = page.locator('#walkthrough');
  assert.equal(await api.locator('[data-controls]').isVisible(), js);
  for (const { id, label, route, permission, request, result } of bookingCalls) {
    if (js) await api.getByRole('button', { name: label, exact: true }).press('Enter');
    const pane = api.locator('#booking-' + id);
    assert.ok(await pane.isVisible(), id);
    assert.equal(await api.locator('[data-pane]:visible').count(), js ? 1 : bookingCalls.length);
    assert.equal(await pane.locator('.route').textContent(), route);
    assert.equal(await pane.locator('.permission code').textContent(), permission);
    assert.equal(await pane.locator('.call p').textContent(), result);
    if (request) assert.equal(await pane.locator('pre').textContent(), request);
    else assert.equal(await pane.locator('pre').count(), 0);
  }
  if (js) await page.keyboard.press('ArrowLeft');
  assert.ok(await api.locator('#booking-confirm').isVisible());

  const exercise = page.locator('#try-it');
  assert.equal(await exercise.locator('[data-copy]:visible').count(), js ? 2 : 0);
  assert.equal(await exercise.locator('[data-copy-text]').last().textContent(), bookingCommands);
  assert.match(await exercise.innerText(), /available: false[\s\S]*exit code 1[\s\S]*capacity\.exhausted[\s\S]*offline-synthetic/);
}
