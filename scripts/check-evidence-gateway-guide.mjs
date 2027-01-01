import assert from 'node:assert/strict';
import { answers } from '../src/data/evidence-gateway-guide.ts';

export async function checkGuide(page, js) {
  const check = page.locator('#licence-check');
  const preview = page.locator('#release-preview');
  assert.match(await check.locator('h2').innerText(), /Is licence SUR-0042 active\?/);

  // The static document shows every outcome. With scripts, the arrow keys
  // move both focus and the selected answer, including across the last item.
  async function compare(section, ids, inspect) {
    const controls = section.locator('[data-controls]');
    if (js) await controls.waitFor({ state: 'visible' });
    else assert.equal(await controls.isVisible(), false);
    assert.equal(await section.locator('[data-pane]:visible').count(), js ? 1 : ids.length);
    const button = id => controls.locator('[data-choice="' + id + '"]');
    for (const [index, id] of ids.entries()) {
      if (js && index) {
        await button(ids[index - 1]).press('ArrowRight');
        assert.equal(await section.locator('button:focus').getAttribute('data-choice'), id);
      }
      const pane = section.locator('[data-pane="' + id + '"]');
      assert.equal(await button(id).getAttribute('aria-controls'), await pane.getAttribute('id'));
      if (js) {
        assert.equal(await button(id).getAttribute('aria-pressed'), 'true');
        assert.equal(await controls.locator('[aria-pressed=true]').count(), 1);
        assert.equal(await section.locator('[data-pane]:visible').count(), 1);
      }
      assert.ok(await pane.isVisible(), id);
      await inspect(pane, id);
    }
    if (js) {
      await button(ids.at(-1)).press('ArrowRight');
      assert.equal(await button(ids[0]).getAttribute('aria-pressed'), 'true');
    }
  }

  await compare(check, ['before', 'after', 'timeout'], async (pane, id) => {
    const text = await pane.innerText();
    if (id === 'timeout') {
      assert.match(text, /No signed answer/);
      assert.match(text, /source\.unavailable/);
      assert.match(text, /Illustrated test case · HTTP 503/);
      assert.doesNotMatch(text, /true|false|Expires/);
      assert.equal(await pane.locator('time').count(), 0);
      return;
    }
    const answer = answers.find(item => item.id === id);
    assert.equal(await pane.locator('.value').innerText(), answer.value ? 'Yes' : 'No');
    assert.ok(text.includes('Recorded response · HTTP 200 · ' + answer.value));
    const date = new Date(answer.issuedAt).toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
    assert.equal(await pane.locator('.date').innerText(), date + ' · UTC');
    const times = [answer.observedAt, answer.issuedAt, answer.validUntil];
    assert.deepEqual(await pane.locator('time').allInnerTexts(), times.map(time => time.slice(11, 19)));
    for (const [i, time] of times.entries()) {
      assert.equal(await pane.locator('time').nth(i).getAttribute('datetime'), time);
    }
    assert.doesNotMatch(text, /Amina|Diallo|SUR-0042/);
  });

  await compare(preview, ['region', 'age'], async (pane, id) => {
    assert.equal(await pane.locator('samp').innerText(), id === 'region' ? 'north' : '403 evidence.denied');
    if (id === 'age') assert.doesNotMatch(await pane.innerText(), /north/);
  });
  assert.match(await page.locator('#api-explorer .request').innerText(), /POST\s+\/v1\/evidence/);
  assert.ok(await page.locator('#fit a[href="/examples/#midnight"]').isVisible());
}
