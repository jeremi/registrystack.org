// Take the screens in src/data/screens.ts again. This needs a network
// connection, and it stops if the public gallery no longer has the text below.
// Only the example data and its labels change. The pages are App Blocks as published.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import sharp from 'sharp';

const gallery = 'https://ui.registrystack.org/gallery/';
const out = 'public/examples/screens/';
const licence = [
  ['Nursing licence records', 'Surveyor licences'],
  ['SYNTHETIC-LIC-001', 'SUR-0042'], ['SYNTHETIC-LIC-002', 'SUR-0043'], ['SYNTHETIC-LIC-003', 'SUR-0042'],
  ['Amara Osei', 'Amina Diallo'], ['Example nursing', 'Surveyor'], ['General nursing care', 'Land surveying'],
  ['Correction to activities and conditions', 'Reinstate a licence'], ['Licence corrections', 'Reinstatements'],
  ['Conditions recorded on this licence', 'Status'], ['`General supervised practice`', '`Suspended`'], ['Work under supervision until 1 June 2027.', 'Active'],
  ['"licensed-activities":[`example-general-nursing-care`,`example-community-nursing`]', '"licensed-activities":[`example-general-nursing-care`]'],
  ['The recorded activities and conditions have not changed.', 'Your licence has not changed.'],
  ['Why does this record need correcting?', 'Why should this licence be reinstated?'],
  ['The recorded scope does not match the decision of 14 August 2026.', 'Outstanding fees paid.'],
  ['The recorded scope does not match the decision.', 'Outstanding fees paid.'], ['DEC-2026-0142', 'Receipt 2026-0142'],
];
// The record with its history is a boat in the gallery.
const record = [
  ['{reference:{entity:`vessel`}}', '{}'], ['`Vessel`', '`Licence`'], ['`Vessels`', '`Licences`'], ['`Name`', '`Licence number`'], ['`Berth`', '`Holder`'],
  ['These are recorded facts, not a determination of current standing.', 'The licence office keeps this record.'],
  ['`Heron`', '`SUR-0042`'], ['`B-12`', '`Amina Diallo`'], ['`A-04`', '`Amina Diallo`'], ['`Revoked`', '`Suspended`'],
  ['{revision:`r2`,recordedAt:`2026-02-11T14:05:00Z`,values:{name:`SUR-0042`,berth:`Amina Diallo`,status:`active`}},', ''],
  ['2026-03-02T09:30:00Z', '2026-12-22T09:30:00Z'], ['2026-01-05T08:00:00Z', '2026-12-14T08:05:00Z'],
];
// The officer's page makes these from field names and identifiers, so they change on the page itself.
const labels = {
  'Authorization conditions': 'Status', 'Professional license': 'Licence', 'Licence identifier': 'Licence number', 'Not recorded': 'SUR-0042',
  'Review the correction': 'Review the request', Licence: 'Holder', '33333333-3333-4333-8333-333333333333': 'Amina Diallo',
};
const relabel = page => page.evaluate(map => {
  const seen = new Set();
  const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
    const text = node.data.trim();
    if (Object.hasOwn(map, text)) { seen.add(text); node.data = map[text]; }
  }
  const missing = Object.keys(map).filter(text => !seen.has(text));
  if (missing.length) throw new Error('The page no longer has: ' + missing.join(' | '));
}, labels);

const heading = (page, name) => page.getByRole('heading', { name, exact: true }).first();
const shots = [
  { name: 'request', scene: 'service/correction-detail-submitted', shows: 'What you asked to change', wide: 828, narrow: 852 },
  { name: 'review', scene: 'staff/casework-review-task', shows: 'What was submitted', wide: 828, narrow: 852, async ready(page) {
    await page.getByText('Approve', { exact: true }).first().click();
    await page.getByRole('button', { name: 'Hide unchanged fields' }).click();
    await relabel(page);
    await heading(page, 'What was submitted').evaluate(el => scrollTo(0, el.getBoundingClientRect().top + scrollY - 76));
  } },
  { name: 'record', scene: 'blocks/record-detail-related-empty', shows: 'History', async clip(page) {
    const { y } = await page.getByText('Back to Licences').first().boundingBox();
    const bottom = await heading(page, 'History').evaluate(el => el.closest('section, aside, article, div[class*=border]').getBoundingClientRect().bottom);
    return { y: y - 18, height: bottom - y + 46 };
  } },
];

mkdirSync(out, { recursive: true });
const swaps = [...licence, ...record];
const found = new Set();
const browser = await chromium.launch();
try {
  await Promise.all(shots.flatMap(shot => [['wide', 1040, 1600], ['narrow', 390, 780]].map(async ([size, width, pixels]) => {
    const context = await browser.newContext({ viewport: { width, height: shot[size] ?? 1500 }, deviceScaleFactor: 2, timezoneId: 'UTC' });
    const page = await context.newPage();
    await page.route(/\/gallery\/assets\/[^/]+\.js$/, async route => {
      const response = await route.fetch();
      let body = await response.text();
      for (const [from, to] of swaps) {
        if (body.includes(from)) found.add(from);
        body = body.replaceAll(from, to);
      }
      await route.fulfill({ response, body });
    });
    await page.goto(gallery + '?scene=' + encodeURIComponent(shot.scene));
    await heading(page, shot.shows).waitFor();
    await page.evaluate(() => document.fonts.ready);
    await shot.ready?.(page);
    const clip = shot.clip && { x: 0, width, ...await shot.clip(page) };
    const png = await page.screenshot({ ...(clip && { clip }), animations: 'disabled' });
    const { height } = await sharp(png).resize({ width: pixels }).webp({ quality: 82 }).toFile(`${out}${shot.name}-${size}.webp`);
    console.log(`${shot.name} ${size}: [${pixels}, ${height}]`);
    await context.close();
  })));
} finally {
  await browser.close();
}
const missing = swaps.map(([from]) => from).filter(from => !found.has(from));
if (missing.length) throw new Error('The gallery no longer has: ' + missing.join(' | '));
