import assert from 'node:assert/strict';
import { captureRelease } from '../src/data/quickstart.ts';

export async function checkGuide(page, js) {
  const file = page.locator('#review-file');
  const requester = file.locator('[data-choice="requester"]');
  const colleague = file.locator('[data-choice="colleague"]');
  const refused = file.locator('#review-requester');
  const approved = file.locator('#review-colleague');

  assert.match(await file.innerText(), /SUR-0042[\s\S]*Amina Diallo[\s\S]*Outstanding fees paid/);
  assert.deepEqual(await file.locator('dt').allTextContents(), ['Current status', 'Proposed status']);
  assert.deepEqual(await file.locator('dd').allTextContents(), ['suspended', 'active']);
  if (js) {
    await requester.waitFor({ state: 'visible' });
    assert.equal(await requester.getAttribute('aria-pressed'), 'true');
    assert.ok(await approved.isHidden());
  } else {
    assert.ok(await file.locator('[data-controls]').isHidden());
    assert.match(await refused.innerText(), /Requester/);
    assert.match(await approved.innerText(), /Second officer/);
  }
  assert.ok(await refused.isVisible());
  assert.match(await refused.innerText(), /Claim refused[\s\S]*submitted the proposal/);
  if (js) {
    await requester.press('ArrowRight');
    assert.equal(await colleague.getAttribute('aria-pressed'), 'true');
    assert.ok(await refused.isHidden());
  }
  assert.ok(await approved.isVisible());
  assert.match(await approved.innerText(), /Approval recorded[\s\S]*suspended until the register applies/);
  if (js) {
    await page.keyboard.press('ArrowLeft');
    assert.ok(await refused.isVisible());
    assert.ok(await approved.isHidden());
  }

  const api = page.locator('#api-explorer');
  assert.ok((await api.locator('.dev-kicker').textContent()).includes(captureRelease));
  assert.equal(await api.locator('[data-controls]').isVisible(), js);
  for (const [id, route, status] of [['claim', '/claim', 403], ['decision', '/decisions', 204], ['history', '/revisions', 200]]) {
    const button = api.locator('[data-choice="' + id + '"]');
    const pane = api.locator('#call-' + id);
    if (js) {
      await button.press('Enter');
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
    }
    assert.equal(await api.locator('[data-pane]:visible').count(), js ? 1 : 3);
    assert.ok(await pane.isVisible());
    assert.ok(await pane.locator('.exchange .rule').isVisible());
    assert.ok((await pane.locator('.request > p.line').textContent()).trim().endsWith(route));
    assert.equal(await pane.locator('.response > p.line.status > b').innerText(), String(status));
    if (id === 'claim') {
      assert.match(await pane.locator('.rule pre').textContent(), /excludeInitiator: true/);
      assert.equal(await pane.locator('.request pre').count(), 0);
      assert.deepEqual(JSON.parse(await pane.locator('.response pre').textContent()), {
        code: 'review.initiator-excluded', failedCheck: 'separation-of-duties',
      });
    } else if (id === 'decision') {
      assert.equal(await pane.locator('.response pre').count(), 0);
      assert.deepEqual(JSON.parse(await pane.locator('.request pre').textContent()), {
        decision: { type: 'approve', outcome: 'approved' },
      });
    } else {
      assert.match(await pane.locator('.response pre').textContent(), /"active"[\s\S]*"suspended"/);
    }
  }

  const preview = await page.locator('#release-preview').innerText();
  assert.match(preview, /new installations only/);
  assert.match(preview, /never approves/);
  assert.match(preview, /expired[\s\S]*refuses late decisions/);
}
