import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { govTechLinks } from '../src/data/govtech.ts';

export function checkServiceLinks(directory, base = process.env.PUBLIC_GOVTECH_STUDIO_URL) {
  const links = govTechLinks('en', base);
  const page = (route) => readFileSync(join(directory, route, 'index.html'), 'utf8');
  const main = (route) => page(route).split('<main')[1]?.split('</main>')[0] ?? '';
  const link = (route, href) => assert.ok(main(route).includes('href="' + href + '"'), route + ' must link to ' + href);
  link('/', '/self-hosting/');
  link('/', links?.operations ?? '/pricing/#hosting');
  link('/self-hosting/', links?.operations ?? '/pricing/#hosting');
  link('/products/', links?.services ?? '/pricing/#process');
  link('/products/', 'https://docs.registrystack.org/configure/adapter-consultation/#reads');
  link('/products/', 'https://docs.registrystack.org/configure/adapter/#typed-payment-hosting');
  for (const route of ['/products/', '/data-spaces/']) {
    link(route, 'https://docs.registrystack.org/configure/discovery/#add-a-dcat-or-dsp-catalogue');
  }
  link('/products/studio/', links?.studio ?? '/contact/?type=question&amp;context=Registry+Studio');
  link('/pricing/', '/self-hosting/');
  assert.ok(main('/pricing/').includes('id="hosting"'), 'the operator section must be addressable');
  assert.ok(/production hosting and operations by separate quote/i.test(main('/pricing/')),
    'the separate hosting quote must be clear on the pricing page');
  if (links) {
    link('/pricing/', links.services);
    link('/for-institutions/', links.project);
    assert.ok(page('/').includes('href="' + links.project + '"'));
    assert.ok(!page('/fr/').includes(links.project));
    assert.ok(page('/').split('<footer').at(-1).includes('href="' + links.partners + '"'), 'delivery partners need a direct route from the footer');
    link('/for-institutions/', links.partners);
    assert.ok(!page('/fr/').includes(links.partners));
  }
}
