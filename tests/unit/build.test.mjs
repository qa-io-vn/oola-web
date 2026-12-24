// The build as a whole, driven through DATA_DIR / DIST_DIR / SITE_URL. ISTQB: equivalence partitions of the data
// (committed data, empty fixture, filled fixture, hostile text), the refusal of wrong data (exit code and message), and
// the security of the output: every data value escaped, no place-holder, no sample word, no ordering or payment.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ANY_TOKEN, FORBIDDEN, UNCONFIRMED } from '../words.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readJson = (f) => JSON.parse(readFileSync(path.join(root, f), 'utf8'));
const SHOP = readJson('data/shop.json');
const MENU = readJson('data/menu.json');
const tmp = mkdtempSync(path.join(tmpdir(), 'oola-build-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;

/** Builds with this shop and menu data; returns { ok, out, dist }. */
function build(shop, menu, env = {}) {
  const dir = path.join(tmp, `data-${++n}`);
  mkdirSync(dir);
  writeFileSync(path.join(dir, 'shop.json'), JSON.stringify(shop));
  writeFileSync(path.join(dir, 'menu.json'), JSON.stringify(menu));
  const dist = path.join(tmp, `dist-${n}`);
  try {
    const out = execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root, env: { ...process.env, SITE_URL: '', DATA_DIR: dir, DIST_DIR: dist, ...env }, stdio: 'pipe' }).toString();
    return { ok: true, out, dist };
  } catch (e) {
    return { ok: false, out: e.stderr.toString(), status: e.status, dist };
  }
}
const page = (dist, f) => readFileSync(path.join(dist, f), 'utf8');
const htmlFiles = (dist) => readdirSync(dist, { recursive: true }).map((f) => String(f).replace(/\\/g, '/')).filter((f) => f.endsWith('.html')).sort();
const links = (dist) => execFileSync(process.execPath, ['scripts/check-links.mjs', dist], { cwd: root, env: { ...process.env, SITE_URL: '' }, stdio: 'pipe' }).toString();
/** The visible words of a page: no tags, no scripts, no attributes. */
const words = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<head>[\s\S]*?<\/head>/, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');

