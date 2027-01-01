import assert from 'node:assert/strict';
import { permitRuns, earlyEndings, approvalInputs, permitCommands } from '../src/data/flow-guide.ts';

export async function checkGuide(page, js) {
  const permit = page.locator('#permit-path');
  assert.match(await permit.locator('figcaption').innerText(), /Simulation/);
  assert.equal(await permit.locator('[data-controls]').isVisible(), js);
  for (const { id, file, review, issue, end } of permitRuns) {
    const pane = permit.locator('#permit-' + id);
    assert.ok(await pane.isVisible(), file);
    assert.equal(await permit.locator('[data-pane]:visible').count(), js ? 1 : permitRuns.length);
    assert.deepEqual(await pane.locator('li code').allTextContents(), [review, issue ?? 'No request']);
    assert.equal(await pane.locator('samp').textContent(), end);
    if (js) {
      const current = permit.locator('[aria-pressed=true]');
      assert.equal(await current.getAttribute('aria-controls'), 'permit-' + id);
      await current.press('ArrowRight');
    }
  }
  assert.ok(await permit.locator('#permit-approved').isVisible());

  const mapping = page.locator('#proof-map');
  assert.equal(await mapping.locator('[data-controls]').isVisible(), js);
  for (const { id, label, from, error } of approvalInputs) {
    if (js) await mapping.getByRole('button', { name: label, exact: true }).press('Enter');
    const pane = mapping.locator('#proof-' + id);
    assert.ok(await pane.isVisible());
    assert.equal(await mapping.locator('[data-pane]:visible').count(), js ? 1 : 2);
    assert.equal(await pane.locator('pre').textContent(),
      '<flow:input name="application" from="read.application"/>\n<flow:input name="approval" from="' + from + '"/>');
    assert.equal(await pane.locator('.finding strong').textContent(),
      error ? error + ' at /issue/approval' : 'Approval source accepted');
  }
  if (js) await page.keyboard.press('ArrowLeft');
  assert.ok(await mapping.locator('#proof-application').isVisible());

  const exercise = page.locator('#try-it');
  assert.equal(await exercise.locator('[data-copy]').isVisible(), js);
  assert.equal(await exercise.locator('[data-copy-text]').textContent(), permitCommands);
  assert.deepEqual(await exercise.locator('dd').allTextContents(), [...permitRuns, ...earlyEndings].map(run => run.end));
}
