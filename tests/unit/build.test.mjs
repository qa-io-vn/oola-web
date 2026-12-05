// The build as a whole, driven through DATA_DIR / DIST_DIR / SITE_URL. ISTQB: equivalence partitions of the data
// (committed data, empty fixture, filled fixture, hostile text), the refusal of wrong data (exit code and message),
// and the security of the output: every data value escaped, no place-holder, no sample word, no ordering or payment.
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readJson = (f) => JSON.parse(readFileSync(path.join(root, f), 'utf8'));
const SHOP = readJson('data/shop.json');
const MENU = readJson('data/menu.json');
const FSHOP = readJson('tests/fixtures/filled/shop.json');
const FMENU = readJson('tests/fixtures/filled/menu.json');
const tmp = mkdtempSync(path.join(tmpdir(), 'oola-build-'));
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
const htmlFiles = (dist) => readdirSync(dist, { recursive: true }).map(String).filter((f) => f.endsWith('.html'));
const links = (dist) => execFileSync(process.execPath, ['scripts/check-links.mjs', dist], { cwd: root, env: { ...process.env, SITE_URL: '' }, stdio: 'pipe' }).toString();
/** The visible words of a page: no tags, no scripts, no attributes. */
const words = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<head>[\s\S]*?<\/head>/, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
const ANY_TOKEN = /\[[\p{Lu}\d][\p{Lu}\d\s.…‑-]*\]/u;
const FORBIDDEN = [/\bmẫu\b/iu, /\bsample/i, /coming soon|đang cập nhật|lorem|\bTBD\b/i, /đặt món|gọi món online|giỏ hàng|\border online\b|\bcart\b/iu, /số tài khoản|account number|VietQR|chuyển khoản|\bQR\b/iu];

