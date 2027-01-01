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
import { S } from '../../src/templates/strings.mjs';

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
const OWNER_SENTENCES_ABOUT_TODAY = ['“Oola ơi, hôm nay uống gì?”', '“Oola, what shall I drink today?”', 'Here’s today’s pick!'];
const ABOUT_TODAY = UNCONFIRMED.filter((re) => re.test('today'));
const onOneLine = (text) => text.replace(/\s+/g, ' ');
const withoutOwnerSentencesAboutToday = (text) => OWNER_SENTENCES_ABOUT_TODAY.reduce((rest, sentence) => rest.split(sentence).join(' '), onOneLine(text));
const callsAndAnswers = (html) => [...html.matchAll(/<p class="goi">([^<]+)<\/p><h2 class="dap[^"]*" id="([^"]+)">([\s\S]*?)<\/h2>/g)].map((m) => [m[2], m[1], m[3].replace(/<[^>]+>/g, '')]);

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
  test('nothing that nobody confirmed: sugar, ice, sizes, the number 24, tax, terms, tray, and today outside the owner’s own three sentences, which are let through for the word today alone', () => {
    assert.equal(ABOUT_TODAY.length, 1);
    assert.deepEqual([S.vi.menuCall, S.en.menuCall, S.en.dishAnswer], OWNER_SENTENCES_ABOUT_TODAY);
    for (const f of htmlFiles(r.dist)) {
      const seen = words(page(r.dist, f));
      for (const re of UNCONFIRMED) assert.doesNotMatch(ABOUT_TODAY.includes(re) ? withoutOwnerSentencesAboutToday(seen) : onOneLine(seen), re, `${f} matches ${re}`);
      assert.doesNotMatch(page(r.dist, f), /zalo\.me|facebook\.com|id="hai-ly"/, f);
    }
    assert.match(withoutOwnerSentencesAboutToday('Hôm nay có món mới. “Oola ơi, hôm nay uống gì?”'), /hôm nay/i);
    assert.doesNotMatch(withoutOwnerSentencesAboutToday('“Oola ơi,   hôm nay\nuống gì?” Here’s today’s   pick! “Oola, what shall I drink today?”'), /hôm nay|today/i);
  });
  test('home: the banner, the dish of the day, the shelf, the new dishes, the toppings, Pan and the map, the place; each opens with its call and its answer', () => {
    const home = page(r.dist, 'index.html');
    assert.match(home, /<h1 class="goi-dap" id="reo"><span class="goi">“Khát rồi, uống gì đây\?”<\/span> <span class="dap">Một ngụm, ô la!<\/span><\/h1>/);
    assert.match(home, /<p class="than"><span class="cau">Trà ô long đậm vị\.<\/span> <span class="cau">S02 Thuỷ Tiên 1, Ecopark\.<\/span> <span class="cau">Mở cửa 07:00 – 23:00 mỗi ngày\.<\/span><\/p><p class="nuts"><a class="nut" href="thuc-don\.html">Xem thực đơn<\/a><a class="nut phu" href="https:\/\/maps\.app\.goo\.gl\/HxNujAkt5Nd2BVvV8"[^>]*>Chỉ đường/);
    assert.match(home, /<div class="canh"><img class="mat-tien" src="assets\/art\/mat-tien\.svg" width="\d+" height="900" alt="Hình vẽ mặt tiền quán Oola Ecopark, bên cạnh là khoảng sân vườn" fetchpriority="high"><\/div>/);
    assert.deepEqual(callsAndAnswers(home), [
      ['mon-ngay-t', '“Chưa biết chọn gì?”', 'Món của ngày đây!'],
      ['ke-t', '“Trà gì nào?”', 'Kệ nhà Oola đây!'],
      ['moi-t', '“Có gì mới không?”', 'Trong vòng có món mới!'],
      ['them-t', '“Thêm gì vào ly?”', 'Topping nào cũng 10.000đ.'],
      ['chu-quan-t', '“Ai là chủ quán thế?”', 'Pan đây!'],
      ['quan-t', '“Quán ở đâu nhỉ?”', 'Quán ở Ecopark.'],
    ]);
    assert.deepEqual([...home.matchAll(/<section class="([^"]+)"/g)].map((m) => m[1]), ['mo-dau nen-sua', 'mon-ngay nen-trang', 'ke nen-sua', 'moira nen-cat', 'them nen-sua', 'pan nen-sua', 'quan nen-cat']);
    assert.match(home, /<div class="oola-lon" data-dish-of-day><img class="ruot" src="assets\/art\/ruot-lua-mach\.svg" width="100" height="100" alt="" loading="lazy" decoding="async"><img class="net" src="assets\/art\/ten-oola\.svg" width="1134" height="412" alt="Tên Oola với hai chiếc lá, trong chữ O là món của ngày" loading="lazy" decoding="async"><\/div>/);
    assert.match(home, /<p class="ten-mon"><a href="thuc-don\.html#mon-o-long-lua-mach" data-dish-link>Ô Long Lúa Mạch<\/a><\/p><p class="gia" data-dish-price>55\.000đ<\/p><p class="nho" data-dish-made>Ô long, lúa mạch rang, sữa, hạt nổ kiều mạch<\/p>/);
    assert.match(home, /<\/p><\/div>\n  <p class="nuts" data-dish-change><template><button class="nut doi-mon" type="button"><svg class="bt" viewBox="0 0 48 48" width="24" height="24" aria-hidden="true" focusable="false">(<path [^>]+\/>)+<\/svg>Đổi món khác<\/button><\/template><\/p><script type="application\/json" id="dish-data">/);
    assert.equal((home.match(/<button/g) || []).length, 1 + 3, 'the button of the dish of the day and the three of the map');
    assert.doesNotMatch(home, /goi-y|data-button|Chạm vào/);
    const choices = JSON.parse(home.match(/<script type="application\/json" id="dish-data">([\s\S]*?)<\/script>/)[1]);
    assert.equal(choices.length, 47);
    assert.deepEqual(choices[1], { core: 'assets/art/ruot-lua-mach.svg', href: 'thuc-don.html#mon-o-long-lua-mach', name: 'Ô Long Lúa Mạch', price: '55.000đ', made: 'Ô long, lúa mạch rang, sữa, hạt nổ kiều mạch' });
    assert.deepEqual([...home.matchAll(/<a class="mon-dung" href="thuc-don\.html#mon-[^"]+"><span class="san"><img class="ly" [^>]+><img class="ruot" [^>]+><\/span><span class="ten">([^<]+)<\/span><b class="gia">([^<]+)<\/b><\/a>/g)].map((m) => `${m[1]} ${m[2]}`), ['Ô Long Nhài Sữa 40.000đ', 'Ô Long Sen Vàng 45.000đ', 'Ô Long Lệ Chi 45.000đ', 'Matcha Xoài 45.000đ', 'Cacao Kem Mặn 50.000đ']);
    assert.match(home, /<a class="nut phu" href="thuc-don\.html">Xem cả 47 món<\/a>/);
    assert.deepEqual([...home.matchAll(/<span class="nhan-giot">Mới<\/span><h3 class="ten">([^<]+)<\/h3><p class="nho">[^<]+<\/p><b class="gia">(\d{2}\.000đ)<\/b>/g)].map((m) => `${m[1]} ${m[2]}`), ['Gạo Rang Hổ Phách 55.000đ', 'Ô Long Lúa Mạch 55.000đ', 'Cold Brew Dứa 55.000đ']);
    assert.equal((home.match(/href="thuc-don\.html#mon-/g) || []).length, 9);
    assert.deepEqual([...home.matchAll(/<li class="o-la (o-dem|o-dong|o-den)"><span class="vong"><img src="assets\/art\/ruot-[a-z-]+\.svg"[^>]*><\/span><span class="chu"><span class="ten">([^<]+)<\/span><\/span><\/li>/g)].map((m) => `${m[2]} ${m[1]}`), ['Trân Châu Ô Long o-dem', 'Trân Châu Gạo Rang o-den', 'Trân Châu Trắng o-dong', 'Nha Đam o-den', 'Kem Trứng o-dong', 'Kem Cheese o-dem']);
    assert.match(home, /<div class="hai-ly" aria-hidden="true"><img class="ly" src="assets\/art\/ly-tran-chau\.svg"[^>]*><img class="ly" src="assets\/art\/ly-o-long-sen-vang\.svg"[^>]*><span class="the-gia">\+10\.000đ<\/span><\/div>/);
    assert.match(home, /S02 Thuỷ Tiên 1, Khu đô thị Ecopark, Phụng Công, Hưng Yên/);
    assert.match(home, /Mở cửa 07:00 – 23:00/);
    assert.match(home, /href="tel:\+84977287042"/);
    assert.match(home, /<img class="ban-do" src="assets\/art\/dia-diem\.svg" width="600" height="600" alt="" loading="lazy" decoding="async">/);
    assert.match(home, /<div class="ke-cuoi nen-sua" aria-hidden="true"><ul class="hop">(<li><span class="san"><img class="ly" [^>]+ alt="" [^>]+><img class="ruot" [^>]+ alt="" [^>]+><\/span><\/li>){3}<\/ul><\/div>/);
    assert.match(home, /<meta property="og:image:alt" content="Oola Ecopark: Một ngụm, ô la! Trà ô long đậm vị\. Tên Oola với hai chiếc lá\.">/);
  });
  test('home in English: every call and answer in English, the Vietnamese name small under the English one', () => {
    const home = page(r.dist, 'en/index.html');
    assert.match(home, /<h1 class="goi-dap" id="reo"><span class="goi"><span class="cau">“Thirsty\.<\/span> <span class="cau">What shall we have\?”<\/span><\/span> <span class="dap">One sip, oh la!<\/span><\/h1>/);
    assert.match(home, /<p class="than"><span class="cau">Bold oolong tea\.<\/span> <span class="cau">S02 Thuỷ Tiên 1, Ecopark\.<\/span> <span class="cau">Open 07:00 – 23:00 every day\.<\/span><\/p>/);
    assert.deepEqual(callsAndAnswers(home), [
      ['mon-ngay-t', '“Can’t decide?”', 'Here’s today’s pick!'],
      ['ke-t', '“Which tea?”', 'Oola’s shelf, right here!'],
      ['moi-t', '“Anything new?”', 'New in the ring!'],
      ['them-t', '“What goes in the cup?”', 'Every topping is 10.000đ.'],
      ['chu-quan-t', '“Who owns this place?”', 'Pan does!'],
      ['quan-t', '“Where is the shop?”', 'Oola is in Ecopark.'],
    ]);
    assert.match(home, /<p class="nuts" data-dish-change><template><button class="nut doi-mon" type="button"><svg class="bt" [^>]*aria-hidden="true"[^>]*>(<path [^>]+\/>)+<\/svg>Show another pick<\/button><\/template><\/p>/);
    assert.equal((home.match(/<button/g) || []).length, 1 + 3, 'the button of the dish of the day and the three of the map');
    assert.doesNotMatch(home, /goi-y|data-button|Tap the O/);
    assert.match(home, /<p class="ten-mon"><a href="menu\.html#mon-o-long-lua-mach" data-dish-link>Roasted Barley Oolong Milk Tea<\/a><\/p><p class="en" lang="vi" data-dish-other>Ô Long Lúa Mạch<\/p><p class="gia" data-dish-price>55\.000đ<\/p>/);
    assert.match(home, /<a class="nut phu" href="menu\.html">See all 47 drinks and snacks<\/a>/);
    assert.match(home, /alt="Drawing of the front of Oola Ecopark, with its garden terrace beside it"/);
    assert.match(home, /<meta property="og:image:alt" content="Oola Ecopark\. “Một ngụm, ô la!” \(One sip, oh la!\) and “Trà ô long đậm vị” \(Bold oolong tea\)\. The name Oola with its two leaves\.">/);
  });
  test('menu: the call and the count of dishes without toppings, all 53 rows with their price in both languages, a ring core on each', () => {
    const head = { 'thuc-don.html': ['“Oola ơi, hôm nay uống gì?”', '47 món, mời bạn chọn.'], 'en/menu.html': ['“Oola, what shall I drink today?”', '47 drinks and snacks. Take your pick.'] };
    for (const f of ['thuc-don.html', 'en/menu.html']) {
      const html = page(r.dist, f);
      const h1 = html.match(/<h1 class="goi-dap" id="thuc-don-t"><span class="goi">([^<]+)<\/span> <span class="dap">([\s\S]*?)<\/span><\/h1>/);
      assert.deepEqual([h1[1], h1[2].replace(/<[^>]+>/g, '')], head[f]);
      const rows = [...html.matchAll(/<li class="dong"[\s\S]*?<\/li>/g)].map((m) => m[0]);
      assert.equal(rows.length, 53, f);
      for (const row of rows) {
        assert.match(row, /class="gia">\+?\d{2}\.000đ</, row.slice(0, 80));
        assert.match(row, /class="vong"><img src="(\.\.\/)?assets\/art\/ruot-/, row.slice(0, 80));
      }
      assert.equal(rows.filter((row) => /class="gia">\+10\.000đ</.test(row)).length, 6, `${f}: the six toppings`);
      assert.equal((html.match(/<nav class="chips"[\s\S]*?<\/nav>/)[0].match(/<a class="nut phu" href="#/g) || []).length, 10);
      assert.deepEqual([...html.matchAll(/<div class="dau-nhom"><h2 class="nhom (o-dem|o-dong|o-den)"/g)].map((m) => m[1]), ['o-dem', 'o-dong', 'o-den', 'o-dem', 'o-dong', 'o-den', 'o-dem', 'o-dong', 'o-den', 'o-dem']);
    }
    const menu = page(r.dist, 'thuc-don.html');
    assert.match(menu, /<ul class="chu-giai"><li><svg class="bt-sao"[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg> Nên thử<\/li><li><span class="nhan-giot" aria-hidden="true">Mới<\/span> Món mới<\/li><\/ul>/);
    const sides = [...menu.matchAll(/<div class="ben">\n([\s\S]*?)\n<\/div>/g)].map((side) => [...side[1].matchAll(/<section class="n[^"]*" id="([^"]+)"/g)].map((group) => group[1]));
    assert.deepEqual(sides, [['tra-sua', 'tra-trai-cay', 'matcha'], ['topping', 'ca-phe-phin', 'cold-brew', 'da-xay', 'khong-tra', 'cacao', 'do-an-kem']], 'the groups keep the order of the menu: down the first side, then down the second');
    const ids = new Set([...menu.matchAll(/<li class="dong" id="([^"]+)"/g)].map((m) => m[1]));
    for (const [, id] of page(r.dist, 'index.html').matchAll(/thuc-don\.html#(mon-[a-z0-9-]+)/g)) assert.ok(ids.has(id), `the home page links to #${id}, the menu has no such row`);
  });
  test('only the drawings that a page uses are published; the fonts travel with their licence', () => {
    assert.equal(existsSync(path.join(r.dist, 'assets/art/khay-quai.svg')), false);
    assert.deepEqual(readdirSync(path.join(r.dist, 'assets/pan')).sort(), readdirSync(path.join(root, 'src/pan')).sort());
    const withoutPan = build({ ...SHOP, pan: null }, MENU);
    assert.match(links(withoutPan.dist), /Link check OK/);
    for (const f of ['pan', 'pan.css', 'pan.js']) assert.equal(existsSync(path.join(withoutPan.dist, 'assets', f)), false, `${f} is not published while no page shows Pan`);
    for (const f of ['Lexend', 'Philosopher', 'PatrickHand']) assert.match(page(r.dist, `assets/fonts/OFL-${f}.txt`), /SIL OPEN FONT LICENSE/i);
    assert.deepEqual(readdirSync(path.join(r.dist, 'assets/fonts')).sort(), ['Lexend-latin.woff2', 'Lexend-vietnamese.woff2', 'OFL-Lexend.txt', 'OFL-PatrickHand.txt', 'OFL-Philosopher.txt', 'PatrickHand-latin.woff2', 'PatrickHand-vietnamese.woff2', 'Philosopher-latin.woff2', 'Philosopher-vietnamese.woff2']);
    assert.match(page(r.dist, 'assets/fonts/OFL-PatrickHand.txt'), /^Copyright \(c\) 2010-2012 Patrick Wagesreiter/);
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
    assert.match(home, /<h1 class="goi-dap" id="reo"><span class="goi">“Khát rồi, uống gì đây\?”<\/span> <span class="dap">Một ngụm, ô la!<\/span><\/h1>\s*<\/div>\s*<div class="canh">/);
    assert.equal((home.match(/<section /g) || []).length, 1);
    assert.doesNotMatch(home, /class="dap[ "][^>]*id=|dish-data|data-dish|class="ke-cuoi/);
    assert.match(page(r.dist, 'thuc-don.html'), /<h1 class="goi">“Oola ơi, hôm nay uống gì\?”<\/h1><p class="than">Oola sẽ đăng thực đơn sớm\.<\/p>/);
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
  test('home: shelf (5 at most), new (3 at most), sugar, toppings, tray, Pan and the map, place, legal line', () => {
    const home = page(r.dist, 'index.html');
    for (const re of [/id="ke-t"/, /id="mon-moi"/, /id="ngot-t"/, /id="topping"/, /id="hai-ly"/, /id="quan"/, /class="chan phap-ly">Hộ kinh doanh Thử · Số 1 Đường Thử, Khu Thử · <a href="tel:\+84900000000">/]) assert.match(home, re);
    assert.deepEqual(callsAndAnswers(home), [
      ['mon-ngay-t', '“Chưa biết chọn gì?”', 'Món của ngày đây!'],
      ['ke-t', '“Trà gì nào?”', 'Kệ nhà Oola đây!'],
      ['moi-t', '“Có gì mới không?”', 'Trong vòng có món mới!'],
      ['ngot-t', '“Ngọt bao nhiêu là vừa?”', 'Có 5 mức, bạn chọn.'],
      ['them-t', '“Thêm gì vào ly?”', 'Thêm topping nhé.'],
      ['khay-t', '“Hai ly thì cầm sao?”', 'Hai ly là vừa một khay.'],
      ['chu-quan-t', '“Ai là chủ quán thế?”', 'Pan đây!'],
      ['quan-t', '“Quán ở đâu nhỉ?”', 'Quán ở Khu Thử.'],
    ]);
    assert.equal((home.match(/<a class="mon-dung" href="thuc-don\.html#mon-/g) || []).length, 8, 'five on the shelf, three new');
    assert.equal((home.match(/href="thuc-don\.html#mon-/g) || []).length, 9, 'and the dish of the day');
    assert.deepEqual([...home.matchAll(/<h3 class="ten">([^<]+)<\/h3>/g)].map((m) => m[1]), ['Ly Thử Một', 'Ly Thử Hai', 'Ly Thử Ba']);
    assert.match(home, /<a class="mon-dung" href="thuc-don\.html#mon-ly-thu-ba"><span class="san"><span class="vong rong"><\/span><\/span><div class="chu"><span class="nhan-giot">Mới<\/span><h3 class="ten">Ly Thử Ba<\/h3><\/div><\/a>/, 'a new dish that nobody has drawn stands on its line as an empty ring, with no price it was not given');
    assert.doesNotMatch(home, /class="the-gia"/, 'two topping prices: no single price tag on the cups');
  });
  test('the area in the language of the page: title, footer, link preview and the name of the shop front', () => {
    const [vi, en] = [page(r.dist, 'index.html'), page(r.dist, 'en/index.html')];
    for (const [html, name, line] of [[vi, 'Oola Khu Thử', 'Câu mô tả thử'], [en, 'Oola Test Park', 'A test line']]) {
      assert.match(html, new RegExp(`<title>${name} · ${line}</title>`));
      assert.match(html, new RegExp(`<meta property="og:site_name" content="${name}">`));
      assert.match(html, new RegExp(`<p class="chan">${name} · ${line}</p>`));
      assert.match(html, new RegExp(`class="mat-tien"[^>]* alt="[^"]*${name}[^"]*"`));
      assert.equal(JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]).name, name);
    }
    assert.doesNotMatch(words(en), /Khu Thử/, 'the English page shows the English name of the area only');
    assert.match(page(r.dist, 'en/menu.html'), /<title>Menu · Oola Test Park<\/title>/);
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
