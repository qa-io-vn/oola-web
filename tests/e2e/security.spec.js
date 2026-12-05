// Security and privacy of the built site. ISTQB: static analysis of the output (CSP, no inline code, no third-party
// hosts, no secrets, no place-holder or sample word in the empty site) and dynamic checks (no request off the site,
// no cookie, no storage).
import { readFile, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect, PAGES, BUILDS, SITE_URL, ANY_TOKEN, FORBIDDEN, isPhone } from './fixtures.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const htmlFiles = async (dir) => (await readdir(dir, { recursive: true })).map(String).filter((f) => f.endsWith('.html'));

test.describe('static checks on the built output', () => {
  test.beforeEach(({}, testInfo) => test.skip(isPhone(testInfo), 'file checks run once'));

  for (const out of ['dist', 'dist-empty', 'dist-filled']) {
    test(`${out}: strict Content-Security-Policy, no inline code, style or handler, safe outside links`, async () => {
      const files = await htmlFiles(path.join(root, out));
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
        expect(html, `${f}: style attribute`).not.toMatch(/\sstyle\s*=/i);
        expect(html, `${f}: <style> block`).not.toMatch(/<style/i);
        for (const [, attrs, body] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
          if (/type="application\/(ld\+)?json"/.test(attrs)) expect(() => JSON.parse(body), f).not.toThrow();
          else {
            expect(attrs, f).toMatch(/^ src="(\.\.\/)?assets\/site\.js"$/);
            expect(body.trim(), f).toBe('');
          }
        }
        expect(html, f).not.toMatch(/<(iframe|object|embed|form|input)\b/i);
        // only these outside names appear: the vocabularies of the markup and, in the filled render, the shop's own links
        const hosts = new Set([...html.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map((x) => x[1].toLowerCase()));
        const allowed = [new URL(SITE_URL).hostname, 'schema.org', 'www.w3.org', ...(out === 'dist-filled' ? ['maps.app.goo.gl', 'zalo.me', 'www.facebook.com'] : [])];
        for (const h of hosts) expect(allowed, `${f}: ${h}`).toContain(h);
        for (const a of html.matchAll(/<a\b[^>]*href="https?:[^"]*"[^>]*>/g)) expect(a[0], f).toMatch(/target="_blank" rel="noopener noreferrer"/);
      }
    });
  }

  for (const out of ['dist', 'dist-empty']) {
    test(`${out}: the empty site holds no "[" place-holder, no "mẫu" or "sample", no order, cart or bank wording`, async () => {
      for (const f of await htmlFiles(path.join(root, out))) {
        const html = await readFile(path.join(root, out, f), 'utf8');
        expect(html.match(ANY_TOKEN), f).toBeNull();
        for (const re of FORBIDDEN) expect(html, `${f} ${re}`).not.toMatch(re);
      }
      for (const f of (await readdir(path.join(root, out), { recursive: true })).map(String)) expect(f, 'no QR file').not.toMatch(/qr/i);
    });
  }

  test('no trackers, analytics, outside fonts or CDNs in the source; no web font shipped at all', async () => {
    const files = execFileSync('git', ['ls-files', 'src', 'scripts', 'data'], { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => /\.(m?js|css|json|svg)$/.test(f));
    expect(files.length).toBeGreaterThan(15);
    for (const f of files) {
      const text = await readFile(path.join(root, f), 'utf8');
      expect(text, f).not.toMatch(/googletagmanager|google-analytics|gtag\(|fbq\(|facebook\.net|hotjar|clarity\.ms|fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|unpkg\.com|cdnjs|@import/i);
    }
    const css = await readFile(path.join(root, 'src', 'css', 'main.css'), 'utf8');
    expect(css).not.toMatch(/@font-face/);
    const built = (await readdir(path.join(root, 'dist'), { recursive: true })).map(String);
    expect(built.filter((f) => /\.(woff2?|ttf|otf)$/.test(f))).toEqual([]);
  });

  test('no secrets, keys or tokens in tracked files or in the output', async () => {
    const patterns = [
      /AKIA[0-9A-Z]{16}/, /AIza[0-9A-Za-z_-]{35}/, /sk_(live|test)_[0-9a-zA-Z]{16,}/, /ghp_[0-9A-Za-z]{30,}/, /github_pat_[0-9A-Za-z_]{30,}/,
      /xox[baprs]-[0-9A-Za-z-]{10,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/,
      /sb_(publishable|secret)_[A-Za-z0-9_-]{10,}/, /(api[_-]?key|secret|passw(or)?d|token)\s*[:=]\s*["'][^"']{12,}["']/i,
    ];
    let files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => /\.(m?js|json|html|css|md|yml|yaml|svg|txt|xml)$/.test(f) && f !== 'pnpm-lock.yaml');
    for (const out of ['dist', 'dist-filled']) files = files.concat((await readdir(path.join(root, out), { recursive: true })).map(String).filter((f) => /\.(html|css|js|xml|txt|svg)$/.test(f)).map((f) => `${out}/${f}`));
    expect(files.length).toBeGreaterThan(40);
    for (const f of files) {
      const text = await readFile(path.join(root, f), 'utf8');
      for (const p of patterns) expect(text, `${f} matches ${p}`).not.toMatch(p);
    }
  });

  test('the committed data holds no fact, e-mail, phone, link or price yet', async () => {
    for (const f of ['data/shop.json', 'data/menu.json']) {
      const text = await readFile(path.join(root, f), 'utf8');
      expect(text, f).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+|\b0\d{9}\b|https?:\/\/|\d{4,}/);
    }
  });
});

test.describe('runtime privacy', () => {
  test('no request off the site, no cookie, no storage on any page (both renders)', async ({ page, context }) => {
    const hosts = new Set();
    page.on('request', (r) => hosts.add(new URL(r.url()).hostname));
    for (const base of Object.values(BUILDS)) {
      for (const p of PAGES) {
        await page.goto(base + p.file);
        await page.waitForLoadState('networkidle');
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
