import assert from 'node:assert/strict';
import { notices, submissions } from '../src/data/messaging-guide.ts';

export async function checkGuide(page, js) {
  const main = page.locator('main');
  const preview = main.locator('#notice-preview');
  const explorer = main.locator('#api-explorer');
  const choices = async (group, ids, inspect) => {
    const controls = group.locator('[data-controls]');
    assert.equal(await controls.locator('button').count(), ids.length);
    await controls.waitFor({ state: js ? 'visible' : 'hidden' });
    const button = id => controls.locator('[data-choice="' + id + '"]');
    for (const [index, id] of ids.entries()) {
      if (js && index) await button(ids[index - 1]).press('ArrowRight');
      const pane = group.locator('[data-pane="' + id + '"]');
      assert.equal(await button(id).getAttribute('aria-controls'), await pane.getAttribute('id'));
      assert.equal(await button(id).isVisible(), js);
      assert.equal(await group.locator('[data-pane]:visible').count(), js ? 1 : ids.length);
      assert.ok(await pane.isVisible(), id);
      if (js) assert.equal(await button(id).getAttribute('aria-pressed'), 'true');
      await inspect(pane, index);
    }
    if (js) {
      await button(ids.at(-1)).press('ArrowRight');
      assert.ok(await button(ids[0]).evaluate(node => document.activeElement === node));
      assert.equal(await button(ids[0]).getAttribute('aria-pressed'), 'true');
    }
  };

  assert.match(await main.locator('.product-hero').innerText(), /checks consent/);
  await choices(preview, ['en', 'fr'], async (pane, index) => {
    const { locale, subject, from, to, text } = notices[index];
    assert.equal(await pane.locator('.subject').innerText(), subject);
    assert.deepEqual(await pane.locator('dd').allInnerTexts(), [from, to]);
    assert.equal(await pane.locator('.message').getAttribute('lang'), locale);
    assert.equal(await pane.locator('.message').textContent(), text);
  });

  assert.ok(await explorer.locator('#rule-title').isVisible());
  assert.match(await explorer.locator('.rule pre').textContent(), /Hello \{\{ holder \}\}/);
  await choices(explorer, ['first', 'retry', 'changed'], async (pane, index) => {
    const { request, responses, idempotencyKey } = submissions[index];
    assert.match(await pane.locator('.request p.line').innerText(), /POST\s+\/v1\/messages/);
    assert.equal(await pane.locator('.key code').innerText(), idempotencyKey);
    assert.deepEqual(JSON.parse(await pane.locator('.request pre').textContent()), request.body);
    assert.deepEqual(JSON.parse(await pane.locator('.response pre').textContent()), responses[0].body);
    assert.equal(await pane.locator('.response .status b').innerText(), String(responses[0].status));
    assert.ok(await pane.locator('.outcome').isVisible());
  });
  const delivery = explorer.locator('.delivery');
  assert.deepEqual(await delivery.locator('dt').allInnerTexts(), ['queued', 'submitted', 'delivered']);
  assert.match(await delivery.innerText(), /provider accepted the message.*Delivery is still unconfirmed/);
  assert.match(await main.locator('#release-preview').innerText(), /new installations only/);
  assert.ok(await main.locator('#fit a[href$="/reference/apis/registry-notifications/"]').isVisible());
}
