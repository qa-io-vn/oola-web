// Security and privacy of the built site. ISTQB: static analysis of the output (CSP, no inline code, no third-party
// hosts, no secrets, no place-holder, no form) and dynamic checks (no request off the site, no cookie, no storage).
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect, PAGES, BUILDS, SITE_URL, isPhone, settled } from './fixtures.js';
import { ANY_TOKEN, FORBIDDEN } from '../words.mjs';
import { findSecrets } from '../../scripts/secret-patterns.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const listed = async (dir) => (await readdir(dir, { recursive: true })).map((f) => String(f).replace(/\\/g, '/'));

test.describe('static checks on the built output', () => {
  test.beforeEach(({}, testInfo) => test.skip(isPhone(testInfo), 'file checks run once'));

  for (const out of ['dist', 'dist-empty', 'dist-filled']) {
    test(`${out}: strict Content-Security-Policy, no inline code, style, handler or form, safe outside links`, async () => {
      const files = (await listed(path.join(root, out))).filter((f) => f.endsWith('.html'));
      expect(files).toHaveLength(7);
      for (const f of files) {
        const html = await readFile(path.join(root, out, f), 'utf8');
        const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
        expect(m, f).not.toBeNull();
        const d = Object.fromEntries(m[1].split(';').map((s) => s.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
        expect(d['default-src'], f).toEqual(["'none'"]);
        for (const k of ['script-src', 'style-src', 'img-src', 'font-src', 'base-uri']) expect(d[k], `${f} ${k}`).toEqual(["'self'"]);
        for (const k of ['connect-src', 'form-action', 'object-src']) expect(d[k], `${f} ${k}`).toEqual(["'none'"]);
        expect(m[1], f).not.toMatch(/unsafe-inline|unsafe-eval|\*|https?:|data:/);
        expect(html, `${f}: inline handler`).not.toMatch(/<[^>]*\son[a-z]+\s*=/i);
        expect(html, `${f}: javascript: URL`).not.toMatch(/javascript:/i);
        expect(html, `${f}: style attribute or block`).not.toMatch(/\sstyle\s*=|<style/i);
        for (const [, attrs, body] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
          if (/type="application\/(ld\+)?json"/.test(attrs)) expect(() => JSON.parse(body), f).not.toThrow();
          else {
            expect(attrs, f).toMatch(/^ src="(\.\.\/)?assets\/(site\.js"|pan\.js" defer)$/);
            expect(body.trim(), f).toBe('');
          }
        }
        expect(html, f).not.toMatch(/<(iframe|object|embed|form|input|textarea|select)\b/i);
        // only these outside names appear: the vocabularies of the markup and, in the filled build, the shop's own links
        const hosts = new Set([...html.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map((x) => x[1].toLowerCase()));
        const allowed = [new URL(SITE_URL).hostname, 'schema.org', 'www.w3.org', ...(out === 'dist-empty' ? [] : ['maps.app.goo.gl', 'www.openstreetmap.org']), ...(out === 'dist-filled' ? ['zalo.me', 'www.facebook.com'] : [])];
        for (const h of hosts) expect(allowed, `${f}: ${h}`).toContain(h);
      }
    });
    test(`${out}: no "[" place-holder, no sample word, no order, cart or bank wording, no payment code`, async () => {
      for (const f of await listed(path.join(root, out))) {
        expect(f, 'no QR file').not.toMatch(/qr/i);
        if (!/\.(html|js|css|svg|xml|txt)$/.test(f) || /OFL-/.test(f)) continue;
        const text = await readFile(path.join(root, out, f), 'utf8');
        if (f.endsWith('.html')) {
          expect(text.match(ANY_TOKEN), f).toBeNull();
          for (const re of FORBIDDEN) expect(text, `${f} ${re}`).not.toMatch(re);
        }
        expect(text, f).not.toMatch(FORBIDDEN.at(-1));
      }
    });
  }

  test('no trackers, analytics, outside fonts or CDNs in the source; the fonts are our own files with their licence', async () => {
    const trackedOrNew = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', 'src', 'scripts', 'data'], { cwd: root, encoding: 'utf8' }).split('\n');
    const files = trackedOrNew.filter((f) => /\.(m?js|css|json|svg)$/.test(f) && existsSync(path.join(root, f)));
    expect(files.length).toBeGreaterThan(60);
    for (const f of files) expect(await readFile(path.join(root, f), 'utf8'), f).not.toMatch(/googletagmanager|google-analytics|gtag\(|fbq\(|facebook\.net|hotjar|clarity\.ms|fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|unpkg\.com|cdnjs|@import/i);
    const css = await readFile(path.join(root, 'src', 'css', 'main.css'), 'utf8');
    for (const [, u] of css.matchAll(/url\("([^"]+)"\)/g)) expect(u).toMatch(/^fonts\/[A-Za-z]+-(latin|vietnamese)\.woff2$/);
    const fonts = (await listed(path.join(root, 'dist', 'assets', 'fonts'))).sort();
    expect(fonts).toEqual(['Lexend-latin.woff2', 'Lexend-vietnamese.woff2', 'OFL-Lexend.txt', 'OFL-PatrickHand.txt', 'OFL-Philosopher.txt', 'PatrickHand-latin.woff2', 'PatrickHand-vietnamese.woff2', 'Philosopher-latin.woff2', 'Philosopher-vietnamese.woff2']);
    for (const family of ['Lexend', 'PatrickHand', 'Philosopher']) expect(await readFile(path.join(root, 'dist', 'assets', 'fonts', `OFL-${family}.txt`), 'utf8'), family).toMatch(/SIL OPEN FONT LICENSE Version 1\.1/);
    expect([...css.matchAll(/@font-face \{ font-family: '([^']+)'; font-weight: [\d ]+; font-display: swap; src: url\("fonts\/([A-Za-z]+)-(latin|vietnamese)\.woff2"\)/g)].map((m) => `${m[1]} ${m[2]}-${m[3]}`)).toEqual(['Philosopher Philosopher-latin', 'Philosopher Philosopher-vietnamese', 'Lexend Lexend-latin', 'Lexend Lexend-vietnamese', 'Patrick Hand PatrickHand-latin', 'Patrick Hand PatrickHand-vietnamese']);
  });

  test('no secrets, keys or tokens in tracked files or in the output', async () => {
    // the same list as the gate of the build and of the Pages workflow (scripts/check-secrets.mjs)
    let files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => /\.(m?js|json|html|css|md|yml|yaml|svg|txt|xml)$/.test(f) && f !== 'pnpm-lock.yaml');
    for (const out of ['dist', 'dist-filled']) files = files.concat((await listed(path.join(root, out))).filter((f) => /\.(html|css|js|xml|txt|svg)$/.test(f)).map((f) => `${out}/${f}`));
    expect(files.length).toBeGreaterThan(100);
    // a finding names the file, the line and the kind only, so a failing run never prints the value into a log
    const found = [];
    for (const f of files) {
      const text = await readFile(path.join(root, f), 'utf8').catch((e) => { if (e.code === 'ENOENT') return ''; throw e; }); // deleted, not committed yet
      for (const s of findSecrets(text)) found.push(`${f}:${s.line}: ${s.kind}`);
    }
    expect(found).toEqual([]);
  });

  test('the committed data holds only the shop’s public number and map link, as on its Google business profile; no e-mail, no other number or link', async () => {
    for (const f of ['data/shop.json', 'data/menu.json']) expect((await readFile(path.join(root, f), 'utf8')).replace('"0977 287 042"', '').replace('"https://maps.app.goo.gl/HxNujAkt5Nd2BVvV8"', ''), f).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+|\b0\d{2,3}[ .]?\d{3}[ .]?\d{3,4}\b|\+84|https?:\/\//);
  });
});

test.describe('runtime privacy', () => {
  test('no request off the site, no cookie, no storage on any page of the three builds, also after a press on the button of the dish of the day and on the O', async ({ page, context }) => {
    const hosts = new Set();
    page.on('request', (r) => hosts.add(new URL(r.url()).hostname));
    for (const base of Object.values(BUILDS)) {
      for (const p of PAGES) {
        await page.goto(base + p.file);
        await settled(page);
        for (const place of ['.doi-mon', '.cham-o']) if (await page.locator(place).count()) await page.locator(place).click();
      }
    }
    expect([...hosts]).toEqual(['localhost']);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  });
  test('the CSP is enforced: an injected inline script does not run', async ({ page }) => {
    await page.goto('index.html');
    const ran = await page.evaluate(() => {
      window.__x = 0;
      const s = document.createElement('script');
      s.textContent = 'window.__x = 1';
      document.head.appendChild(s);
      return window.__x;
    });
    expect(ran).toBe(0);
  });
});
