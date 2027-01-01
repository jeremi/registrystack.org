import assert from 'node:assert/strict';
import { access, commands, stages } from '../src/data/documents-guide.ts';

export async function checkGuide(page, js) {
  const grant = page.locator('#document-grant');
  assert.match(await grant.locator('figcaption').innerText(), /simulation/i);
  await page.waitForLoadState('load');
  assert.ok(await grant.locator('img').evaluate(img => img.complete && img.naturalWidth > 0));
  assert.equal(await grant.locator('[data-controls]').isVisible(), js);
  assert.equal(await grant.locator('[data-pane]:visible').count(), js ? 1 : access.length);
  if (js) {
    assert.ok(await grant.locator('#access-active').isVisible());
    await grant.getByRole('button', { name: 'Active', exact: true }).press('ArrowLeft');
  }
  for (const { id, label, approved, original, custodian, note } of access) {
    const pane = grant.locator('#access-' + id);
    assert.ok(await pane.isVisible(), id);
    assert.deepEqual(await pane.locator('dd').allInnerTexts(),
      [approved, original, custodian].map(status => status === 200 ? '200 PDF' : '404 Not found'));
    assert.equal(await pane.locator('p').innerText(), note);
    if (js) {
      const button = grant.getByRole('button', { name: label, exact: true });
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
      assert.equal(await button.getAttribute('aria-controls'), 'access-' + id);
      await button.press('ArrowRight');
    }
  }
  if (js) await grant.getByRole('button', { name: 'Active', exact: true }).click();

  assert.deepEqual(await page.locator('#walkthrough .route').allTextContents(), stages.flatMap(step => step.routes));
  const local = page.locator('#try-it');
  assert.equal(await local.locator('[data-copy-text]').textContent(), commands);
  assert.equal(await local.locator('[data-copy]').isVisible(), js);
  const summary = local.locator('summary');
  await summary.press('Enter');
  assert.ok(await local.getByText('config.out-of-range', { exact: true }).isVisible());
  await summary.press('Enter');
}
