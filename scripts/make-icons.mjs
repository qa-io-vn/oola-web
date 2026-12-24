// Draws the pictures made from the logo: the phone icon, the small browser icon (from src/logo/bieu-tuong.svg) and the
// share picture og.png (1200 x 630: the shout and the big name with a drink in each o, as on the home page).
// Run it after a change in src/logo/ or in the drawings: node scripts/make-icons.mjs
// Only words the shop has confirmed: the tagline, and from data/shop.json the area and its own description.
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TAGLINE } from '../src/templates/strings.mjs';
import { esc, text } from '../src/templates/lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const uri = async (f, type = 'image/svg+xml') => `data:${type};base64,${(await readFile(path.join(root, 'src', f))).toString('base64')}`;
const shop = JSON.parse(await readFile(path.join(root, 'data', 'shop.json'), 'utf8'));
const out = (f) => path.join(root, 'src', 'static', f);

const fonts = (await Promise.all(['Philosopher', 'Lexend'].flatMap((n) => ['latin', 'vietnamese'].map(async (s) =>
  `@font-face{font-family:'${n}';font-weight:${n === 'Lexend' ? '400 700' : '700'};src:url(${await uri(`fonts/${n}-${s}.woff2`, 'font/woff2')});${s === 'vietnamese' ? 'unicode-range:U+0102-0103,U+0110-0111,U+01A0-01A1,U+01AF-01B0,U+0300-0323,U+1EA0-1EF9' : ''}}`)))).join('');
const og = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><style>${fonts}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#F7ECDD;color:#2B2724;position:relative;overflow:hidden;font-family:Lexend}
h1{position:absolute;left:64px;top:36px;font:700 108px/1.1 Philosopher;letter-spacing:-.01em;color:#9A4E1E}
p{position:absolute;left:806px;top:142px;font-weight:600;font-size:31px;line-height:1.4}
.o{position:absolute;left:64px;bottom:34px;width:900px;aspect-ratio:1134/412}.o img{position:absolute}.o .n{inset:0;width:100%;height:100%}

</style></head><body><h1>${TAGLINE.vi.join('<br>')}</h1>
<div class="o"><img class="r" style="left:7.5%;top:42.5%;width:17.8%;height:49%" src="${await uri('art/ruot-tran-chau.svg')}" alt=""><img class="r" style="left:42.7%;top:47.7%;width:15.4%;height:42.4%" src="${await uri('art/ruot-mang-cau.svg')}" alt=""><img class="n" src="${await uri('art/ten-oola.svg')}" alt=""></div>
<p>Oola ${esc(text(shop.area, 'vi'))}<br>${esc(text(shop.line, 'vi'))}</p></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(og, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out('og.png') });
const mark = await uri('logo/bieu-tuong.svg');
for (const [file, size] of [['apple-touch-icon.png', 180], ['favicon-48.png', 48]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0"><img src="${mark}" alt="" style="display:block;width:${size}px;height:${size}px">`, { waitUntil: 'load' });
  await page.screenshot({ path: out(file) });
}
await browser.close();
console.log('Wrote og.png, apple-touch-icon.png and favicon-48.png into src/static/');
