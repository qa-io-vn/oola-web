// The data checks of src/templates/data.mjs. ISTQB: equivalence partitions (valid and invalid classes of each field)
// and boundary values (hours 00:00 / 23:59 / 24:00, days 0 / 6 / 7, levels 0 / 100 / 101, prices 500 / 499 / 10 000 000,
// phone 10 / 11 / 9 / 12 digits), plus URL schemes (only https, only the expected host; javascript:, data:, http: refused)
// and drawing names (never a path out of src/art/).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateShop, validateMenu, validateSite, siteUrlFrom, DataError, SHOP_KEYS, SHOP_TEXTS } from '../../src/templates/data.mjs';

const json = (f) => JSON.parse(readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'));
const EMPTY_SHOP = json('tests/fixtures/empty/shop.json');
const EMPTY_MENU = json('tests/fixtures/empty/menu.json');
const shop = (o) => ({ ...structuredClone(EMPTY_SHOP), ...o });
const menu = (o) => ({ ...structuredClone(EMPTY_MENU), ...o });
const ok = (fn, v) => assert.doesNotThrow(() => fn(v), JSON.stringify(v));
const bad = (fn, v, re) => assert.throws(() => fn(v), (e) => e instanceof DataError && (!re || re.test(e.message)), JSON.stringify(v));
const row = (o) => ({ days: [1], vi: 'Thứ Hai', en: 'Monday', open: '08:00', close: '22:00', ...o });
const cat = (items, o = {}) => ({ id: 'tra', vi: 'Trà', en: 'Tea', items, ...o });

describe('the committed data and both fixtures pass', () => {
  test('data/shop.json, data/menu.json, empty and filled fixtures', () => {
    ok(validateShop, json('data/shop.json'));
    ok(validateMenu, json('data/menu.json'));
    ok(validateShop, EMPTY_SHOP);
    ok(validateMenu, EMPTY_MENU);
    ok(validateShop, json('tests/fixtures/filled/shop.json'));
    ok(validateMenu, json('tests/fixtures/filled/menu.json'));
  });
});

describe('phone: Vietnamese numbers only', () => {
  for (const p of ['0912 345 678', '0912345678', '0912.345.678', '+84 912 345 678', '+84912345678', '0221 312 3456', null, '', '   ', '[SỐ ĐIỆN THOẠI]'])
    test(`accepts ${JSON.stringify(p)}`, () => ok(validateShop, shop({ phone: p })));
  for (const p of ['912345678', '0912 345 67', '0912 345 678 90', '+1 555 123 4567', '0912-345-678', 'gọi quán', '+84 0912 345 678x', 12345])
    test(`refuses ${JSON.stringify(p)}`, () => bad(validateShop, shop({ phone: p }), /phone/));
});

describe('hours: HH:MM 24-hour, days 0 (Sunday) to 6 (Saturday)', () => {
  for (const [open, close] of [['00:00', '23:59'], ['07:30', '22:30'], ['18:00', '02:00'], ['23:59', '00:00']])
    test(`accepts ${open}–${close}`, () => ok(validateShop, shop({ hours: [row({ open, close })] })));
  for (const t of ['24:00', '23:60', '7:30', '07:5', '0730', '07:30 ', '', null, '7h30', '[GIỜ MỞ]'])
    test(`refuses open ${JSON.stringify(t)}`, () => bad(validateShop, shop({ hours: [row({ open: t })] }), /HH:MM/));
  test('refuses opening and closing at the same time', () => bad(validateShop, shop({ hours: [row({ open: '08:00', close: '08:00' })] }), /same time/));
  for (const days of [[0], [6], [0, 1, 2, 3, 4, 5, 6]]) test(`accepts days ${JSON.stringify(days)}`, () => ok(validateShop, shop({ hours: [row({ days })] })));
  for (const days of [[], [7], [-1], [1.5], ['1'], null, 3]) test(`refuses days ${JSON.stringify(days)}`, () => bad(validateShop, shop({ hours: [row({ days })] }), /days/));
  test('refuses a day in two rows', () => bad(validateShop, shop({ hours: [row({ days: [1, 2] }), row({ days: [2, 3] })] }), /two rows/));
  test('refuses a row without its labels', () => bad(validateShop, shop({ hours: [row({ en: '' })] }), /labels/));
  test('refuses hours that are not a list', () => bad(validateShop, shop({ hours: null }), /list/));
});

describe('links: https only, and only the expected host', () => {
  const cases = {
    zalo: { good: ['https://zalo.me/0900000000', 'https://zalo.me/ten-thu.vi-du'], bad: ['http://zalo.me/0900000000', 'https://zalo.me.evil.vn/x', 'https://evil.vn/zalo.me/x', 'javascript:alert(1)', 'zalo.me/0900', 'https://zalo.me/a b', 'https://zalo.me/"x'] },
    facebook: { good: ['https://www.facebook.com/ten-thu', 'https://facebook.com/ten-thu.vi-du', 'https://m.facebook.com/ten-thu'], bad: ['http://www.facebook.com/ten-thu', 'https://facebook.com.evil.vn/x', 'data:text/html,hi', 'https://www.facebook.com/'] },
    mapsLink: { good: ['https://maps.app.goo.gl/abc123', 'https://www.google.com/maps/place/Ecopark'], bad: ['https://maps.app.goo.gl/abc123?g_st=ic', 'http://maps.app.goo.gl/abc', 'https://maps.evil.vn/abc', 'javascript:x', 'https://maps.app.goo.gl/abc#x'] },
  };
  for (const [k, c] of Object.entries(cases)) {
    for (const u of c.good) test(`${k} accepts ${u}`, () => ok(validateShop, shop({ [k]: u })));
    for (const u of c.bad) test(`${k} refuses ${u}`, () => bad(validateShop, shop({ [k]: u }), new RegExp(k)));
  }
  test('site url must be https', () => {
    assert.equal(siteUrlFrom({ url: 'https://example.vn' }, {}), 'https://example.vn/');
    assert.equal(siteUrlFrom({ url: 'https://x.github.io/oola-web/' }, {}), 'https://x.github.io/oola-web/');
    for (const url of ['http://example.vn/', 'javascript:alert(1)', 'example.vn', '']) assert.throws(() => siteUrlFrom({ url }, {}), DataError, url);
    assert.equal(siteUrlFrom({ url: 'https://a.vn/' }, { SITE_URL: 'https://b.vn/x/' }), 'https://b.vn/x/');
  });
  test('site needs a name and a #rrggbb colour', () => {
    ok(validateSite, { name: 'Oola', themeColor: '#F7ECDD' });
    bad(validateSite, { name: '', themeColor: '#F7ECDD' }, /name/);
    bad(validateSite, { name: 'Oola', themeColor: 'pink' }, /themeColor/);
  });
});

describe('shop: shapes of the other fields', () => {
  test('every field must be present (null until given)', () => {
    for (const k of SHOP_KEYS) {
      const s = shop({});
      delete s[k];
      bad(validateShop, s, new RegExp(k));
    }
  });
  test('refuses an unknown field (a typo would otherwise be silently ignored); "_" comments are allowed', () => {
    bad(validateShop, shop({ adress: 'x' }), /unknown field "adress"/);
    ok(validateShop, shop({ _note: 'a comment' }));
  });
  test('texts may be a string, a { vi, en } pair or null', () => {
    for (const k of SHOP_TEXTS) {
      ok(validateShop, shop({ [k]: 'chữ' }));
      ok(validateShop, shop({ [k]: { vi: 'chữ', en: 'text' } }));
      ok(validateShop, shop({ [k]: { vi: 'chữ', en: null } }));
      bad(validateShop, shop({ [k]: 3 }), new RegExp(k));
      bad(validateShop, shop({ [k]: ['chữ'] }), new RegExp(k));
      bad(validateShop, shop({ [k]: { vi: 'chữ', fr: 'texte' } }), new RegExp(k));
    }
  });
  test('tray: true, false or null only', () => {
    for (const v of [true, false, null]) ok(validateShop, shop({ tray: v }));
    for (const v of ['yes', 1, 'true']) bad(validateShop, shop({ tray: v }), /tray/);
  });
  test('pan: true, false or null only', () => {
    for (const v of [true, false, null]) ok(validateShop, shop({ pan: v }));
    for (const v of ['yes', 1, 'true']) bad(validateShop, shop({ pan: v }), /pan/);
  });
  test('addressParts: only the four schema.org parts', () => {
    ok(validateShop, shop({ addressParts: { streetAddress: 'a', addressRegion: 'b' } }));
    bad(validateShop, shop({ addressParts: { street: 'a' } }), /addressParts/);
    bad(validateShop, shop({ addressParts: 'a' }), /addressParts/);
  });
});

describe('menu', () => {
  const drink = (o) => ({ vi: 'Trà thử', en: 'Test tea', ...o });
  const one = (o, m = {}) => menu({ categories: [cat([drink(o)])], ...m });
  const SIZES = [{ vi: 'Ly vừa', en: 'Regular' }, { vi: 'Ly lớn', en: 'Large' }];
  for (const p of [500, 35000, 10_000_000, null, undefined]) test(`price accepts ${p}`, () => ok(validateMenu, one({ price: p })));
  for (const p of [0, 499, -35000, 35250, 10_000_500, 35000.5, '35000', '35.000đ']) test(`price refuses ${JSON.stringify(p)}`, () => bad(validateMenu, one({ price: p }), /price/));
  test('priceLarge needs the regular price and the names of the two sizes', () => {
    ok(validateMenu, one({ price: 35000, priceLarge: 42000 }, { sizes: SIZES }));
    bad(validateMenu, one({ priceLarge: 42000 }, { sizes: SIZES }), /priceLarge/);
    bad(validateMenu, one({ price: 35000, priceLarge: 42000 }), /sizes/);
  });
  for (const sizes of [null, SIZES]) test(`sizes accepts ${JSON.stringify(sizes)}`, () => ok(validateMenu, menu({ sizes })));
  for (const sizes of [[], [SIZES[0]], [...SIZES, SIZES[0]], [{ vi: 'Ly vừa' }, { vi: 'Ly lớn' }], 'M, L']) test(`sizes refuses ${JSON.stringify(sizes)}`, () => bad(validateMenu, menu({ sizes }), /sizes/));
  for (const k of ['sugar', 'ice']) {
    const options = (v) => ({ options: { sugar: [], ice: [], [k]: v } });
    for (const v of [[], [0], [100], [0, 30, 50, 70, 100]]) test(`${k} accepts ${JSON.stringify(v)}`, () => ok(validateMenu, menu(options(v))));
    for (const v of [[101], [-1], [50, 30], [50, 50], [12.5], ['50%']]) test(`${k} refuses ${JSON.stringify(v)}`, () => bad(validateMenu, menu(options(v)), new RegExp(k)));
  }
  test('an unknown option is refused', () => bad(validateMenu, menu({ options: { sugar: [], ice: [], milk: [] } }), /unknown field "milk"/));
  test('core and cup: only drawings that exist, never a path', () => {
    ok(validateMenu, one({ core: 'xoai', cup: 'tran-chau' }));
    for (const v of ['khong-co', '../logo/logo', 'xoai.svg', 'XOAI', '', 3]) {
      bad(validateMenu, one({ core: v }), /core/);
      bad(validateMenu, one({ cup: v }), /cup/);
    }
  });
  test('star, new and shelf: true or false; a dish on the shelf needs a drawn cup', () => {
    for (const k of ['star', 'new']) {
      ok(validateMenu, one({ [k]: true }));
      bad(validateMenu, one({ [k]: 'yes' }), new RegExp(k));
    }
    ok(validateMenu, one({ shelf: true, cup: 'tran-chau' }));
    bad(validateMenu, one({ shelf: true }), /cup/);
  });
  test('categories: id format, unique ids, a Vietnamese name, a list of dishes, each dish once', () => {
    bad(validateMenu, menu({ categories: [cat([], { id: 'Trà Sữa' })] }), /id/);
    for (const id of ['mon-moi', 'mon-o-long', 'main', 'thuc-don', 'thuc-don-t', 'muc', 'muc-t']) bad(validateMenu, menu({ categories: [cat([], { id })] }), /kept for the page/);
    for (const id of ['mon', 'monmoi', 'thuc-don-moi', 'mucha']) ok(validateMenu, menu({ categories: [cat([], { id })] }));
    bad(validateMenu, menu({ categories: [cat([]), cat([])] }), /twice/);
    bad(validateMenu, menu({ categories: [cat([], { id: 'tra' }), cat([], { id: 'tra-t' })] }), /"tra-t" is used twice/);
    bad(validateMenu, menu({ categories: [cat([], { id: 'tra-t' }), cat([], { id: 'tra' })] }), /"tra" is used twice/);
    bad(validateMenu, menu({ categories: [cat([], { vi: '' })] }), /Vietnamese/);
    bad(validateMenu, menu({ categories: [cat([], { addOn: 'yes' })] }), /addOn/);
    bad(validateMenu, menu({ categories: [cat(null)] }), /items/);
    bad(validateMenu, menu({ categories: [cat([{ en: 'Only English' }])] }), /Vietnamese/);
    bad(validateMenu, menu({ categories: [cat([drink(), drink()])] }), /twice/);
    bad(validateMenu, menu({ categories: [cat([drink({ photo: 'x.jpg' })])] }), /unknown field "photo"/);
  });
});
