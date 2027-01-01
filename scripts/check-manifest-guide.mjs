import assert from 'node:assert/strict';
import { files, validation, publish } from '../src/data/manifest-guide.ts';

export async function checkGuide(page, js) {
  const bundle = page.locator('#manifest-bundle');
  const first = bundle.locator('[data-choice="review"]');
  if (js) await first.waitFor({ state: 'visible' });
  assert.equal(await bundle.locator('[data-controls]').isVisible(), js);
  for (const [index, file] of files.entries()) {
    if (js && index) await first.press('ArrowRight');
    const pane = bundle.locator('#file-' + file.id);
    assert.ok(await pane.isVisible());
    assert.match(await pane.innerText(), new RegExp(file.name));
    assert.deepEqual(JSON.parse(await pane.locator('pre').textContent()), file.fields);
    if (js) assert.equal(await bundle.locator('[aria-pressed=true]').getAttribute('data-choice'), file.id);
    assert.equal(await bundle.locator('[data-pane]:visible').count(), js ? 1 : files.length);
  }
  if (js) {
    await page.keyboard.press('ArrowLeft');
    assert.ok(await bundle.locator('#file-review').isVisible());
  }

  const check = page.locator('#walkthrough');
  assert.equal(await check.locator('[data-controls]').isVisible(), js);
  for (const option of validation) {
    if (js) await check.locator('[data-choice="' + option.id + '"]').press('Enter');
    const part = check.locator('#validation-' + option.id);
    assert.ok(await part.isVisible());
    assert.equal(await part.locator('pre').textContent(), option.source);
    assert.ok((await part.innerText()).includes(option.result));
    assert.equal(await check.locator('[data-pane]:visible').count(), js ? 1 : 2);
  }

  const exercise = page.locator('#try-it');
  assert.equal(await exercise.locator('[data-copy-text]').textContent(), publish);
  assert.equal(await exercise.locator('[data-copy]').isVisible(), js);
  assert.match(await exercise.innerText(), /services: 1[\s\S]*datasets: 2[\s\S]*true/);
}
