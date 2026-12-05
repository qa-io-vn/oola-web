// Links: every internal link, image and stylesheet of every page of both renders answers 200 from the server (the
// static link check proves the files exist; this proves the server and the base path agree); outside links are only
// checked for shape, never fetched.
import { test, expect, PAGES, BUILDS, isPhone } from './fixtures.js';

for (const [name, base] of Object.entries(BUILDS)) {
  test(`${name} render: every internal reference answers 200; outside links are https and open safely`, async ({ page, request }, testInfo) => {
    test.skip(isPhone(testInfo), 'runs once');
    const seen = new Set();
    for (const p of [...PAGES.map((x) => x.file), 'nope.html']) {
      await page.goto(base + p);
      const refs = await page.evaluate(() => [
        ...[...document.querySelectorAll('a[href]')].map((a) => ({ url: a.href, ext: a.target === '_blank', rel: a.rel, raw: a.getAttribute('href') })),
        ...[...document.querySelectorAll('img[src], link[href], script[src], source[srcset]')].map((e) => ({ url: e.src || e.href || new URL(e.getAttribute('srcset'), location.href).href, raw: '', meta: e.tagName === 'LINK' })),
      ]);
      for (const r of refs) {
        const u = new URL(r.url);
        if (u.protocol === 'tel:') continue;
        if (u.hostname !== 'localhost') {
          expect(u.protocol, r.url).toBe('https:');
          if (r.meta) continue; // canonical and hreflang: the public address, never fetched
          expect(r.ext, r.url).toBe(true);
          expect(r.rel, r.url).toBe('noopener noreferrer');
          continue;
        }
        expect(r.raw.startsWith('/'), `${p}: root-absolute ${r.raw}`).toBe(false);
        const key = u.origin + u.pathname;
        if (seen.has(key)) continue;
        seen.add(key);
        const res = await request.get(key);
        expect(res.status(), `${p} -> ${key}`).toBe(200);
      }
    }
    expect(seen.size).toBeGreaterThan(15);
  });
}
