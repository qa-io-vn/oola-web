// The data checks of src/templates/data.mjs. ISTQB: equivalence partitions (valid and invalid classes of each field)
// and boundary values (hours 00:00 / 23:59 / 24:00, days 0 / 6 / 7, sugar 0 / 100 / 101, prices 500 / 499 / 10 000 000,
// phone 10 / 11 / 9 / 12 digits), plus URL schemes (only https, only the expected host; javascript:, data:, http: refused).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateShop, validateMenu, validateSite, siteUrlFrom, DataError, SHOP_KEYS } from '../../src/templates/data.mjs';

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
  test('the committed shop data holds no fact yet: every field null, no hours, no menu', () => {
    const s = json('data/shop.json');
    for (const k of SHOP_KEYS) assert.ok(k === 'hours' ? s[k].length === 0 : s[k] === null, k);
    const m = json('data/menu.json');
    assert.deepEqual(m.categories, []);
    assert.deepEqual(m.toppings, []);
    assert.deepEqual(m.options, { sugar: [], ice: [], size: [] });
  });
});

describe('phone: Vietnamese numbers only', () => {
  for (const p of ['0912 345 678', '0912345678', '0912.345.678', '+84 912 345 678', '+84912345678', '0221 312 3456', null, '', '   ', '[SĐT]'])
    test(`accepts ${JSON.stringify(p)}`, () => ok(validateShop, shop({ phone: p })));
  for (const p of ['912345678', '0912 345 67', '0912 345 678 90', '+1 555 123 4567', '0912-345-678', 'gọi quán', '+84 0912 345 678x', 12345])
    test(`refuses ${JSON.stringify(p)}`, () => bad(validateShop, shop({ phone: p }), /phone/));
});

describe('hours: HH:MM 24-hour, days 0 (Sunday) to 6 (Saturday)', () => {
  for (const [open, close] of [['00:00', '23:59'], ['07:30', '22:30'], ['18:00', '02:00'], ['23:59', '00:00']])
    test(`accepts ${open}–${close}`, () => ok(validateShop, shop({ hours: [row({ open, close })] })));
  for (const t of ['24:00', '23:60', '7:30', '07:5', '0730', '07:30 ', '', null, '7h30'])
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
    ok(validateSite, { name: 'Oola', themeColor: '#C0185C' });
    bad(validateSite, { name: '', themeColor: '#C0185C' }, /name/);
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
    for (const k of ['intro', 'address', 'parking', 'seating', 'story', 'holidays']) {
      ok(validateShop, shop({ [k]: 'chữ' }));
      ok(validateShop, shop({ [k]: { vi: 'chữ', en: 'text' } }));
      ok(validateShop, shop({ [k]: { vi: 'chữ', en: null } }));
      bad(validateShop, shop({ [k]: 3 }), new RegExp(k));
      bad(validateShop, shop({ [k]: ['chữ'] }), new RegExp(k));
      bad(validateShop, shop({ [k]: { vi: 'chữ', fr: 'texte' } }), new RegExp(k));
    }
  });
  test('brewedDaily: true, false or null only', () => {
    for (const v of [true, false, null]) ok(validateShop, shop({ brewedDaily: v }));
    for (const v of ['yes', 1, 'true']) bad(validateShop, shop({ brewedDaily: v }), /brewedDaily/);
  });
  test('addressParts: only the four schema.org parts', () => {
    ok(validateShop, shop({ addressParts: { streetAddress: 'a', addressRegion: 'b' } }));
    bad(validateShop, shop({ addressParts: { street: 'a' } }), /addressParts/);
    bad(validateShop, shop({ addressParts: 'a' }), /addressParts/);
  });
});

describe('menu', () => {
  const drink = (o) => ({ vi: 'Trà thử', en: 'Test tea', ...o });
  for (const p of [500, 35000, 10_000_000, null, undefined]) test(`price accepts ${p}`, () => ok(validateMenu, menu({ categories: [cat([drink({ price: p })])] })));
  for (const p of [0, 499, -35000, 35250, 10_000_500, 35000.5, '35000', '35.000đ']) test(`price refuses ${JSON.stringify(p)}`, () => bad(validateMenu, menu({ categories: [cat([drink({ price: p })])] }), /price/));
  test('priceLarge needs the regular price', () => {
    ok(validateMenu, menu({ categories: [cat([drink({ price: 35000, priceLarge: 42000 })])] }));
    bad(validateMenu, menu({ categories: [cat([drink({ priceLarge: 42000 })])] }), /priceLarge/);
  });
  for (const sugar of [[], [0], [100], [0, 30, 50, 70, 100]]) test(`sugar accepts ${JSON.stringify(sugar)}`, () => ok(validateMenu, menu({ options: { sugar, ice: [], size: [] } })));
  for (const sugar of [[101], [-1], [50, 30], [50, 50], [12.5], ['50%']]) test(`sugar refuses ${JSON.stringify(sugar)}`, () => bad(validateMenu, menu({ options: { sugar, ice: [], size: [] } }), /sugar/));
  test('ice and size are lists of { vi, en }', () => {
    ok(validateMenu, menu({ options: { sugar: [], ice: [{ vi: 'Ít đá', en: 'Less ice' }], size: [{ vi: 'Lớn', en: null }] } }));
    bad(validateMenu, menu({ options: { sugar: [], ice: ['Ít đá'], size: [] } }), /ice/);
    bad(validateMenu, menu({ options: { sugar: [], ice: [], size: [{ en: 'Large' }] } }), /size/);
    bad(validateMenu, menu({ options: { sugar: [], ice: [], size: [], milk: [] } }), /unknown field "milk"/);
  });
  test('art: only the kit drawings', () => {
    for (const art of ['trasua', 'traicay', 'matcha', 'daxay', 'tranong']) ok(validateMenu, menu({ categories: [cat([drink({ art })], { art })] }));
    bad(validateMenu, menu({ categories: [cat([drink({ art: 'caphe' })])] }), /art/);
    bad(validateMenu, menu({ categories: [cat([drink()], { art: '../x' })] }), /art/);
  });
  test('categories: id format, unique ids, a Vietnamese name, a list of drinks', () => {
    bad(validateMenu, menu({ categories: [cat([], { id: 'Trà Sữa' })] }), /id/);
    bad(validateMenu, menu({ categories: [cat([]), cat([])] }), /twice/);
    bad(validateMenu, menu({ categories: [cat([], { vi: '' })] }), /Vietnamese/);
    bad(validateMenu, menu({ categories: [cat(null)] }), /items/);
    bad(validateMenu, menu({ categories: [cat([{ en: 'Only English' }])] }), /Vietnamese/);
    bad(validateMenu, menu({ categories: [cat([drink({ featured: 'yes' })])] }), /featured/);
    bad(validateMenu, menu({ categories: [cat([drink({ photo: 'x.jpg' })])] }), /unknown field "photo"/);
  });
  test('toppings: a Vietnamese name and an optional price', () => {
    ok(validateMenu, menu({ toppings: [{ vi: 'Trân châu', en: 'Pearls', price: 5000 }, { vi: 'Thạch' }] }));
    bad(validateMenu, menu({ toppings: [{ en: 'Pearls' }] }), /topping/);
    bad(validateMenu, menu({ toppings: [{ vi: 'Trân châu', price: 0 }] }), /price/);
  });
});
