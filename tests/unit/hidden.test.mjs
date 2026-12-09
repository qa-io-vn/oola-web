// Hidden-when-empty, as a decision table. ISTQB: decision table testing. Each row starts from the empty data, gives
// the shop exactly one fact (one condition true), renders every page in-process and checks which sections appear;
// every other section must stay out. Plus the "posted soon" line's own table (menu known × place known).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { layout } from '../../src/templates/layout.mjs';
import { PAGE_LIST } from '../../src/templates/pages.mjs';
import { known, soonKind } from '../../src/templates/lib.mjs';
import { S } from '../../src/templates/strings.mjs';

const json = (f) => JSON.parse(readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'));
const SITE = { ...json('data/site.json'), url: 'https://example.test/', basePath: '/' };
const EMPTY_SHOP = json('tests/fixtures/empty/shop.json');
const EMPTY_MENU = json('tests/fixtures/empty/menu.json');

/** Renders every page with this data: { 'index.html': html, ... }. */
function render(shopPatch = {}, menuPatch = {}) {
  const shop = { ...structuredClone(EMPTY_SHOP), ...shopPatch };
  const menu = { ...structuredClone(EMPTY_MENU), ...menuPatch };
  menu.options = { sugar: [], ice: [], size: [], ...menu.options };
  const d = { site: SITE, shop, menu, theme: {}, known: known(shop, menu) };
  return Object.fromEntries(PAGE_LIST.map((p) => [p.file, layout(d, p, p.render(d))]));
}

const ONE_DRINK = { categories: [{ id: 'tra', vi: 'Trà thử', en: 'Test tea', items: [{ vi: 'Ly thử', en: 'Test drink', price: 30000 }] }] };
const FEATURED = { categories: [{ id: 'tra', vi: 'Trà thử', items: [{ vi: 'Ly thử', price: 30000, featured: true }] }] };
const OPTIONS = { options: { sugar: [0, 50, 100], ice: [], size: [] } };
const HOURS = { hours: [{ days: [0, 1, 2, 3, 4, 5, 6], vi: 'Mỗi ngày', en: 'Every day', open: '08:00', close: '22:00' }] };

/** What each section looks like in the home page's HTML. */
const HOME = {
  intro: /<p class="intro">/,
  seeMenu: /class="btn k"/,
  directions: /class="btn ok"/,
  status: /data-hours-status/,
  soon: /class="soon"/,
  featured: /id="fav-title"/,
  mix: /id="mix-title"/,
  about: /id="about-title"/,
  visit: /id="visit-title"/,
  map: /class="map"/,
  legal: /class="legal"/,
  social: /zalo\.me|facebook\.com/,
};

// condition (one fact given) -> the home sections that must appear; all others must not
const TABLE = [
  ['nothing', {}, {}, ['soon']],
  ['intro', { intro: { vi: 'Giới thiệu thử', en: 'Test intro' } }, {}, ['soon', 'intro']],
  ['address', { address: 'Số 1 Đường Thử' }, {}, ['soon', 'directions', 'visit', 'map', 'legal']],
  ['mapsLink', { mapsLink: 'https://maps.app.goo.gl/thu123' }, {}, ['soon', 'directions', 'visit', 'map']],
  ['phone', { phone: '0900 000 000' }, {}, ['soon', 'visit', 'legal']],
  ['zalo', { zalo: 'https://zalo.me/0900000000' }, {}, ['soon', 'visit', 'social']],
  ['facebook', { facebook: 'https://www.facebook.com/thu' }, {}, ['soon', 'social']],
  ['legalName', { legalName: 'Hộ kinh doanh Thử' }, {}, ['soon', 'legal']],
  ['hours', HOURS, {}, ['soon', 'status', 'visit']],
  ['story', { story: { vi: 'Chuyện thử', en: 'Test story' } }, {}, ['soon', 'about']],
  ['brewedDaily', { brewedDaily: true }, {}, ['soon', 'about']],
  ['brewedDaily false', { brewedDaily: false }, {}, ['soon']],
  ['seating', { seating: 'Mười chỗ thử' }, {}, ['soon', 'about']],
  ['parking (find page only)', { parking: 'Gửi xe thử' }, {}, ['soon']],
  ['menu without featured', {}, ONE_DRINK, ['soon', 'seeMenu']],
  ['featured drink', {}, FEATURED, ['soon', 'seeMenu', 'featured']],
  ['sugar levels', {}, OPTIONS, ['soon', 'mix', 'about']],
  ['place-holder phone "[SĐT]"', { phone: '[SĐT]' }, {}, ['soon']],
  ['place-holder address "[ĐỊA CHỈ THẬT]"', { address: { vi: '[ĐỊA CHỈ THẬT]', en: null } }, {}, ['soon']],
  ['blank story', { story: { vi: '   ', en: '' } }, {}, ['soon']],
];

describe('decision table: home sections shown for each single fact', () => {
  for (const [name, shopPatch, menuPatch, expected] of TABLE) {
    test(name, () => {
      const pages = render(shopPatch, menuPatch);
      for (const file of ['index.html', 'en/index.html']) {
        const html = pages[file];
        for (const [sec, re] of Object.entries(HOME)) assert.equal(re.test(html), expected.includes(sec), `${file}: section "${sec}" ${expected.includes(sec) ? 'missing' : 'shown'} for "${name}"`);
      }
    });
  }
});

describe('decision table: the "posted soon" line (menu known × address or hours known)', () => {
  const rows = [
    [false, false, 'all'],
    [true, false, 'place'],
    [false, true, 'menu'],
    [true, true, null],
  ];
  for (const [menu, place, kind] of rows) {
    test(`menu ${menu}, place ${place} -> ${kind ?? 'no line'}`, () => {
      const pages = render(place ? HOURS : {}, menu ? ONE_DRINK : {});
      assert.equal(soonKind(known({ ...EMPTY_SHOP, ...(place ? HOURS : {}) }, { ...EMPTY_MENU, ...(menu ? ONE_DRINK : {}) })), kind);
      for (const lang of ['vi', 'en']) {
        const html = pages[lang === 'vi' ? 'index.html' : 'en/index.html'];
        for (const k of ['all', 'menu', 'place']) assert.equal(html.includes(S[lang].soon[k]), k === kind, `${lang} ${k}`);
      }
    });
  }
  test('the five drawn cups join the line only while no drink is featured', () => {
    assert.match(render()['index.html'], /<ul class="cups"/);
    assert.doesNotMatch(render(HOURS, FEATURED)['index.html'], /<ul class="cups"/);
    assert.doesNotMatch(render({}, FEATURED)['index.html'], /<ul class="cups"/);
  });
});

describe('decision table: the values in "Về Oola" (one card per confirmed fact)', () => {
  const rows = [
    ['sugar or ice levels', {}, OPTIONS, [S.vi.v1[0]]],
    ['brewed on the day', { brewedDaily: true }, {}, [S.vi.v2[0]]],
    ['seats', { seating: 'Mười chỗ thử' }, {}, [S.vi.v3[0]]],
    ['size levels only', {}, { options: { sugar: [], ice: [], size: [{ vi: 'Lớn', en: 'Large' }] } }, []],
    ['all three', { brewedDaily: true, seating: 'Mười chỗ thử' }, OPTIONS, [S.vi.v1[0], S.vi.v2[0], S.vi.v3[0]]],
  ];
  for (const [name, s, m, cards] of rows) {
    test(name, () => {
      const html = render(s, m)['index.html'];
      for (const v of [S.vi.v1[0], S.vi.v2[0], S.vi.v3[0]]) assert.equal(html.includes(`<h3>${v}</h3>`), cards.includes(v), v);
      if (cards.length) assert.match(html, new RegExp(`class="vals vals-${cards.length}"`));
    });
  }
  test('"Pha theo ý bạn" says "ly vừa hay ly lớn" only when sugar, ice and size are all given', () => {
    assert.doesNotMatch(render({}, OPTIONS)['index.html'], /ly vừa hay ly lớn/);
    const all = { options: { sugar: [0, 100], ice: [{ vi: 'Ít đá', en: 'Less ice' }], size: [{ vi: 'Lớn', en: 'Large' }] } };
    assert.match(render({}, all)['index.html'], /ly vừa hay ly lớn/);
  });
});

describe('decision table: menu and find pages', () => {
  test('menu: empty -> the soon line and no rows; one drink -> rows, no group nav; two groups -> group nav', () => {
    const empty = render()['thuc-don.html'];
    assert.match(empty, new RegExp(S.vi.soon.menu));
    assert.doesNotMatch(empty, /data-item|class="legend"|class="side"|class="tops"/);
    const one = render({}, ONE_DRINK)['thuc-don.html'];
    assert.equal((one.match(/data-item/g) || []).length, 1);
    assert.doesNotMatch(one, /class="side"|class="soon"/);
    const two = render({}, { categories: [...ONE_DRINK.categories, { id: 'b', vi: 'Nhóm hai', items: [{ vi: 'Ly hai' }] }] })['thuc-don.html'];
    assert.match(two, /<nav class="side"/);
  });
  test('menu: the options legend appears with options; toppings only with a menu', () => {
    assert.match(render({}, { ...ONE_DRINK, ...OPTIONS })['thuc-don.html'], /class="legend"><b>Pha theo ý bạn:<\/b> Đường: 0% · 50% · 100%\./);
    const tops = { toppings: [{ vi: 'Topping thử', price: 5000 }] };
    assert.doesNotMatch(render({}, tops)['thuc-don.html'], /class="tops"/);
    assert.match(render({}, { ...ONE_DRINK, ...tops })['thuc-don.html'], /class="tops"[\s\S]*\+5\.000đ/);
  });
  test('menu: a drink without a price shows no price at all (never a place-holder)', () => {
    const html = render({}, { categories: [{ id: 'a', vi: 'Nhóm', items: [{ vi: 'Ly không giá' }] }] })['thuc-don.html'];
    assert.doesNotMatch(html, /class="price"|\[GIÁ\]|xx\.000/);
  });
  const findRows = [
    ['nothing', {}, false],
    ['parking', { parking: 'Gửi xe thử' }, true],
    ['seating', { seating: 'Chỗ thử' }, true],
    ['facebook', { facebook: 'https://www.facebook.com/thu' }, true],
    ['phone', { phone: '0900 000 000' }, true],
  ];
  for (const [name, s, shown] of findRows) {
    test(`find page with ${name}: ${shown ? 'the facts card' : 'the soon line'}`, () => {
      const html = render(s)['tim-quan.html'];
      assert.equal(/<div class="w find">/.test(html), shown);
      assert.equal(html.includes(S.vi.soon.place), !shown);
    });
  }
  test('find page: the drawn map only beside a real Maps link; otherwise the stacked logo', () => {
    assert.doesNotMatch(render({ phone: '0900 000 000' })['tim-quan.html'], /class="map"/);
    assert.match(render({ phone: '0900 000 000' })['tim-quan.html'], /class="find-art"/);
    assert.match(render({ mapsLink: 'https://maps.app.goo.gl/thu123' })['tim-quan.html'], /<a class="map" href="https:\/\/maps\.app\.goo\.gl\/thu123" target="_blank" rel="noopener noreferrer">/);
  });
  test('header: "Chỉ đường" only once the address or a Maps link is known', () => {
    for (const f of ['index.html', 'thuc-don.html', 'tim-quan.html']) assert.doesNotMatch(render()[f].split('</header>')[0], /Chỉ đường/);
    assert.match(render({ address: 'Số 1' })['thuc-don.html'].split('</header>')[0], /google\.com\/maps\/search\/\?api=1&amp;query=S%E1%BB%91%201/);
  });
});

// ISTQB decision table: page (home, menu, find) x "its own facts are known" -> the description in <head>, which search
// results and link previews show. Error guessing: a preview that promises a menu, an address or opening hours while
// the page itself only says "posted soon"; a fact of one page switching the description of another.
describe('decision table: the description of a page promises only what the page shows', () => {
  const desc = (html) => html.match(/<meta name="description" content="([^"]*)">/)[1];
  const ogDesc = (html) => html.match(/<meta property="og:description" content="([^"]*)">/)[1];
  const PHONE = { phone: '0900 000 000' };
  const rows = [
    // page, the shop's facts, the menu, the description expected
    ['thuc-don.html', {}, {}, S.vi.soon.menu],
    ['en/menu.html', {}, {}, S.en.soon.menu],
    ['thuc-don.html', HOURS, {}, S.vi.soon.menu],
    ['thuc-don.html', {}, ONE_DRINK, S.vi.descriptions.menu],
    ['en/menu.html', {}, ONE_DRINK, S.en.descriptions.menu],
    ['tim-quan.html', {}, {}, `${S.vi.findLead} ${S.vi.soon.place}`],
    ['en/find-us.html', {}, {}, `${S.en.findLead} ${S.en.soon.place}`],
    ['tim-quan.html', {}, ONE_DRINK, `${S.vi.findLead} ${S.vi.soon.place}`],
    ['tim-quan.html', HOURS, {}, S.vi.descriptions.find],
    ['en/find-us.html', PHONE, {}, S.en.descriptions.find],
    ['index.html', {}, {}, S.vi.descriptions.home],
    ['en/index.html', HOURS, ONE_DRINK, S.en.descriptions.home],
  ];
  for (const [file, shop, menu, expected] of rows) {
    test(`${file} with ${JSON.stringify(Object.keys(shop))} and ${menu.categories ? 'a drink' : 'no menu'}`, () => {
      const html = render(shop, menu)[file];
      assert.equal(desc(html), expected);
      assert.equal(ogDesc(html), expected, 'the link preview says the same as the search result');
    });
  }
  test('with nothing given, no description speaks of a menu to read, of an address or of directions as if they were there', () => {
    const pages = render();
    for (const f of ['thuc-don.html', 'en/menu.html', 'tim-quan.html', 'en/find-us.html']) {
      assert.match(desc(pages[f]), /sẽ đăng sớm|will be posted soon/, f);
      assert.doesNotMatch(desc(pages[f]), /chỉ đường|directions|Thực đơn của Oola|The menu of Oola/, f);
    }
  });
});
