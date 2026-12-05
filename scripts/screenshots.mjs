// Full-page screenshots for a visual check.
// usage: node scripts/screenshots.mjs <out folder> <dist folder> <page@width[@dark]> ...
//   e.g. node scripts/screenshots.mjs test-results/review dist index.html@1440 index.html@390 en/index.html@390
// Without page specs: every page at 1440 and 390 px, light, plus the home page at 390 px dark.
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { startServer, PREFIX } from './serve.mjs';

const [outArg = 'test-results/shots', dir = 'dist', ...specs] = process.argv.slice(2);
const out = path.resolve(outArg);
const PAGES = ['index.html', 'thuc-don.html', 'tim-quan.html', 'en/index.html', 'en/menu.html', 'en/find-us.html'];
const list = specs.length ? specs : [...PAGES.flatMap((p) => [`${p}@1440`, `${p}@390`]), 'index.html@390@dark'];
await mkdir(out, { recursive: true });
const server = await startServer(4179, dir);
const browser = await chromium.launch();
for (const s of list) {
  const [file, w, scheme = 'light'] = s.split('@');
  const ctx = await browser.newContext({ viewport: { width: Number(w), height: 900 }, colorScheme: scheme === 'dark' ? 'dark' : 'light', locale: 'vi-VN' });
  const page = await ctx.newPage();
  await page.goto(`http://localhost:4179${PREFIX}${file}`);
  await page.waitForLoadState('networkidle');
  const name = `${path.basename(dir)}-${file.replace(/\//g, '-').replace('.html', '')}-${w}${scheme === 'dark' ? '-dark' : ''}.png`;
  await page.screenshot({ path: path.join(out, name), fullPage: true });
  await ctx.close();
}
await browser.close();
server.close();
console.log(`${list.length} screenshots in ${out}`);