describe('the committed data: the real site', () => {
  let r;
  before(() => {
    r = build(SHOP, MENU);
  });
  test('builds the four pages, the 404 and the two moved addresses, and passes the link check', () => {
    assert.equal(r.ok, true, r.out);
    assert.match(r.out, /Built 7 pages for https:\/\/oola\.io\.vn\//);
    assert.deepEqual(htmlFiles(r.dist), ['404.html', 'en/find-us.html', 'en/index.html', 'en/menu.html', 'index.html', 'thuc-don.html', 'tim-quan.html']);
    assert.match(links(r.dist), /Link check OK/);
  });
  test('no "[" place-holder, no sample word, no order, cart, payment or old name anywhere in the output', () => {
    for (const f of htmlFiles(r.dist)) {
      const html = page(r.dist, f);
      assert.doesNotMatch(html, ANY_TOKEN, f);
      assert.doesNotMatch(words(html), /\[|\bnull\b|undefined|NaN/, `${f}: a hole in the visible text`);
      for (const re of FORBIDDEN) assert.doesNotMatch(html, re, `${f} matches ${re}`);
    }
  });
  test('nothing that nobody confirmed: sugar, ice, sizes, today, the number 24, tax, terms, tray', () => {
    for (const f of htmlFiles(r.dist)) {
      for (const re of UNCONFIRMED) assert.doesNotMatch(words(page(r.dist, f)), re, `${f} matches ${re}`);
      assert.doesNotMatch(page(r.dist, f), /zalo\.me|facebook\.com|id="hai-ly"/, f);
    }
  });
  test('home: the shout, the shop’s own line, the shelf, the new dishes, the toppings, the place', () => {
    const home = page(r.dist, 'index.html');
    assert.match(home, /<h1 class="reo" id="reo">Một ngụm,<br>ô la!<\/h1>/);
    assert.match(home, /<p class="than">Trà ô long đậm vị\.<br>Trà sữa, trà trái cây, matcha\.<\/p>/);
    assert.deepEqual([...home.matchAll(/<h3 class="ten">([^<]+)<\/h3>/g)].map((m) => m[1]), ['Gạo Rang Hổ Phách', 'Ô Long Lúa Mạch', 'Cold Brew Dứa']);
    assert.equal((home.match(/href="thuc-don\.html#mon-/g) || []).length, 5);
    assert.match(home, /Topping nào cũng 10\.000đ\./);
    assert.match(home, /S02 Thuỷ Tiên 1, Khu đô thị Ecopark, Phụng Công, Hưng Yên/);
    assert.match(home, /Mở cửa 07:00 – 23:00/);
    assert.match(home, /href="tel:\+84977287042"/);
    assert.match(home, /href="https:\/\/maps\.app\.goo\.gl\/HxNujAkt5Nd2BVvV8"/);
    assert.match(page(r.dist, 'en/index.html'), /<h1 class="reo" id="reo">One sip,<br>oh la!<\/h1>/);
  });
  test('menu: all 53 dishes with their price in both languages, a ring with a core beside each', () => {
    for (const f of ['thuc-don.html', 'en/menu.html']) {
      const html = page(r.dist, f);
      const rows = [...html.matchAll(/<li class="dong"[\s\S]*?<\/li>/g)].map((m) => m[0]);
      assert.equal(rows.length, 53, f);
      for (const row of rows) {
        assert.match(row, /class="gia">\+?\d{2}\.000đ</, row.slice(0, 80));
        assert.match(row, /class="vong"><img src="(\.\.\/)?assets\/art\/ruot-/, row.slice(0, 80));
      }
      assert.equal((html.match(/<nav class="chips"[\s\S]*?<\/nav>/)[0].match(/<a /g) || []).length, 10);
    }
  });
  test('only the drawings that a page uses are published; the fonts travel with their licence', () => {
    assert.equal(existsSync(path.join(r.dist, 'assets/art/khay-quai.svg')), false);
    for (const f of ['Lexend', 'Philosopher']) assert.match(page(r.dist, `assets/fonts/OFL-${f}.txt`), /SIL OPEN FONT LICENSE/i);
  });
  test('the logo has one source: src/logo/ gives the header, the footer and the tab icon', () => {
    for (const [a, b] of [['logo.svg', 'assets/logo/logo.svg'], ['logo-dem.svg', 'assets/logo/logo-dem.svg'], ['bieu-tuong.svg', 'favicon.svg']]) assert.equal(page(r.dist, b), readFileSync(path.join(root, 'src/logo', a), 'utf8'));
  });
});

describe('the empty fixture: still a whole page, with nothing promised', () => {
  test('builds, passes the link check, holds the shout and no block without facts', () => {
    const r = build(readJson('tests/fixtures/empty/shop.json'), readJson('tests/fixtures/empty/menu.json'));
    assert.equal(r.ok, true, r.out);
    assert.match(links(r.dist), /Link check OK/);
    const home = page(r.dist, 'index.html');
    assert.match(home, /Một ngụm,<br>ô la!/);
    assert.equal((home.match(/<section /g) || []).length, 1);
    assert.match(page(r.dist, 'thuc-don.html'), /Oola sẽ đăng thực đơn sớm\./);
  });
});

describe('the filled fixture (invented facts, test only): every part appears', () => {
  let r;
  before(() => {
    r = build(readJson('tests/fixtures/filled/shop.json'), readJson('tests/fixtures/filled/menu.json'));
  });
  test('builds and passes the link check', () => {
    assert.equal(r.ok, true, r.out);
    assert.match(links(r.dist), /Link check OK/);
  });
  test('home: shelf (5 at most), new (3 at most), sugar, toppings, tray, place, legal line', () => {
    const home = page(r.dist, 'index.html');
    for (const re of [/id="ke-t"/, /id="mon-moi"/, /id="ngot-t"/, /id="topping"/, /id="hai-ly"/, /id="quan"/, /class="chan phap-ly">Hộ kinh doanh Thử · Số 1 Đường Thử, Khu Thử · <a href="tel:\+84900000000">/]) assert.match(home, re);
    assert.equal((home.match(/href="thuc-don\.html#mon-/g) || []).length, 5);
    assert.equal((home.match(/<h3 class="ten">/g) || []).length, 3);
  });
  test('every outside link opens a new tab with rel="noopener noreferrer"', () => {
    let seen = 0;
    for (const f of htmlFiles(r.dist)) for (const a of page(r.dist, f).matchAll(/<a\b[^>]*href="https?:[^"]*"[^>]*>/g)) {
      assert.match(a[0], /target="_blank" rel="noopener noreferrer"/, f);
      seen++;
    }
    assert.ok(seen > 3);
  });
});

describe('wrong data stops the build with a clear message', () => {
  const cases = [
    ['phone', { ...SHOP, phone: '12345' }, MENU, /data\/shop\.json: phone/],
    ['zalo over http', { ...SHOP, zalo: 'http://zalo.me/1' }, MENU, /zalo must be/],
    ['javascript: link', { ...SHOP, facebook: 'javascript:alert(1)' }, MENU, /facebook must be/],
    ['hours 24:00', { ...SHOP, hours: [{ days: [1], vi: 'a', en: 'b', open: '08:00', close: '24:00' }] }, MENU, /HH:MM/],
    ['price 35.000đ as text', SHOP, { ...MENU, categories: [{ id: 'a', vi: 'A', items: [{ vi: 'B', price: '35.000đ' }] }] }, /price/],
    ['a drawing out of the folder', SHOP, { ...MENU, categories: [{ id: 'a', vi: 'A', items: [{ vi: 'B', core: '../../data/site' }] }] }, /no drawing/],
    ['unknown field', { ...SHOP, wifiPassword: 'x' }, MENU, /unknown field "wifiPassword"/],
  ];
  for (const [name, s, m, re] of cases) {
    test(name, () => {
      const r = build(s, m);
      assert.equal(r.ok, false);
      assert.equal(r.status, 1);
      assert.match(r.out, /^Build refused: /);
      assert.match(r.out, re);
      assert.equal(existsSync(path.join(r.dist, 'index.html')), false);
    });
  }
  test('broken JSON is refused too', () => {
    const dir = path.join(tmp, 'broken');
    mkdirSync(dir);
    writeFileSync(path.join(dir, 'shop.json'), '{ "phone": ');
    writeFileSync(path.join(dir, 'menu.json'), JSON.stringify(MENU));
    assert.throws(() => execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root, env: { ...process.env, DATA_DIR: dir, DIST_DIR: path.join(tmp, 'dist-broken') }, stdio: 'pipe' }), /Build refused/);
  });
});

describe('hostile text in the data is escaped everywhere', () => {
  test('a script tag in names, places and notes never becomes markup', () => {
    const evil = '<script>alert(1)</script>"\'><img src=x onerror=alert(1)>';
    const dish = (vi, o) => ({ vi, en: evil, desc: { vi: evil, en: evil }, price: 30000, core: 'sua', ...o });
    const r = build(
      { ...SHOP, area: evil, line: evil, address: evil, legalName: evil, seating: evil, parking: evil, holidays: evil, hours: [{ days: [1], vi: evil, en: evil, open: '08:00', close: '22:00' }] },
      { ...MENU, note: evil, categories: [{ id: 'a', vi: evil, en: evil, sub: evil, items: [dish(evil, { new: true, shelf: true, cup: 'tran-chau', star: true }), dish(`${evil}2`, { star: true, core: 'xoai' }), dish(`${evil}3`, { star: true, core: 'dau' })] }, { id: 'b', vi: `${evil}b`, addOn: true, items: [dish(`${evil}4`)] }] },
    );
    assert.equal(r.ok, true, r.out);
    for (const f of htmlFiles(r.dist)) {
      const html = page(r.dist, f);
      assert.doesNotMatch(html, /<script>alert|<img src=x/, f);
      // inside an attribute the text may stand (its quotes are escaped); as an attribute of its own it may not
      assert.doesNotMatch(html.replace(/="[^"]*"/g, '=""'), /<[^>]*\sonerror/, f);
      for (const [, body] of html.matchAll(/<script type="application\/(?:ld\+)?json"[^>]*>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => JSON.parse(body), f);
    }
    assert.match(page(r.dist, 'index.html'), /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  });
});

describe('the base path', () => {
  test('SITE_URL at a domain root: canonical and sitemap follow, every link stays relative', () => {
    const r = build(SHOP, MENU, { SITE_URL: 'https://oola.example.vn/' });
    assert.equal(r.ok, true, r.out);
    assert.match(page(r.dist, 'index.html'), /<link rel="canonical" href="https:\/\/oola\.example\.vn\/">/);
    assert.match(page(r.dist, '404.html'), /<base href="\/">/);
    const map = page(r.dist, 'sitemap.xml');
    assert.match(map, /<loc>https:\/\/oola\.example\.vn\/en\/menu\.html<\/loc>/);
    assert.equal((map.match(/<loc>/g) || []).length, 4, 'the moved addresses and the 404 are not in the sitemap');
    for (const f of htmlFiles(r.dist)) assert.doesNotMatch(page(r.dist, f).replace(/<base [^>]*>/, ''), /\s(href|src)="\//, f);
  });
});

test('the domain: the shop\'s own address everywhere, and the picture its Google Maps profile links to stays at /menu.jpg', () => {
  assert.equal(readJson('data/site.json').url, 'https://oola.io.vn/');
  const jpg = readFileSync(path.join(root, 'src', 'static', 'menu.jpg'));
  assert.equal(jpg.subarray(0, 3).toString('hex'), 'ffd8ff');
});
