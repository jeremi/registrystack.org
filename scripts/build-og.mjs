// Rebuild 1200 by 630 social cards offline with npm run build:og. Keep the
// headlines and alt text in sync with the home and AI pages in both languages.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { homepage } from '../src/data/home.ts';

const asset = (path) => readFileSync(resolve(path)).toString('base64');
const sans = asset('node_modules/@fontsource/public-sans/files/public-sans-latin-700-normal.woff2');
const mono = asset('node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff2');
const skyline = asset('public/illustrations/city.png');
const stack = readFileSync(new URL('./registry-stack.svg', import.meta.url), 'utf8');

const cards = [
  { file: 'public/og-image.png', lines: ['Build public services', 'and the registers', 'behind them.'], artwork: 'stack' },
  { file: 'public/og-image-fr.png', lang: 'fr', lines: ['Créez des services publics', 'et les registres', 'qui les alimentent.'], artwork: 'stack', size: 56, path: '/fr/' },
  { file: 'public/og-build.png', lines: ['Let your assistant write the rule.', 'Let a test check it.'], size: 60, path: '/ai/' },
  { file: 'public/og-build-fr.png', lang: 'fr', lines: ['Demandez une règle à votre assistant.', 'Vérifiez-la avec un test.'], size: 56, path: '/fr/ai/' },
  { file: 'public/og-ai.png', lines: ['Design, adapt and access', 'public services with AI.'], size: 68 },
];

const stackStyles = (size = 72) => `
  body {
    position: relative; width: 1200px; height: 630px; padding: 64px 72px;
    background: radial-gradient(ellipse 59% 99% at 84% 40%, #123368, transparent 92%),
      linear-gradient(141deg, #091830, #061024);
    color: #f3f7ff; font: 700 36px/1 'Public Sans', sans-serif;
  }
  header {
    display: flex; align-items: center; gap: 16px; letter-spacing: -1.6px;
  }
  .mark {
    display: grid; place-items: center; width: 56px; height: 56px; border-radius: 8px;
    background: #295eff; color: white; font: 600 26px/1 'IBM Plex Mono', monospace; letter-spacing: -1.5px;
  }
  .url {
    position: absolute; left: 74px; bottom: 69px;
    color: #a9c6ee; font: 600 23px/1 'IBM Plex Mono', monospace; letter-spacing: -.6px;
  }
  h1 { position: absolute; left: 72px; top: 199px; font-size: ${size}px; line-height: 1.045; letter-spacing: -.055em; }
  strong { color: #75afff; font-weight: inherit; }
  svg { position: absolute; top: 99px; right: 45px; width: 441px; height: 432px; }
`;

const skylineStyles = (file, size = 80) => `
  body {
    width: 1200px; height: 630px; padding: 62px 80px;
    background: radial-gradient(#63789640 0.65px, transparent 1px) 0 0 / 12px 12px, #06080e;
    color: #eff4fd; font: 600 22px 'IBM Plex Mono', monospace;
  }
  header { display: flex; align-items: center; gap: 18px; }
  .mark { display: grid; place-items: center; background: #285bff; width: 56px; height: 56px; font-size: 25px; }
  .name { font: 700 34px 'Public Sans', sans-serif; letter-spacing: -.04em; }
  .url { color: #a6b9df; margin-left: auto; }
  h1 { font: 600 ${size}px/1.05 'IBM Plex Mono', monospace; letter-spacing: -.066em; margin-top: 64px; }
  strong { color: #779dff; font-weight: 600; }
  strong::after { content: ''; display: inline-block; background: #ffbc63; width: .43em; height: .8em; margin-left: .15em; vertical-align: -.04em; }
  ${file === 'public/og-ai.png' ? '' : `
  body { background: radial-gradient(ellipse at 75% 24%, #11346b, transparent 64%), #08152a; }
  h1 { font-family: 'Public Sans', sans-serif; font-weight: 700; letter-spacing: -.05em; line-height: 1.08; }
  strong { color: #649eff; font-weight: 700; }
  strong::after { content: none; }
  .mark { border-radius: 7px; }
  body img { height: 218px; opacity: .8; }
  `}
  img { position: absolute; bottom: 0; left: 0; width: 1200px; height: 263px; image-rendering: pixelated; }
`;

const html = ({ file, lines, artwork = 'skyline', lang = 'en', size, path = '' }) => {
  const useStack = artwork === 'stack';
  const accent = useStack ? 0 : 1;
  const headline = lines.map((line, i) => i === accent ? `<strong>${line}</strong>` : line).join('<br>');
  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="utf-8" />
    <style>
      @font-face { font-family: 'Public Sans'; font-weight: 700; src: url(data:font/woff2;base64,${sans}) format('woff2'); }
      @font-face { font-family: 'IBM Plex Mono'; font-weight: 600; src: url(data:font/woff2;base64,${mono}) format('woff2'); }
      * { box-sizing: border-box; margin: 0; }
      ${useStack ? stackStyles(size) : skylineStyles(file, size)}
    </style>
  </head>
  <body>
    <header>
      <span class="mark">RS</span><span class="name">Registry Stack</span>
      <span class="url">registrystack.org${path}</span>
    </header>
    <h1>${headline}</h1>
    ${useStack ? stack : `<img alt="" src="data:image/png;base64,${skyline}" />`}
  </body>
</html>`;
};

// `node scripts/build-og.mjs public/og-image-fr.png` renders only the named
// cards; with no argument every card is rendered.
const requested = process.argv.slice(2);
const unknown = requested.filter((file) => !cards.some((card) => card.file === file));
if (unknown.length > 0) {
  console.error(`unknown og card(s): ${unknown.join(', ')}`);
  process.exit(1);
}
const selected = requested.length > 0 ? cards.filter((card) => requested.includes(card.file)) : cards;

const browser = await chromium.launch();
for (const card of selected) {
  if (card.file.startsWith('public/og-image') && card.lines.join(' ') !== homepage(card.lang || 'en').headline) {
    throw new Error('Card differs from the homepage heading for ' + card.file);
  }
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html(card));
  await page.evaluate(() => document.fonts.ready);
  const lines = await page.locator('h1').evaluate(element =>
    element.clientHeight / parseFloat(getComputedStyle(element).lineHeight));
  if (Math.round(lines) !== card.lines.length) throw new Error('Unexpected line break on ' + card.file);
  await page.screenshot({ path: resolve(card.file) });
  await page.close();
  console.log(`og image written to ${card.file} (1200x630)`);
}
await browser.close();
