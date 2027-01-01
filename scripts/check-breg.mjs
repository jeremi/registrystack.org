import assert from 'node:assert/strict';
import { quickstart } from '../src/data/quickstart.ts';

export async function checkBreg(page, js) {
  const main = page.locator('main');
  assert.match(await main.locator('h1').innerText(), /Build a register\.\s*Decide who can change it\./);
  assert.match(await main.locator('.product-hero').innerText(), /PostgreSQL/);
  const checkChoice = async (container, id) => {
    const control = container.locator('[data-choice="' + id + '"]');
    if (js) {
      await control.press('Enter');
      assert.equal(await control.getAttribute('aria-pressed'), 'true');
      assert.equal(await container.locator('[data-pane]:visible').count(), 1);
    } else assert.equal(await control.isVisible(), false);
    const pane = container.locator('[data-pane="' + id + '"]');
    assert.ok(await pane.isVisible(), id);
    return pane;
  };
  const licence = main.locator('#licence-record');
  const glyph = await licence.locator('figcaption svg').boundingBox();
  assert.ok(glyph && glyph.width <= 38, 'compact record icon');
  for (const [id,status] of [['1','suspended'],['2','active']]) {
    const pane = await checkChoice(licence,id);
    const text = await pane.innerText();
    for (const value of ['SUR-0042','Amina Diallo','Surveyor',status]) assert.ok(text.toLowerCase().includes(value.toLowerCase()),value);
  }
  const explorer = main.locator('#api-explorer');
  if (js) await explorer.locator('[data-choice=records]').focus();
  for (const id of ['records','permissions','validation','actions','proposals','history']) {
    const pane = await checkChoice(explorer,id);
    assert.ok(await pane.locator('.rule').isVisible(),id);
    const folder = ['records','permissions','validation'].includes(id) ? 'first-step/' : 'licence-register/registry/';
    assert.equal(await pane.locator('.rule .name').innerText(), folder + 'registry.yaml');
    if (id === 'permissions' || id === 'validation') {
      const expected = id === 'permissions' ? [['clerk','403'],['officer','409']] : [['pending','Rejected'],['active','Allowed'],['suspended','Allowed']];
      for (const [value,result] of expected) {
        await pane.locator('label').filter({ has: page.locator('input[value="' + value + '"]') }).click();
        assert.equal(await pane.locator('[data-result]:visible').count(),1);
        assert.ok((await pane.locator('[data-result]:visible').innerText()).includes(result), value);
      }
    }
    if (id === 'actions') assert.match(await pane.innerText(),/POST\s+\/v1\/actions\/reinstate-licence\/proposals/);
    if (id === 'proposals') assert.match(await pane.innerText(),/draft/);
    if (id === 'history') assert.match(await pane.innerText(),/active[\s\S]*suspended/);
  }
  if (js) {
    await explorer.locator('[data-choice=history]').press('ArrowRight');
    assert.ok(await explorer.locator('[data-pane=records]').isVisible());
  }
  const api = explorer.locator('a[href$="/reference/breg-api/"]');
  assert.equal(await api.getAttribute('href'), 'https://docs.registrystack.org/v/' + quickstart.release.slice(1) + '/reference/breg-api/');
  assert.ok((await api.innerText()).includes(quickstart.release));
  assert.match(await main.locator('#fit a[href$="/tutorials/first-breg/"]').innerText(), /access by district/i);
  const exercise = main.locator('#policy-demo');
  for (const [id,status,outcome] of [['removed','200','failed'],['required','409','passed']]) {
    const pane = await checkChoice(exercise,id);
    const text = await pane.innerText();
    assert.ok(text.includes(status) && text.includes('Journey first-licence ' + outcome), text);
  }
  assert.ok((await main.locator('#product-example').innerText()).includes(quickstart.release));
  const project = main.locator('#product-example');
  assert.ok(await project.locator('a[download][href="/examples/licence.tar.gz"]').isVisible());
  assert.match(await project.locator('[data-copy-text]').textContent(), /^tar -xzf licence\.tar\.gz &&/);
  const preview = main.locator('#breg-preview');
  assert.match(await preview.innerText(),/0\.63/);
  for (const id of ['national-id','passport']) {
    const pane = await checkChoice(preview,id);
    if (id === 'national-id') assert.match(await pane.innerText(),/birth certificate/i);
  }
  await checkStarterCards(main.locator('#starter-models'));
  for(const href of ['/products/casework/','/products/evidence-gateway/','/products/#service-example','/clients/','/self-hosting/','/ai/#brief','/get-started/#review','/get-started/#break-title','/examples/licence.tar.gz']) {
    assert.ok(await main.locator('a[href="' + href + '"]').first().isVisible(), href);
  }
}

async function checkStarterCards(section) {
  const cards = section.getByRole('heading', { level: 3 });
  assert.equal(await cards.count(), 6);
  assert.equal(await section.locator('a').count(), 6);
  assert.equal(await section.locator('details[open]').count(), 6);

  for (const card of await section.locator('li').all()) {
    const types = await card.locator('summary code').allInnerTexts();
    const current = card.locator('details[open]');
    const initial = await current.locator('summary').innerText();
    for (const record of await card.locator('details').all()) {
      const summary = record.locator('summary');
      if (!await record.locator('dl').isVisible()) await summary.press('Enter');
      assert.equal(await current.count(), 1);
      assert.equal(await record.locator('dt:visible').count(), 3);
      assert.equal(await section.locator('details[open]').count(), 6);
      for (const link of await record.locator('dd.reference').all()) {
        const target = await link.locator('code').innerText();
        assert.ok((await link.innerText()).includes('→'), target);
        assert.ok(types.includes(target), target);
      }
    }
    const original = card.locator('summary').nth(types.indexOf(initial));
    if (await current.locator('summary').innerText() === initial) await original.click();
    await original.click();
    assert.equal(await current.locator('summary').innerText(), initial);
  }

  const operator = section.locator('dt', { hasText: /^operator$/ });
  assert.equal(await operator.locator('+ dd code').innerText(), 'organization');
  const location = section.locator('dt', { hasText: /^location-reference$/ });
  assert.equal(await location.locator('+ dd').innerText(), 'string');
}
