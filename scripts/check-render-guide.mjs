import assert from 'node:assert/strict';
import { letterCalls, letterFields } from '../src/data/render-guide.ts';

export async function checkGuide(page, js) {
  const letter = page.locator('#licence-letter');
  const image = letter.locator('img');
  if (js) await image.evaluate(img => img.decode());
  else {
    // Firefox can leave decode() pending when page scripts are disabled.
    await page.waitForLoadState('load');
    assert.ok(await image.evaluate(img => img.complete && img.naturalWidth > 0 && img.naturalHeight > 0),
      'The unsigned letter image must load without JavaScript');
  }
  assert.equal(await letter.locator('a').getAttribute('href'), await image.getAttribute('src'));
  assert.match(await letter.locator('figcaption').innerText(), /Unsigned PDF/);
  assert.ok(await image.isVisible());

  const controls = letter.locator('[data-controls]');
  assert.equal(await controls.isVisible(), js);
  assert.equal(await letter.locator('[data-pane]:visible').count(), js ? 1 : 4);
  assert.equal(await letter.locator('[data-show-for]:visible').count(), js ? 1 : 0);
  if (js) {
    assert.ok(await letter.locator('#letter-holder').isVisible());
    await letter.getByRole('button', { name: 'Holder' }).press('ArrowLeft');
  }
  for (const [index, { id, label, value }] of letterFields.entries()) {
    const pane = letter.locator('#letter-' + id);
    assert.ok(await pane.isVisible(), id);
    assert.equal(await pane.locator('dt code').innerText(), 'd.' + id);
    assert.equal((await pane.locator('dd').innerText()).trim(), value);
    if (js) {
      const button = letter.getByRole('button', { name: label, exact: true });
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
      assert.equal(await button.getAttribute('aria-controls'), 'letter-' + id);
      // Keyboard focus can scroll the page. Measure both positions in the same frame.
      const marker = letter.locator('[data-show-for="' + id + '"]');
      assert.ok(await marker.evaluate((row, y) => {
        const img = row.closest('.paper').querySelector('img');
        const picture = img.getBoundingClientRect();
        const centre = picture.top + y * picture.height / img.naturalHeight;
        const { top, bottom } = row.getBoundingClientRect();
        return top < centre && centre < bottom;
      }, [287, 324, 361, 397][index]), label);
      await button.press('ArrowRight');
    }
  }
  if (js) await letter.getByRole('button', { name: 'Holder' }).press('Enter');

  const explorer = page.locator('#api-explorer');
  assert.equal(await explorer.locator('[data-controls]').isVisible(), js);
  assert.match(await explorer.locator('.rule pre').textContent(), /Dear #d\.holder,/);
  for (const { id, label, sample } of letterCalls) {
    if (js) await explorer.getByRole('button', { name: label }).press('Enter');
    const pane = explorer.locator('#call-' + id);
    assert.ok(await pane.isVisible(), id);
    assert.equal(await explorer.locator('[data-pane]:visible').count(), js ? 1 : 2);
    assert.deepEqual(JSON.parse(await pane.locator('.request pre').textContent()), sample.request.body);
    assert.equal(await pane.locator('.response .status b').innerText(), String(sample.responses[0].status));
    assert.ok(await explorer.locator('[data-show-for="' + id + '"]').isVisible());
  }
  assert.match(await explorer.locator('#call-missing .response').innerText(), /document-generation\.data-invalid/);
  if (js) await explorer.getByRole('button', { name: 'Missing name' }).press('ArrowRight');
  assert.ok(await explorer.locator('a[href="#licence-letter"]').isVisible());
  assert.deepEqual(await page.locator('#release-preview .route').allInnerTexts(), [
    'POST /v1/render/{documentType}', 'POST /v1/seal/{documentType}',
  ]);
}
