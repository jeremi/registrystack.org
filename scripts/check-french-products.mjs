import assert from 'node:assert/strict';
import { catalogue } from '../src/data/product-overview.ts';
import { quickstart } from '../src/data/quickstart.ts';
import { runs } from '../src/data/licence-example.ts';
import { checkSamples } from './check-samples.mjs';

async function checkHeader(page, main, part) {
  assert.equal(await page.locator('html').getAttribute('lang'), 'fr');
  assert.ok((await page.title()).includes(part.name), part.name);
  assert.equal(await page.locator('.language-switch').getAttribute('href'), part.href);
  const title = await main.locator('h1').innerText();
  assert.ok(title.trim(), part.name);
  const facts = main.locator('.facts');
  assert.ok((await facts.innerText()).includes(quickstart.release), part.name);
  for (const link of await facts.locator('a[hreflang="en"]').all()) {
    assert.match(await link.innerText(), /en anglais/);
  }
}

async function checkChoices(page, main, part, js) {
  for (const group of await main.locator('[data-switch]').all()) {
    const choices = group.locator('[data-choice]');
    assert.ok(await choices.count(), part.name);
    for (const button of await choices.all()) {
      assert.equal(await button.isVisible(), js);
      if (js) {
        await button.press('Enter');
        assert.equal(await button.getAttribute('aria-pressed'), 'true');
      }
      const target = await button.getAttribute('aria-controls');
      assert.ok(await page.locator('#' + target).isVisible(), part.name + ' ' + target);
    }
  }
}

// Compare both routes against the same commands and interaction targets.
export async function checkFrenchExercise(page, url, part, js) {
  const main = page.locator('main');
  const snapshot = async () => ({
    commands: await main.locator('#try-it [data-copy-text]').allTextContents(),
    targets: await main.locator('[data-choice]').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-controls'))),
  });
  const english = await snapshot();
  const heading = await main.locator('h1').innerText();
  assert.ok(english.commands.length && english.targets.length, part.name);
  await page.goto(new URL('/fr' + part.href, url).href);
  await checkHeader(page, main, part);
  assert.notEqual(await main.locator('h1').innerText(), heading, part.name);
  assert.deepEqual(await snapshot(), english, part.name);
  assert.ok(await main.locator('.facts a[href="/fr/products/#compatibility"]').isVisible());
  assert.ok(await main.locator('#try-it a[href="/fr/get-started/#launcher"]').isVisible());
  for (const id of ['walkthrough', 'try-it']) {
    const action = main.locator('.product-actions a[href="#' + id + '"]');
    assert.ok(await action.isVisible(), part.name + ' ' + id);
    if (js) await action.click();
    else await action.press('Enter');
    await page.waitForURL(new URL('/fr' + part.href + '#' + id, url).href);
    assert.ok(await main.locator('#' + id).isVisible());
  }
  for (const href of [part.tutorial, part.reference]) {
    const link = main.locator('.resources a[href="' + href + '"][hreflang="en"]').first();
    assert.match(await link.innerText(), /en anglais/);
  }
  await checkChoices(page, main, part, js);
}

export async function checkFrenchGuide(page, part, js) {
  const main = page.locator('main');
  await checkHeader(page, main, part);
  const exercise = main.locator('#product-example');
  const run = runs[part.key];
  const setup = run.products.includes('breg') ? 'install' : 'launcher';
  assert.ok(await exercise.locator('a[href="/fr/get-started/#' + setup + '"]').isVisible(), part.name);
  assert.ok((await exercise.innerText()).includes(quickstart.release), part.name);
  assert.ok(await exercise.locator('a[download][href="/examples/licence.tar.gz"]').isVisible());
  assert.equal(await exercise.locator('[data-copy-text]').textContent(), run.localCommands);
  assert.ok((await exercise.innerText()).includes(run.result));
  assert.ok(await main.locator('a[href="' + part.tutorial + '"][hreflang="en"]').first().isVisible(), part.name);
  await checkChoices(page, main, part, js);
  await checkSamples(page, 'FR ' + part.name);
  if (part.key === 'base-registry') {
    const cards = main.locator('#starter-models');
    assert.equal(await cards.locator('li').count(), 6);
    assert.equal(await cards.locator('dd.reference').count(), 12);
    await cards.locator('summary').filter({ hasText: 'suspension-lift' }).press('Enter');
    assert.ok(await cards.locator('dd.reference:visible code').filter({ hasText: 'regulatory-action' }).count());
  }
}

export async function checkFrenchDirectory(page, url, js) {
  await page.goto(new URL('/fr/products/', url).href);
  const main = page.locator('main');
  assert.equal(await main.locator('[data-map]').count(), catalogue.length);
  for (const part of catalogue) {
    const card = main.locator('#component-' + part.id);
    const target = '/fr' + part.href;
    const link = card.locator('a[href="' + target + '"]').first();
    assert.ok(await link.isVisible(), part.name);
    assert.equal(await link.getAttribute('hreflang'), null);
    assert.doesNotMatch(await link.innerText(), /en anglais/);
    assert.ok(await card.locator('a[href="' + part.tutorial + '"]').first().isVisible(), part.name);
  }
  for (const task of await main.locator('[data-task]').all()) {
    await task.locator('summary').press('Enter');
    assert.ok(await task.locator('a[href^="#component-"]').first().isVisible());
  }
  const stages = main.locator('[data-stage]');
  assert.equal(await stages.count(), 5);
  for (const stage of await stages.all()) {
    if (js) await stage.press('Enter');
    assert.ok(await main.locator('#' + await stage.getAttribute('aria-controls')).isVisible());
  }
  await checkSamples(page, 'FR Produits');
}
