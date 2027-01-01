// Hidden-when-empty, as a decision table. ISTQB: decision table testing. Each row starts from the empty data, gives the
// shop exactly one fact (one condition true), renders every page in-process and checks which parts appear; every other
// part must stay out. So a fact that nobody gave can never leave a trace, not even a heading.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { layout, movedPage } from '../../src/templates/layout.mjs';
import { PAGE_LIST } from '../../src/templates/pages.mjs';
import { known } from '../../src/templates/lib.mjs';
import { S } from '../../src/templates/strings.mjs';

const json = (f) => JSON.parse(readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'));
const SITE = { ...json('data/site.json'), url: 'https://example.test/', basePath: '/' };
const EMPTY_SHOP = json('tests/fixtures/empty/shop.json');
const EMPTY_MENU = json('tests/fixtures/empty/menu.json');

const dataOf = (shopPatch = {}, menuPatch = {}) => {
  const shop = { ...structuredClone(EMPTY_SHOP), ...shopPatch };
  const menu = { ...structuredClone(EMPTY_MENU), ...menuPatch };
  return { site: SITE, shop, menu, known: known(shop, menu) };
};
/** Renders every page with this data: { 'index.html': html, ... }. */
const render = (s, m) => { const d = dataOf(s, m); return Object.fromEntries(PAGE_LIST.map((p) => [p.file, layout(d, p, p.render(d))])); };

const group = (item, o = {}) => ({ categories: [{ id: 'tra', vi: 'Trà thử', en: 'Test tea', items: [{ vi: 'Ly Thử', en: 'Test Drink', price: 30000, core: 'sua', ...item }], ...o }] });
const HOURS = { hours: [{ days: [0, 1, 2, 3, 4, 5, 6], vi: 'Mỗi ngày', en: 'Every day', open: '08:00', close: '22:00' }] };

/** What each part looks like in the home page's HTML. */
const HOME = {
  menuButton: /<p class="nuts"><a class="nut" href="(thuc-don|menu)\.html">/,
  directions: /class="nut( phu)?" href="https:\/\/(maps\.app|www\.google)/,
  dishOfDay: /id="mon-cua-ngay"/,
  shelf: /id="ke-t"/,
  fresh: /id="mon-moi"/,
  sweet: /id="ngot-t"/,
  toppings: /id="topping"/,
  tray: /id="hai-ly"/,
  pan: /id="chu-quan"/,
  place: /id="quan"/,
  facts: /<ul class="ds">/,
  status: /data-hours-status/,
  legal: /class="chan phap-ly"/,
  zalo: /zalo\.me/,
  facebook: /facebook\.com/,
  phoneBar: /<nav class="day"[\s\S]*href="tel:/,
  closingShelf: /class="ke-cuoi /,
};

// condition (one fact given) -> the parts of the home page that must appear; all others must not
const TABLE = [
  ['nothing', {}, {}, []],
  ['area', { area: 'Khu Thử' }, {}, ['place']],
  ['line', { line: { vi: 'Câu thử', en: 'Test line' } }, {}, []],
  ['address', { address: 'Số 1 Đường Thử' }, {}, ['directions', 'place', 'facts', 'legal']],
  ['mapsLink', { mapsLink: 'https://maps.app.goo.gl/thu123' }, {}, ['directions', 'place']],
  ['phone', { phone: '0900 000 000' }, {}, ['place', 'facts', 'legal', 'phoneBar']],
  ['zalo', { zalo: 'https://zalo.me/0900000000' }, {}, ['place', 'facts', 'zalo']],
  ['facebook', { facebook: 'https://www.facebook.com/thu' }, {}, ['place', 'facts', 'facebook']],
  ['legalName', { legalName: 'Hộ kinh doanh Thử' }, {}, ['legal']],
  ['hours', HOURS, {}, ['place', 'facts', 'status']],
  ['parking', { parking: 'Gửi xe thử' }, {}, ['place', 'facts']],
  ['seating', { seating: 'Mười chỗ thử' }, {}, ['place', 'facts']],
  ['holidays without hours', { holidays: 'Tết' }, {}, []],
  ['tray', { tray: true }, {}, ['tray']],
  ['tray false', { tray: false }, {}, []],
  ['pan', { pan: true }, {}, ['pan']],
  ['pan false', { pan: false }, {}, []],
  ['a dish', {}, group({}), ['menuButton', 'dishOfDay']],
  ['a dish without a ring core', {}, group({ core: null }), ['menuButton']],
  ['a dish on the shelf', {}, group({ shelf: true, cup: 'tran-chau' }), ['menuButton', 'dishOfDay', 'shelf', 'closingShelf']],
  ['a dish with a drawn cup, not on the shelf', {}, group({ cup: 'tran-chau' }), ['menuButton', 'dishOfDay', 'closingShelf']],
  ['a new dish', {}, group({ new: true }), ['menuButton', 'dishOfDay', 'fresh']],
  ['toppings', {}, group({}, { addOn: true }), ['menuButton', 'toppings']],
  ['sugar levels', {}, { options: { sugar: [0, 50, 100], ice: [] } }, ['sweet']],
  ['ice levels only', {}, { options: { sugar: [], ice: [0, 50, 100] } }, []],
  ['place-holder phone "[SỐ ĐIỆN THOẠI]"', { phone: '[SỐ ĐIỆN THOẠI]' }, {}, []],
  ['place-holder address "[ĐỊA CHỈ]"', { address: { vi: '[ĐỊA CHỈ]', en: null } }, {}, []],
  ['place-holder legal name "[TÊN HỘ KINH DOANH]"', { legalName: '[TÊN HỘ KINH DOANH]' }, {}, []],
  ['blank area', { area: { vi: '   ', en: '' } }, {}, []],
];

describe('decision table: parts of the home page shown for each single fact', () => {
  for (const [name, shopPatch, menuPatch, expected] of TABLE) {
    test(name, () => {
      const pages = render(shopPatch, menuPatch);
      for (const file of ['index.html', 'en/index.html']) for (const [part, re] of Object.entries(HOME)) assert.equal(re.test(pages[file]), expected.includes(part), `${file}: "${part}" ${expected.includes(part) ? 'is missing' : 'is shown'} for "${name}"`);
    });
  }
});

const answerOf = (html, id) => (html.match(new RegExp(`<h2 class="dap[^"]*" id="${id}">([\\s\\S]*?)</h2>`)) || ['', ''])[1].replace(/<[^>]+>/g, '');
const callOf = (html, id) => (html.match(new RegExp(`<p class="goi">([^<]+)</p><h2 class="dap[^"]*" id="${id}">`)) || ['', ''])[1];

describe('the block "where": the answer names the area once it is known, a list once there is more', () => {
  test('only the area: “Quán ở đâu nhỉ?”, "Quán ở Khu Thử." and no list', () => {
    const html = render({ area: 'Khu Thử' })['index.html'];
    assert.equal(callOf(html, 'quan-t'), '“Quán ở đâu nhỉ?”');
    assert.equal(answerOf(html, 'quan-t'), 'Quán ở Khu Thử.');
    assert.doesNotMatch(html, /class="ds"/);
    assert.equal(answerOf(render({ area: 'Khu Thử' })['en/index.html'], 'quan-t'), 'Oola is in Khu Thử.');
  });
  test('with an address: the same answer and the address under it; a link in the header and in the footer', () => {
    const html = render({ area: 'Khu Thử', address: { vi: 'Số 1 Đường Thử', en: '1 Test Street' } })['index.html'];
    assert.equal(answerOf(html, 'quan-t'), 'Quán ở Khu Thử.');
    assert.match(html, /<ul class="ds"><li><svg [^>]*>[\s\S]*?<\/svg><span>Số 1 Đường Thử<\/span><\/li><\/ul>/);
    assert.equal((html.match(/href="#quan"/g) || []).length, 2);
  });
  test('a fact but no area: the answer names no place it was not given', () => {
    const pages = render({ phone: '0900 000 000' });
    assert.equal(answerOf(pages['index.html'], 'quan-t'), 'Oola ở đây!');
    assert.equal(answerOf(pages['en/index.html'], 'quan-t'), 'Oola is right here!');
  });
  test('every fact brings one row, in the order address, hours, phone, Zalo, Facebook, parking, seating', () => {
    const html = render({ address: 'Số 1 Đường Thử', ...HOURS, phone: '0900 000 000', zalo: 'https://zalo.me/0900000000', facebook: 'https://www.facebook.com/thu', parking: 'Gửi xe thử', seating: 'Mười chỗ thử' })['index.html'];
    const rows = [...html.match(/<ul class="ds">[\s\S]*?<\/ul>/)[0].matchAll(/<li><svg [^>]*>[\s\S]*?<\/svg><span>([\s\S]*?)<\/span><\/li>/g)].map((m) => m[1].replace(/<span class="sr-only">[^<]*<\/span>/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' '));
    assert.deepEqual(rows, ['Số 1 Đường Thử', 'Mở cửa 08:00 – 22:00', '0900 000 000', 'Nhắn Zalo', 'Facebook của quán', 'Gửi xe thử', 'Mười chỗ thử']);
  });
  test('one row for every day needs no day names; two rows do', () => {
    assert.doesNotMatch(render(HOURS)['index.html'], /Mỗi ngày/);
    const two = { hours: [{ ...HOURS.hours[0], days: [1], vi: 'Thứ Hai', en: 'Monday' }, { ...HOURS.hours[0], days: [2], vi: 'Thứ Ba', en: 'Tuesday' }] };
    assert.match(render(two)['index.html'], /Mở cửa 08:00 – 22:00 <small>Thứ Hai<\/small>/);
  });
  test('the old address of the find-us page leads to the block, or to the home page while there is none', () => {
    assert.match(movedPage(dataOf({ area: 'Khu Thử' }), { lang: 'vi' }), /content="0; url=index\.html#quan"/);
    assert.match(movedPage(dataOf(), { lang: 'en' }), /content="0; url=index\.html"/);
  });
});

describe('decision table: links in the header, the footer and the phone bar follow the blocks', () => {
  test('nothing known: only the menu, the other language and the two bar links', () => {
    const html = render()['index.html'];
    assert.doesNotMatch(html, /#mon-moi|#topping|#quan/);
    assert.equal((html.match(/<nav class="day"[\s\S]*?<\/nav>/)[0].match(/<li>/g) || []).length, 2);
  });
  test('the third link of the bar: the new drinks, and the phone instead once it is known', () => {
    const bar = (s) => render(s, group({ new: true }))['thuc-don.html'].match(/<nav class="day"[\s\S]*?<\/nav>/)[0];
    assert.match(bar({}), /href="index\.html#mon-moi"/);
    assert.match(bar({ phone: '0900 000 000' }), /href="tel:\+84900000000"/);
    assert.doesNotMatch(bar({ phone: '0900 000 000' }), /#mon-moi/);
  });
  test('the second button of the home page: directions once a map is known, else the new drinks', () => {
    assert.match(render({}, group({ new: true }))['index.html'], /<a class="nut phu" href="#mon-moi">Món mới<\/a>/);
    assert.match(render({ address: 'Số 1' }, group({ new: true }))['index.html'], /<a class="nut phu" href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&amp;query=S%E1%BB%91%201"/);
  });
});

describe('decision table: the menu page', () => {
  test('no menu: one line, no rows; one group: rows and no jump buttons; two groups: jump buttons', () => {
    const empty = render()['thuc-don.html'];
    assert.match(empty, new RegExp(S.vi.soonMenu));
    assert.doesNotMatch(empty, /class="dong"|class="chips"/);
    const one = render({}, group({}))['thuc-don.html'];
    assert.equal((one.match(/class="dong"/g) || []).length, 1);
    assert.doesNotMatch(one, /class="chips"/);
    const two = render({}, { categories: [...group({}).categories, { id: 'b', vi: 'Nhóm hai', items: [{ vi: 'Ly Hai' }] }] })['thuc-don.html'];
    assert.equal((two.match(/<nav class="chips"[\s\S]*?<\/nav>/)[0].match(/<a /g) || []).length, 2);
  });
  const rows = [
    ['no star, no new', {}, false, false],
    ['a star', { star: true }, true, false],
    ['a new dish', { new: true }, false, true],
    ['both', { star: true, new: true }, true, true],
  ];
  for (const [name, item, star, fresh] of rows) {
    test(`the legend with ${name}`, () => {
      const html = render({}, group(item))['thuc-don.html'];
      assert.equal(/class="chu-giai"[^\n]*Nên thử/.test(html), star);
      assert.equal(/class="chu-giai"[^\n]*Món mới/.test(html), fresh);
    });
  }
  test('the legend is a list with one entry for each mark; its sample of the label "new" is not read out before the words that explain it', () => {
    const html = render({}, group({ star: true, new: true }))['thuc-don.html'];
    assert.match(html, /<ul class="chu-giai"><li><svg class="bt-sao"[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg> Nên thử<\/li><li><span class="nhan-giot" aria-hidden="true">Mới<\/span> Món mới<\/li><\/ul>/);
    assert.match(render({}, group({ new: true }))['en/menu.html'], /<ul class="chu-giai"><li><span class="nhan-giot" aria-hidden="true">New<\/span> New drinks<\/li><\/ul>/);
    assert.doesNotMatch(render({}, group({}))['thuc-don.html'], /chu-giai/);
    assert.match(render({}, group({ new: true }))['thuc-don.html'], /<b class="ten">Ly Thử<\/b> <span class="nhan-giot">Mới<\/span>/, 'on the row of the dish the label itself is read');
  });
  test('the number of dishes is said from two dishes up; one dish gets the sentence without a number, in the answer of the menu and on the button of the shelf', () => {
    const dishes = (n) => ({ categories: [{ id: 'tra', vi: 'Trà thử', en: 'Test tea', items: Array.from({ length: n }, (_, i) => ({ vi: `Ly ${i + 1}`, en: `Drink ${i + 1}`, price: 30000, core: 'sua', cup: 'tran-chau', shelf: true })) }, { id: 't', vi: 'Topping', addOn: true, items: [{ vi: 'A', price: 5000 }, { vi: 'B', price: 5000 }] }] });
    const answer = (html) => html.match(/<h1 class="goi-dap" id="thuc-don-t">[\s\S]*?<span class="dap">([\s\S]*?)<\/span><\/h1>/)[1].replace(/<[^>]+>/g, '');
    const shelfButton = (html) => html.match(/<section class="ke [\s\S]*?<p class="nuts"><a class="nut phu" href="[^"]+">([^<]+)<\/a><\/p>/)[1];
    const [one, two] = [render({}, dishes(1)), render({}, dishes(2))];
    assert.deepEqual([answer(one['thuc-don.html']), answer(one['en/menu.html'])], ['Mời bạn chọn.', 'Take your pick.']);
    assert.deepEqual([shelfButton(one['index.html']), shelfButton(one['en/index.html'])], ['Xem thực đơn', 'See the menu']);
    assert.deepEqual([answer(two['thuc-don.html']), answer(two['en/menu.html'])], ['2 món, mời bạn chọn.', '2 drinks and snacks. Take your pick.']);
    assert.deepEqual([shelfButton(two['index.html']), shelfButton(two['en/index.html'])], ['Xem cả 2 món', 'See all 2 drinks and snacks']);
    for (const html of Object.values(one)) assert.doesNotMatch(html.replace(/<script[\s\S]*?<\/script>/g, ''), /\b1 (món|drinks)\b/);
  });
  test('sizes: two prices and their heading only with a large price; one price otherwise', () => {
    const sizes = [{ vi: 'Ly vừa', en: 'Regular' }, { vi: 'Ly lớn', en: 'Large' }];
    const one = render({}, { ...group({}), sizes })['thuc-don.html'];
    assert.doesNotMatch(one, /Ly vừa|hai-co/);
    const two = render({}, { ...group({ priceLarge: 37000 }), sizes })['thuc-don.html'];
    assert.match(two, /hai-co[\s\S]*Ly vừa[\s\S]*Ly lớn[\s\S]*30\.000đ[\s\S]*37\.000đ/);
    // each price names its size: a screen reader does not hear the head of the columns, a narrow column shows the name
    assert.match(two, /<span class="gia"><span class="co sr-only">Ly vừa<\/span> 30\.000đ<\/span><span class="gia"><span class="co sr-only">Ly lớn<\/span> 37\.000đ<\/span>/);
    const en = render({}, { ...group({ priceLarge: 37000 }), sizes })['en/menu.html'];
    assert.match(en, /<span class="co sr-only">Regular<\/span> 30\.000đ[\s\S]*<span class="co sr-only">Large<\/span> 37\.000đ/);
    assert.doesNotMatch(one, /class="co /);
    // a dish with no large price in a two-size group shows no size name without a price
    const mixed = group({ priceLarge: 37000 });
    mixed.categories[0].items.push({ vi: 'Ly Hai', en: 'Test Two', price: 28000, core: 'sua' });
    const m = render({}, { ...mixed, sizes })['thuc-don.html'];
    assert.match(m, /Ly Hai[\s\S]*<span class="gia"><span class="co sr-only">Ly vừa<\/span> 28\.000đ<\/span><span class="gia"><\/span>/);
  });
  test('sugar and ice levels and the price note only when given', () => {
    assert.doesNotMatch(render({}, group({}))['thuc-don.html'], /ngotda|ghi-chu/);
    const html = render({}, { ...group({}), options: { sugar: [0, 50, 100], ice: [] }, note: 'Ghi chú thử' })['thuc-don.html'];
    assert.match(html, /Ngọt<\/span><span class="muc"><span>0%<\/span><span>50%<\/span><span>100%<\/span>/);
    assert.doesNotMatch(html, /<span class="nhan">Đá<\/span>/);
    assert.match(html, /class="chan ghi-chu">Ghi chú thử/);
  });
  test('a dish without a price shows no price; a topping shows "+"; a dish without a core gets an empty ring', () => {
    assert.doesNotMatch(render({}, group({ price: null }))['thuc-don.html'], /class="gia"/);
    assert.match(render({}, group({}, { addOn: true }))['thuc-don.html'], /class="gia">\+30\.000đ/);
    assert.match(render({}, group({ core: null }))['thuc-don.html'], /class="vong rong"/);
  });
  test('English pages: the English name first, the Vietnamese one under it; a dish without English stays Vietnamese', () => {
    const html = render({}, group({}))['en/menu.html'];
    assert.match(html, /<b class="ten">Test Drink<\/b>/);
    assert.match(html, /<small class="en" lang="vi">Ly Thử<\/small>/);
    assert.match(render({}, group({ en: null }))['en/menu.html'], /<b class="ten" lang="vi">Ly Thử<\/b>/);
  });
});

describe('toppings on the home page: one sentence and one price tag when all cost the same, else a price each', () => {
  const two = (a, b) => ({ categories: [{ id: 't', vi: 'Topping', addOn: true, items: [{ vi: 'A', price: a }, { vi: 'B', price: b }] }] });
  test('same price', () => {
    const html = render({}, two(10000, 10000))['index.html'];
    assert.equal(callOf(html, 'them-t'), '“Thêm gì vào ly?”');
    assert.equal(answerOf(html, 'them-t'), 'Topping nào cũng 10.000đ.');
    assert.deepEqual(html.match(/[^>]*\+10\.000đ/g), ['+10.000đ']);
    assert.match(html, /<span class="the-gia">\+10\.000đ<\/span><\/div>/);
    assert.doesNotMatch(html.match(/<ul class="la-o">[\s\S]*?<\/ul>/)[0], /class="gia"/);
    assert.equal(answerOf(render({}, two(10000, 10000))['en/index.html'], 'them-t'), 'Every topping is 10.000đ.');
  });
  test('two prices', () => {
    const html = render({}, two(10000, 12000))['index.html'];
    assert.equal(answerOf(html, 'them-t'), 'Thêm topping nhé.');
    assert.doesNotMatch(html, /Topping nào cũng|class="the-gia"/);
    assert.match(html, /<b class="gia">\+10\.000đ<\/b>[\s\S]*<b class="gia">\+12\.000đ<\/b>/);
    assert.equal(answerOf(render({}, two(10000, 12000))['en/index.html'], 'them-t'), 'Add a topping.');
  });
  test('a topping without a price: no sentence about a price, no tag', () => {
    const html = render({}, two(10000, null))['index.html'];
    assert.equal(answerOf(html, 'them-t'), 'Thêm topping nhé.');
    assert.doesNotMatch(html, /class="the-gia"/);
  });
  test('the tiles take the charcoal, the lamp amber and the copper in turn', () => {
    const six = { categories: [{ id: 't', vi: 'Topping', addOn: true, items: Array.from({ length: 7 }, (_, i) => ({ vi: `T${i}`, price: 10000 })) }] };
    assert.deepEqual([...render({}, six)['index.html'].matchAll(/<li class="o-la (o-[a-z]+)">/g)].map((m) => m[1]), ['o-dem', 'o-den', 'o-dong', 'o-den', 'o-dong', 'o-dem', 'o-dem']);
  });
});

describe('the dish of the day: there with one dish that has a ring core, a button only when there is another to show', () => {
  const dishes = (...items) => ({ categories: [{ id: 'tra', vi: 'Trà thử', en: 'Test tea', items: items.map((item, i) => ({ vi: `Ly Thử ${i + 1}`, en: `Test Drink ${i + 1}`, price: 30000 + i * 1000, core: 'sua', ...item })) }, { id: 't', vi: 'Topping', addOn: true, items: [{ vi: 'Trân châu thử', price: 10000, core: 'tran-chau' }] }] });
  const choicesIn = (html) => JSON.parse(html.match(/<script type="application\/json" id="dish-data">([\s\S]*?)<\/script>/)[1]);
  test('no dish with a core outside the toppings: no block, no data, no button', () => {
    for (const html of Object.values(render({}, dishes({ core: null }, { core: null })))) assert.doesNotMatch(html, /mon-cua-ngay|dish-data|data-dish|doi-mon|<template|<button/);
  });
  test('one dish: it stands in the O; nothing to change it for, so no button, no room kept for one, no data', () => {
    const pages = render({}, dishes({}));
    const html = pages['index.html'];
    assert.equal(callOf(html, 'mon-ngay-t'), '“Chưa biết chọn gì?”');
    assert.equal(answerOf(html, 'mon-ngay-t'), 'Món của ngày đây!');
    assert.match(html, /<div class="oola-lon"><img class="ruot" src="assets\/art\/ruot-sua\.svg"/);
    assert.match(html, /<a href="thuc-don\.html#mon-ly-thu-1" data-dish-link>Ly Thử 1<\/a><\/p><p class="gia" data-dish-price>30\.000đ<\/p>/);
    for (const [file, words] of [['index.html', S.vi.dishButton], ['en/index.html', S.en.dishButton]]) {
      assert.doesNotMatch(pages[file], /dish-data|data-dish-of-day|data-dish-change|doi-mon|<template|<button/, file);
      assert.equal(pages[file].includes(words), false, file);
    }
  });
  test('several dishes: the data holds each one in the order of the menu, never a topping, never a dish without a core', () => {
    const pages = render({}, dishes({}, { core: null }, { core: 'xoai', desc: { vi: 'Xoài thử', en: 'Test mango' } }, { en: null }));
    const html = pages['index.html'];
    for (const [file, words] of [['index.html', 'Đổi món khác'], ['en/index.html', 'Show another pick']]) {
      assert.match(pages[file], /<div class="oola-lon" data-dish-of-day>/, file);
      assert.match(pages[file], new RegExp(`<p class="nuts" data-dish-change><template><button class="nut doi-mon" type="button"><svg [^>]*aria-hidden="true"[^>]*>(<path [^>]+/>)+</svg>${words}</button></template></p>`), file);
      assert.equal(pages[file].split(words).length - 1, 1, `${file}: the words stand on the button alone`);
    }
    assert.deepEqual(choicesIn(html), [
      { core: 'assets/art/ruot-sua.svg', href: 'thuc-don.html#mon-ly-thu-1', name: 'Ly Thử 1', price: '30.000đ', made: '' },
      { core: 'assets/art/ruot-xoai.svg', href: 'thuc-don.html#mon-ly-thu-3', name: 'Ly Thử 3', price: '32.000đ', made: 'Xoài thử' },
      { core: 'assets/art/ruot-sua.svg', href: 'thuc-don.html#mon-ly-thu-4', name: 'Ly Thử 4', price: '33.000đ', made: '' },
    ]);
    assert.deepEqual(choicesIn(pages['en/index.html']), [
      { core: '../assets/art/ruot-sua.svg', href: 'menu.html#mon-ly-thu-1', name: 'Test Drink 1', other: 'Ly Thử 1', price: '30.000đ', made: '' },
      { core: '../assets/art/ruot-xoai.svg', href: 'menu.html#mon-ly-thu-3', name: 'Test Drink 3', other: 'Ly Thử 3', price: '32.000đ', made: 'Test mango' },
      { core: '../assets/art/ruot-sua.svg', href: 'menu.html#mon-ly-thu-4', name: 'Ly Thử 4', nameLang: 'vi', price: '33.000đ', made: '' },
    ]);
  });
  test('without the script: the first dish the shop stars, else the first dish', () => {
    assert.match(render({}, dishes({}, { star: true }, { star: true }))['index.html'], /data-dish-link>Ly Thử 2<\/a>/);
    assert.match(render({}, dishes({}, {}, {}))['index.html'], /data-dish-link>Ly Thử 1<\/a>/);
    assert.match(render({}, dishes({ core: null, star: true }, {}, {}))['index.html'], /data-dish-link>Ly Thử 2<\/a>/);
  });
});

describe('a new dish on its line: its cup and its core when they are drawn, either one alone, else an empty ring; its name always at the same place', () => {
  const fresh = (item) => render({}, group({ new: true, ...item }))['index.html'].match(/<section class="moira [\s\S]*?<\/section>/)[0];
  const onTheLine = (html) => html.match(/<span class="san">([\s\S]*?)<\/span><div class="chu">/)[1];
  const rows = [
    ['a cup and a core', { cup: 'tran-chau' }, /^<img class="ly" src="assets\/art\/ly-tran-chau\.svg" width="300" height="520" alt=""[^>]*><img class="ruot" src="assets\/art\/ruot-sua\.svg" width="100" height="100" alt=""[^>]*>$/],
    ['a core alone', {}, /^<img class="ruot" src="assets\/art\/ruot-sua\.svg" width="100" height="100" alt=""[^>]*>$/],
    ['a cup alone', { cup: 'tran-chau', core: null }, /^<img class="ly" src="assets\/art\/ly-tran-chau\.svg" width="300" height="520" alt=""[^>]*>$/],
    ['neither', { core: null }, /^<span class="vong rong"><\/span>$/],
    ['a place-holder for both', { core: '[RUỘT]', cup: '[LY]' }, /^<span class="vong rong"><\/span>$/],
  ];
  for (const [name, item, drawn] of rows) {
    test(name, () => {
      const html = fresh(item);
      assert.match(onTheLine(html), drawn);
      assert.equal((html.match(/<span class="san">/g) || []).length, 1);
      assert.match(html, /<div class="chu"><span class="nhan-giot">Mới<\/span><h3 class="ten">Ly Thử<\/h3><b class="gia">30\.000đ<\/b><\/div>/);
    });
  }
});

describe('the closing shelf above the footer: up to three different drawn cups, on every page that has a menu', () => {
  const cups = (...names) => ({ categories: [{ id: 'tra', vi: 'Trà thử', items: names.map((cup, i) => ({ vi: `Ly ${i}`, price: 30000, core: 'sua', cup })) }] });
  const shelfCups = (html) => [...(html.match(/<div class="ke-cuoi [\s\S]*?<\/div>/) || [''])[0].matchAll(/art\/ly-([a-z-]+)\.svg/g)].map((m) => m[1]);
  test('none without a drawn cup; the first, the middle and the last of many; the same cup never twice', () => {
    assert.deepEqual(shelfCups(render({}, cups(null, null))['index.html']), []);
    assert.deepEqual(shelfCups(render({}, cups('tran-chau', 'tran-chau'))['index.html']), ['tran-chau']);
    assert.deepEqual(shelfCups(render({}, cups('tran-chau', 'matcha-xoai', 'o-long-le-chi', 'o-long-sen-vang', 'cacao-kem-man'))['thuc-don.html']), ['tran-chau', 'o-long-le-chi', 'cacao-kem-man']);
  });
  test('it is decoration: hidden as a whole from a screen reader, no picture with a name, nothing to press', () => {
    for (const html of Object.values(render({}, cups('tran-chau', 'matcha-xoai')))) {
      const shelf = html.match(/<div class="ke-cuoi [\s\S]*?<\/div>/)[0];
      assert.match(shelf, /^<div class="ke-cuoi nen-sua" aria-hidden="true"><ul class="hop">/);
      assert.equal((shelf.match(/<img /g) || []).length, 4);
      assert.equal((shelf.match(/ alt=""/g) || []).length, 4);
      assert.doesNotMatch(shelf, /<a\b|<button|tabindex|href=/);
    }
  });
});

describe('Pan and the map: on the home page alone, straight before the block "where"', () => {
  const sections = (html) => [...html.matchAll(/<section class="([a-z-]+)/g)].map((m) => m[1]);
  test('with and without the parts around it', () => {
    for (const file of ['index.html', 'en/index.html']) {
      assert.deepEqual(sections(render({ pan: true })[file]), ['mo-dau', 'pan'], file);
      assert.deepEqual(sections(render({ pan: true, tray: true, area: 'Khu Thử' })[file]), ['mo-dau', 'khay', 'pan', 'quan'], file);
    }
  });
  test('its stylesheet after the main one and its script, on the two home pages and nowhere else', () => {
    const pages = render({ pan: true, area: 'Khu Thử' }, group({}));
    for (const [file, html] of Object.entries(pages)) {
      if (!file.endsWith('index.html')) assert.doesNotMatch(html, /\bpan\b|chu-quan/i, file);
      else assert.match(html, /<link rel="stylesheet" href="(\.\.\/)?assets\/main\.css">\n<link rel="stylesheet" href="(\.\.\/)?assets\/pan\.css">\n<script src="(\.\.\/)?assets\/site\.js"><\/script>\n<script src="(\.\.\/)?assets\/pan\.js" defer><\/script>/, file);
    }
    for (const html of Object.values(render({ area: 'Khu Thử' }, group({})))) assert.doesNotMatch(html, /assets\/pan/);
  });
  test('the two other shops by their names, this one marked; the names stay Vietnamese on the English page', () => {
    const names = (html) => [...html.match(/<ul class="pan-quan">[\s\S]*?<\/ul>/)[0].matchAll(/<span class="pan-ten">([\s\S]*?)<\/span><\/li>/g)].map((m) => m[1]);
    const pages = render({ pan: true });
    assert.deepEqual(names(pages['index.html']), ['<span>Xô Đây</span>', '<span>Oola Ecopark</span> <em>quán này</em>', '<span>Bánh Mì Hội An</span>']);
    assert.deepEqual(names(pages['en/index.html']), ['<span lang="vi">Xô Đây</span>', '<span lang="vi">Oola Ecopark</span> <em>this shop</em>', '<span lang="vi">Bánh Mì Hội An</span>']);
    for (const html of Object.values(pages)) assert.doesNotMatch(html, /pand/i, 'she is called Pan, nothing longer');
  });
  test('the legend of the Ecopark side: six rows, each the colour and the name of a place around the three shops', () => {
    const rows = (html) => [...html.match(/<div class="pan-cg"><b>Ecopark<\/b><ul>([\s\S]*?)<\/ul>/)[1].matchAll(/<li><i class="m-(\w+)"><\/i><span>([^<]+)<\/span><\/li>/g)].map((m) => [m[1], m[2]]);
    const pages = render({ pan: true });
    assert.deepEqual(rows(pages['index.html']), [['k5', 'Khu có ba quán'], ['nuoc', 'Hồ Thiên Nga'], ['k4', 'West Bay'], ['v2', 'Aqua Bay'], ['k1', 'Sân bóng Edison'], ['truong', 'Trường Edison']]);
    assert.deepEqual(rows(pages['en/index.html']), [['k5', 'Our three shops'], ['nuoc', 'Swan Lake'], ['k4', 'West Bay'], ['v2', 'Aqua Bay'], ['k1', 'Edison football pitch'], ['truong', 'Edison School']]);
  });
});

// Error guessing: a preview that promises a menu or a place which the page itself does not show.
describe('titles and descriptions promise only what the page shows', () => {
  const desc = (html) => html.match(/<meta name="description" content="([^"]*)">/)[1];
  const og = (html) => html.match(/<meta property="og:description" content="([^"]*)">/)[1];
  const title = (html) => html.match(/<title>([^<]*)<\/title>/)[1];
  const rows = [
    ['thuc-don.html', {}, {}, S.vi.soonMenu, 'Thực đơn · Oola'],
    ['en/menu.html', {}, {}, S.en.soonMenu, 'Menu · Oola'],
    ['thuc-don.html', { area: 'Khu Thử' }, group({}), S.vi.menuDescription, 'Thực đơn · Oola Khu Thử'],
    ['index.html', {}, {}, 'Oola: Một ngụm, ô la!', 'Oola · Một ngụm, ô la!'],
    ['index.html', { area: 'Khu Thử', line: { vi: 'Câu thử', en: 'Test line' } }, group({}), `Oola Khu Thử: Câu thử. ${S.vi.homeDescription}`, 'Oola Khu Thử · Câu thử'],
    ['en/index.html', { line: { vi: 'Câu thử', en: 'Test line' } }, {}, 'Oola: Test line.', 'Oola · Test line'],
  ];
  for (const [file, shop, menu, expected, head] of rows) {
    test(`${file} with ${JSON.stringify(Object.keys(shop))} and ${menu.categories ? 'a dish' : 'no menu'}`, () => {
      const html = render(shop, menu)[file];
      assert.equal(desc(html), expected);
      assert.equal(og(html), expected, 'the link preview says the same as the search result');
      assert.equal(title(html), head);
    });
  }
});

describe('schema.org holds only given facts', () => {
  const ld = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  test('nothing given: name, tagline, addresses of the site', () => assert.deepEqual(Object.keys(ld(render()['index.html'])).sort(), ['@context', '@type', 'image', 'logo', 'name', 'slogan', 'url']));
  test('the area alone is a locality, never a street', () => assert.deepEqual(ld(render({ area: 'Khu Thử' })['index.html']).address, { '@type': 'PostalAddress', addressLocality: 'Khu Thử', addressCountry: 'VN' }));
  test('the menu page carries the dishes with prices in VND', () => {
    const m = ld(render({}, group({}))['thuc-don.html']).hasMenu;
    assert.deepEqual(m.hasMenuSection[0].hasMenuItem[0], { '@type': 'MenuItem', name: 'Ly Thử', offers: { '@type': 'Offer', price: 30000, priceCurrency: 'VND' } });
  });
});
