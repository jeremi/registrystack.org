import assert from 'node:assert/strict';
import { catalogue, tasks } from '../src/data/product-overview.ts';
import { flowPreview } from '../src/data/home-rules.ts';
import { checkSamples } from './check-samples.mjs';

export async function checkProducts(page, url, js) {
  await page.goto(new URL('/products/', url).href);
  const main = page.locator('main');
  assert.match(await main.locator('h1').innerText(), /Build your service\.\s*One component at a time\./);
  assert.doesNotMatch(await main.innerText(), /Coordinator|Registry Scheduling|Registry Messaging|Registry Render/);
  const index = JSON.parse(await page.locator('#site-search').getAttribute('data-index'));
  for (const part of catalogue) {
    assert.equal(index.find(entry => entry.label === 'Tutorial · ' + part.name)?.href, part.tutorial, part.name);
    assert.equal(index.find(entry => entry.label === part.name)?.href, '/products/#component-' + part.id, part.name);
  }
  assert.ok(await main.locator('.intro a[href="#tasks"]').isVisible(), 'Choose a task straight from the introduction');
  assert.ok(await main.locator('#tasks a[href="#connections"]').isVisible(), 'Open the full directory');
  assert.ok(await main.locator('#component-flow a[href="#evaluation"]').isVisible(), 'Try the Flow preview from the card');
  assert.equal(await main.locator('[data-map]').count(), 11);
  assert.equal(await main.locator('#connections article').count(), 11);
  const adapter = main.locator('#component-adapter .links a');
  assert.deepEqual(await adapter.evaluateAll(links => links.map(link => new URL(link.href).pathname)), [
    '/products/adapter/', '/configure/adapter/', '/reference/adapter-effective-contract/',
  ]);
  for (const item of catalogue) {
    const card = main.locator('#component-' + item.id);
    assert.ok(await card.isVisible(), item.name);
    const link = main.locator('[data-map="' + item.id + '"]');
    assert.equal(await link.getAttribute('href'), '#component-' + item.id);
    assert.ok(await link.locator('svg.product-glyph path').count(), item.name);
    assert.equal(await card.locator('h3').innerText(), item.name);
    for (const href of [item.tutorial, item.reference, item.href]) {
      assert.ok(await card.locator('a[href="' + href + '"]').first().isVisible(), item.name + ' ' + href);
    }
  }
  await main.locator('[data-map=booking]').click();
  assert.equal(new URL(page.url()).hash, '#component-booking');
  for (const task of tasks) {
    const row = main.locator('[data-task="' + task.id + '"]');
    await row.locator('summary').focus();
    await page.keyboard.press('Enter');
    assert.ok(await row.locator('a[href="' + task.components[0].tutorial + '"]').isVisible(), task.id);
    for (const part of task.components) {
      assert.ok(await row.locator('a[href="#component-' + part.id + '"]').isVisible());
    }
    if (js) {
      await page.waitForFunction(id => document.querySelector('[data-map="' + id + '"][data-highlighted]'), task.components[0].id);
      assert.deepEqual(await main.locator('[data-map][data-highlighted]').evaluateAll(links => links.map(a => a.dataset.map)), task.components.map(item => item.id));
    }
  }
  const trace = main.locator('#service-example');
  const stages = ['request', 'review', 'register', 'verify', 'notify'];
  if (js) await trace.locator('[data-stage=request]').focus();
  for (const id of stages) {
    const panel = trace.locator('[data-stage-panel=' + id + ']');
    assert.ok(await panel.isVisible(), id);
    assert.equal(await trace.locator('[data-stage-panel]:visible').count(), js ? 1 : stages.length);
    assert.ok(await panel.locator('.exchange .request').first().isVisible());
    for (const link of await panel.locator('.call > a').all()) assert.ok(await link.isVisible());
    if (id === 'verify') {
      assert.equal(await panel.locator('[data-check-panel=before] code').innerText(), 'false');
      if (js) await panel.locator('button[data-check=after]').click();
      assert.ok(await panel.locator('[data-check-panel=after]').isVisible());
      assert.equal(await panel.locator('[data-check-panel=after] code').innerText(), 'true');
    }
    if (js && id !== 'notify') await trace.locator('[data-stage=' + id + ']').press('ArrowDown');
  }
  assert.match(await trace.locator('[data-stage-panel=notify]').innerText(), /202/);
  const guides = await trace.locator('.call > a').evaluateAll(links => links.map(a => a.getAttribute('href')));
  assert.deepEqual(new Set(guides), new Set(['/products/base-registry/', '/products/evidence-gateway/', '/products/casework/', '/products/render/', '/products/messaging/']));
  assert.ok(await trace.locator('.practice a[download][href="/examples/licence.tar.gz"]').isVisible());
  assert.ok(await trace.locator('a[href="/get-started/"]').isVisible());
  await checkSamples(page, 'product overview');
  const flow = main.locator('#evaluation');
  assert.equal(await flow.locator('[data-copy-text]').textContent(), flowPreview.command);
  if (js) {
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
      configurable: true, value: { writeText: async value => { window.copiedCommand = value; } },
    }));
    await flow.locator('[data-copy]').click();
    assert.equal(await page.evaluate(() => window.copiedCommand), flowPreview.command);
    await page.evaluate(() => Reflect.deleteProperty(navigator, 'clipboard'));
    await flow.locator('[data-flow-choice=approved]').press('ArrowRight');
    assert.ok(await flow.locator('[data-flow-result=declined]').isVisible());
  }
  for (const choice of ['approved', 'declined']) {
    if (js) await flow.locator('[data-flow-choice=' + choice + ']').click();
    assert.ok(await flow.locator('[data-flow-result=' + choice + ']').isVisible());
    assert.equal(await flow.locator('[data-flow-result]:visible').count(), js ? 1 : 2);
  }
  const tools = await main.locator('#applications').innerText();
  assert.match(tools, /Node\.js or Python/);
  assert.match(tools, /200.*403/);
  assert.match(tools, /your own app server/);
  assert.match(tools, /commercial.*invitation/);
  for (const href of ['/clients/', '/ai/#brief', '/products/studio/', '/self-hosting/', 'https://ui.registrystack.org/gallery/']) {
    assert.ok(await main.locator('a[href="' + href + '"]').first().isVisible(), href);
  }
  await main.locator('.compatibility summary').click();
  assert.match(await main.locator('.compatibility').innerText(), /no migration to Flow/i);
  for (const prefix of ['/fr', '']) {
    await page.goto(new URL(prefix + '/get-started/', url).href);
    const versionLink = page.locator('#install a[href="#version"]:visible');
    assert.equal(await versionLink.count(), 1);
    await versionLink.click();
    await page.waitForURL(new URL(prefix + '/get-started/#version', url).href);
    await page.locator('#version').waitFor({ state: 'visible' });
    for (const flag of ['--install-root', '--bin-dir']) {
      assert.ok((await page.locator('#version').innerText()).includes(flag));
    }
    // Follow the link by keyboard during smooth scrolling, and by pointer in reduced motion.
    const compatibility = page.locator('#install a[href$="/products/#compatibility"]');
    if (js) await compatibility.click();
    else await compatibility.press('Enter');
    await page.waitForURL(new URL(prefix + '/products/#compatibility', url).href);
    await page.locator('#compatibility').waitFor({ state: 'visible' });
    assert.match(await page.locator('#compatibility').innerText(), /new databases|nouvelles bases de données/);
  }
}