describe('the committed data (nothing confirmed yet): the empty site', () => {
  let r;
  before(() => {
    r = build(SHOP, MENU);
  });
  test('builds 7 pages (3 Vietnamese, 3 English, 404) and passes the link check', () => {
    assert.equal(r.ok, true, r.out);
    assert.match(r.out, /Built 7 pages for https:\/\/qa-io-vn\.github\.io\/oola-web\//);
    assert.deepEqual(htmlFiles(r.dist).map((f) => f.replace(/\\/g, '/')).sort(), ['404.html', 'en/find-us.html', 'en/index.html', 'en/menu.html', 'index.html', 'thuc-don.html', 'tim-quan.html']);
    assert.match(links(r.dist), /Link check OK/);
  });
  test('no "[" place-holder, no "mẫu"/"sample", no ordering, cart or bank wording anywhere in the output', () => {
    for (const f of htmlFiles(r.dist)) {
      const html = page(r.dist, f);
      assert.doesNotMatch(html, ANY_TOKEN, f);
      assert.doesNotMatch(words(html), /\[/, `${f}: a "[" in the visible text`);
      for (const re of FORBIDDEN) assert.doesNotMatch(html, re, `${f} matches ${re}`);
    }
  });
  test('the empty site still looks complete: hero, tagline in both languages, drawings, one soon line on each page', () => {
    const home = page(r.dist, 'index.html');
    assert.match(home, /<h1 id="hero-title"><span class="h-vi" lang="vi">Một ngụm, ô la!<\/span><span class="h-en" lang="en">One sip, oh-la!<\/span><\/h1>/);
    assert.match(home, /<p class="kick">Trà · Đồ uống · Ecopark<\/p>/);
    assert.equal((home.match(/assets\/art\/ly-[a-z]+\.svg/g) || []).length, 8);
    assert.match(home, /Thực đơn, địa chỉ và giờ mở cửa: Oola sẽ đăng sớm\./);
    assert.match(page(r.dist, 'thuc-don.html'), /Thực đơn và giá: Oola sẽ đăng sớm\./);
    assert.match(page(r.dist, 'tim-quan.html'), /Địa chỉ và giờ mở cửa: Oola sẽ đăng sớm\./);
    assert.match(page(r.dist, 'en/index.html'), /The menu, address and opening hours will be posted soon\./);
  });
  test('no block of a fact the shop has not given: favourites, options, about, visit, map, legal line, social links, prices', () => {
    for (const f of htmlFiles(r.dist)) {
      const html = page(r.dist, f);
      assert.doesNotMatch(html, /id="(fav|mix|about|visit)-title"|class="(map|legal|price|legend|tops|status)"|data-hours-status|tel:|zalo\.me|facebook\.com|google\.com\/maps|maps\.app/, f);
    }
  });
  test('schema.org holds only the name, tagline and kicker', () => {
    const ld = JSON.parse(page(r.dist, 'index.html').match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
    assert.deepEqual(Object.keys(ld).sort(), ['@context', '@type', 'description', 'image', 'inLanguage', 'logo', 'name', 'slogan', 'url']);
    assert.equal(ld.slogan, 'Một ngụm, ô la!');
  });
});

describe('the filled fixture (invented facts, test only): every block appears', () => {
  let r;
  before(() => {
    r = build(FSHOP, FMENU);
  });
  test('builds and passes the link check', () => {
    assert.equal(r.ok, true, r.out);
    assert.match(links(r.dist), /Link check OK/);
  });
  test('home: intro, buttons, favourites (4 at most), options, about with three values, visit with map, legal line', () => {
    const home = page(r.dist, 'index.html');
    for (const re of [/<p class="intro">Câu giới thiệu thử của quán\.<\/p>/, /id="fav-title"/, /id="mix-title"/, /id="about-title"/, /class="vals vals-3"/, /id="visit-title"/, /<a class="map"/, /class="legal">Hộ kinh doanh Thử/, /href="tel:\+84900000000"/])
      assert.match(home, re);
    assert.equal((home.match(/<li class="dish">/g) || []).length, 4);
  });
  test('menu: every drink, prices formatted, the large size, the English name under the Vietnamese one', () => {
    const vi = page(r.dist, 'thuc-don.html');
    assert.equal((vi.match(/data-item/g) || []).length, 7);
    assert.deepEqual([...vi.matchAll(/<p class="price"><span class="amt">([^<]+)<\/span>/g)].map((m) => m[1]), ['35.000đ', '38.000đ', '40.000đ', '40.000đ', '30.000đ', '45.000đ']);
    assert.match(vi, /<b class="nm">Ly thử một<\/b><i lang="en">Test drink one<\/i>/);
    assert.match(vi, /<small class="lg">Lớn <span class="amt">42\.000đ<\/span><\/small>/);
    assert.match(page(r.dist, 'en/menu.html'), /<b class="nm" lang="vi">Ly thử một<\/b><i lang="en">Test drink one<\/i>/);
  });
  test('every outside link opens a new tab with rel="noopener noreferrer"', () => {
    for (const f of htmlFiles(r.dist)) for (const a of page(r.dist, f).matchAll(/<a\b[^>]*href="https?:[^"]*"[^>]*>/g)) assert.match(a[0], /target="_blank" rel="noopener noreferrer"/, f);
  });
});

describe('wrong data stops the build with a clear message', () => {
  const cases = [
    ['phone', { ...SHOP, phone: '12345' }, MENU, /data\/shop\.json: phone/],
    ['zalo over http', { ...SHOP, zalo: 'http://zalo.me/1' }, MENU, /zalo must be/],
    ['javascript: link', { ...SHOP, facebook: 'javascript:alert(1)' }, MENU, /facebook must be/],
    ['hours 24:00', { ...SHOP, hours: [{ days: [1], vi: 'a', en: 'b', open: '08:00', close: '24:00' }] }, MENU, /HH:MM/],
    ['day 7', { ...SHOP, hours: [{ days: [7], vi: 'a', en: 'b', open: '08:00', close: '22:00' }] }, MENU, /days/],
    ['price 35.000đ as text', SHOP, { ...MENU, categories: [{ id: 'a', vi: 'A', items: [{ vi: 'B', price: '35.000đ' }] }] }, /price/],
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
  test('a script tag in names, the story and the address never becomes markup', () => {
    const evil = '<script>alert(1)</script>"\'><img src=x onerror=alert(1)>';
    const r = build(
      { ...SHOP, address: evil, story: { vi: evil, en: evil }, legalName: evil, seating: evil, intro: evil },
      { ...MENU, note: { vi: evil, en: evil }, categories: [{ id: 'a', vi: evil, en: evil, items: [{ vi: evil, en: evil, desc: { vi: evil, en: evil }, featured: true }] }], toppings: [{ vi: evil }] },
    );
    assert.equal(r.ok, true, r.out);
    for (const f of htmlFiles(r.dist)) {
      const html = page(r.dist, f);
      assert.doesNotMatch(html, /<script>alert|<img src=x|<[^>]*\sonerror=/, f);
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
    assert.match(readFileSync(path.join(r.dist, 'sitemap.xml'), 'utf8'), /<loc>https:\/\/oola\.example\.vn\/en\/menu\.html<\/loc>/);
    for (const f of htmlFiles(r.dist)) assert.doesNotMatch(page(r.dist, f).replace(/<base [^>]*>/, ''), /\s(href|src)="\//, f);
  });
});
