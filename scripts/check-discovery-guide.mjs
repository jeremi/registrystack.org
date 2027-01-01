import assert from 'node:assert/strict';
import { releaseSource } from '../src/data/product-overview.ts';
import { attempts, listing, local, searchPath } from '../src/data/discovery-guide.ts';

export async function checkGuide(page, js) {
  const hero = page.locator('#discovery-example');
  const exact = hero.locator('[data-choice="exact"]');
  if (js) await exact.waitFor({ state: 'visible' });
  assert.equal(await hero.locator('[data-controls]').isVisible(), js);
  for (const [index, attempt] of attempts.entries()) {
    if (js && index) await exact.press('ArrowRight');
    const pane = hero.locator('#match-' + attempt.id);
    assert.ok(await pane.isVisible());
    assert.deepEqual(JSON.parse(await pane.locator('pre').textContent()), attempt.request);
    assert.ok((await pane.innerText()).includes(index ? 'No matching rule' : 'Example Evidence'));
    if (js) assert.equal(await hero.locator('[aria-pressed=true]').getAttribute('data-choice'), attempt.id);
    assert.equal(await hero.locator('[data-pane]:visible').count(), js ? 1 : 2);
  }
  if (js) {
    await page.keyboard.press('ArrowLeft');
    assert.ok(await hero.locator('#match-exact').isVisible());
  }

  const api = page.locator('#walkthrough');
  assert.equal(await api.locator('[data-controls]').isVisible(), js);
  const resolve = api.locator('#query-resolve');
  const find = api.locator('#query-find');
  assert.ok(await resolve.isVisible());
  assert.equal(await find.isVisible(), !js);
  assert.match(await resolve.innerText(), /POST \/v1\/evidence-types\/resolve/);
  assert.deepEqual(JSON.parse(await resolve.locator('pre').textContent()), { alternatives: attempts[0].alternatives });
  if (js) await api.locator('[data-choice="find"]').press('Enter');
  assert.ok(await find.isVisible());
  assert.equal(await resolve.isVisible(), !js);
  assert.ok((await find.textContent()).includes(searchPath));
  assert.deepEqual(JSON.parse(await find.locator('pre').textContent()), listing);
  const selection = find.locator('details');
  await selection.locator('summary').press('Enter');
  assert.match(await selection.innerText(), /catalogRevision[\s\S]*mappingRevision[\s\S]*grants no access/);
  const exercise = page.locator('#try-it');
  assert.match(await exercise.innerText(), /rstack install discovery/);
  assert.ok(await exercise.locator('a[href="' + releaseSource + '"]').isVisible());
  assert.deepEqual(await exercise.locator('[data-copy-text]').allTextContents(), Object.values(local));
  assert.equal(await exercise.locator('[data-copy]:visible').count(), js ? 3 : 0);
}
