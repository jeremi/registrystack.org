import assert from 'node:assert/strict';
import test from 'node:test';
import * as en from '../src/data/govtech-site.ts';
import * as fr from '../src/data/fr/govtech-site.ts';
import { comparisonTopicsFor, servicesFor } from '../src/lib/govtech-enquiry.ts';

const slugs = ['licensing', 'business-and-tax', 'agriculture-food-and-environment', 'land-property-and-assets',
  'people-and-social-programmes', 'health-and-safety', 'reference-registers', 'local-government'];

test('the eight sector guides and paid implementation have their own routes in both editions', () => {
  for (const edition of [en, fr]) {
    const paths = new Map(edition.studioPages.map(page => [page.href, page]));
    assert.equal(paths.get('/govtech/customization/')?.jump, 'change-example');
    assert.equal(paths.get('/govtech/sectors/')?.jump, 'directory');
    assert.deepEqual(edition.sectorPages.map(page => page.slug), slugs);
    for (const page of edition.sectorPages) {
      assert.equal(paths.get('/govtech/sectors/' + page.slug + '/')?.key, page.key);
      assert.notEqual(page.key, page.slug, 'Do not replace an interactive example');
      assert.equal(page.jump, 'example');
      assert.match(page.description, edition === fr ? /ficti/ : /fictional/);
      assert.equal(page.steps.length, 4);
      assert.equal(page.fit.length, 2);
      assert.equal(servicesFor(page.key), '/govtech/services/?for=' + page.key);
      assert.ok(comparisonTopicsFor(edition === fr).some(item => item.key === page.key && item.label === page.label));
    }
  }
});

test('each sector translates the whole story and implementation decisions', () => {
  for (const page of en.sectorPages) {
    const local = fr.sectorPages.find(item => item.key === page.key);
    for (const field of ['steps', 'fit']) {
      for (const [i, pair] of page[field].entries()) {
        for (const [j, value] of pair.entries()) {
          assert.ok(local[field][i][j] && local[field][i][j] !== value, page.slug);
        }
      }
    }
  }
});
