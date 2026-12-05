// Draws the share picture src/static/og.png (1200 × 630) from the kit's drawings: the pink ground with ripples, the
// stacked logo on a cream disc, the tagline (Vietnamese first, English at 3/4 of its size or less) and the kicker.
// Only confirmed words: the name, the tagline, "Trà · Đồ uống · Ecopark". Run when the kit changes: node scripts/make-og.mjs
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const uri = async (f) => `data:image/svg+xml;base64,${(await readFile(path.join(root, 'src', 'art', f))).toString('base64')}`;
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;font-family:system-ui,'Segoe UI',Roboto,Arial,sans-serif;background:#C0185C url("${await uri('song.svg')}");color:#FFF8F0;display:flex;align-items:center;gap:64px;padding:0 90px}
.disc{flex:none;width:400px;height:400px;border-radius:50%;background:#FFF8F0;display:flex;align-items:center;justify-content:center}.disc img{width:250px}
.k{font-size:24px;letter-spacing:.18em;text-transform:uppercase;font-weight:800}h1{font-size:80px;line-height:1.04;font-weight:900;margin:22px 0 14px}p.en{font-size:40px;font-weight:700;opacity:.92}
.cups{display:flex;gap:18px;margin-top:40px}.cups img{width:64px}
</style></head><body><div class="disc"><img src="${await uri('lockup-stacked.svg')}" alt=""></div>
<div><div class="k">Trà · Đồ uống · Ecopark</div><h1>Một ngụm,<br>ô la!</h1><p class="en">One sip, oh-la!</p>
<div class="cups"><img src="${await uri('ly-trasua.svg')}" alt=""><img src="${await uri('ly-traicay.svg')}" alt=""><img src="${await uri('ly-matcha.svg')}" alt=""></div></div></body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: 'load' });
await page.screenshot({ path: path.join(root, 'src', 'static', 'og.png') });
await browser.close();
console.log('Wrote src/static/og.png');
