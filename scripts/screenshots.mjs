// Full-page screenshots for a visual check (fonts loaded, lazy drawings loaded, no animation).
// usage: node scripts/screenshots.mjs <out folder> <dist folder> [<page>@<width>[x<height>][=<name>] ...]
//   e.g. node scripts/screenshots.mjs test-results/review dist index.html@1440 index.html@390=home-390
// Without page specs: every page at 390 and 1440 px. Phones (under 600 px) are taken at 2 pixels a point.
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { startServer, PREFIX } from './serve.mjs';

const [outArg = 'test-results/shots', dir = 'dist', ...specs] = process.argv.slice(2);
const out = path.resolve(outArg);
const PAGES = ['index.html', 'thuc-don.html', 'en/index.html', 'en/menu.html', '404.html'];
const list = specs.length ? specs : PAGES.flatMap((p) => [`${p}@390`, `${p}@1440`]);
await mkdir(out, { recursive: true });
const server = await startServer(4187, dir);
const browser = await chromium.launch();
for (const s of list) {
  const [spec, given] = s.split('=');
  const [file, size] = spec.split('@');
  const [w, h = w < 600 ? 844 : 900] = size.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 600 ? 2 : 1, reducedMotion: 'reduce', locale: 'vi-VN' });
  const page = await ctx.newPage();
  await page.goto(`http://localhost:4187${PREFIX}${file}`);
  await page.evaluate(async () => {
    document.querySelectorAll('img[loading="lazy"]').forEach((i) => i.removeAttribute('loading'));
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  });
  // a window as tall as the page, so the bar that sticks to the bottom of a phone stands at the end of the picture
  await page.setViewportSize({ width: w, height: await page.evaluate(() => document.documentElement.scrollHeight) });
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(out, `${given || `${file.replace(/\//g, '-').replace('.html', '')}-${size}`}.png`), fullPage: true });
  await ctx.close();
}
await browser.close();
server.close();
console.log(`${list.length} screenshots in ${out}`);
