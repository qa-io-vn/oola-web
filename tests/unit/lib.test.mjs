// The small helpers. ISTQB: equivalence partitions of "filled or not", boundary values of prices, phone numbers and the
// home page's limits (5 on the shelf, 3 new), the two columns of the menu, and the relative links of the two languages.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { filled, text, tx, formatPrice, phoneDigits, href, asset, pageUrl, esc, safeJson, mapsUrl, PLACEHOLDER, dishId, onShelf, newDishes, addOns, samePrice, columns } from '../../src/templates/lib.mjs';
import { svgSize } from '../../src/templates/data.mjs';

describe('filled(): what counts as given', () => {
  for (const v of ['a', 'Oola', '0', 0, 35000, 'Giá [tạm]']) test(`given: ${JSON.stringify(v)}`, () => assert.equal(filled(v), true));
  for (const v of [null, undefined, '', '   ', '[SĐT]', '[ĐỊA CHỈ]', '[GIỜ MỞ]', '[SỐ ĐIỆN THOẠI]', '[TÊN HỘ KINH DOANH]', 'Gọi [SĐT]', '[WI‑FI]', {}, []]) test(`not given: ${JSON.stringify(v)}`, () => assert.equal(filled(v), false));
  test("the place-holder pattern is the brand book's: capitals in square brackets", () => {
    assert.match('[MÃ SỐ THUẾ]', PLACEHOLDER);
    assert.doesNotMatch('[tạm]', PLACEHOLDER);
  });
});

describe('text() and tx(): Vietnamese first, English when given', () => {
  test('pairs and fallbacks', () => {
    assert.equal(text({ vi: 'Chào', en: 'Hello' }, 'en'), 'Hello');
    assert.equal(text({ vi: 'Chào', en: null }, 'en'), 'Chào');
    assert.equal(text({ vi: null, en: 'Hello' }, 'vi'), '');
    assert.equal(text(' Chào ', 'en'), 'Chào');
    assert.equal(text(null, 'vi'), '');
    assert.equal(tx({ vi: 'Chào', en: null }, 'en', 'p'), '<p lang="vi">Chào</p>');
    assert.equal(tx({ vi: '<b>', en: null }, 'vi'), '<span>&lt;b&gt;</span>');
    assert.equal(tx(null, 'vi'), '');
  });
});

describe('formatPrice(): dot for thousands, đ written on', () => {
  for (const [p, s] of [[500, '500đ'], [35000, '35.000đ'], [1000000, '1.000.000đ'], [0, ''], [-5, ''], [null, ''], ['35000', ''], [35000.5, '']]) test(`${JSON.stringify(p)} -> "${s}"`, () => assert.equal(formatPrice(p), s));
});

describe('phoneDigits(): tel: links in +84 form', () => {
  for (const [p, d] of [['0912 345 678', '+84912345678'], ['+84 912 345 678', '+84912345678'], ['0912.345.678', '+84912345678'], ['0221 312 3456', '+842213123456'], ['0912 345 67', null], ['[SỐ ĐIỆN THOẠI]', null], [null, null], ['abc', null]])
    test(`${JSON.stringify(p)} -> ${d}`, () => assert.equal(phoneDigits(p), d));
});

describe('dishId(): one address per dish on the menu page', () => {
  for (const [vi, id] of [['Ô Long Nhài Sữa', 'mon-o-long-nhai-sua'], ['Ô Long B’lao Sữa', 'mon-o-long-b-lao-sua'], ['Đen Đá', 'mon-den-da'], ['Cacao', 'mon-cacao'], ['Mộc Sương', 'mon-moc-suong']]) test(`${vi} -> ${id}`, () => assert.equal(dishId({ vi }), id));
});

describe('what the home page picks', () => {
  const dish = (o) => ({ vi: 'x', ...o });
  const menu = (items, o = {}) => ({ categories: [{ id: 'a', vi: 'A', items, ...o }] });
  const many = (n, key) => menu(Array.from({ length: n }, (_, i) => dish({ vi: `x${i}`, [key]: true })));
  for (const [n, shown] of [[0, 0], [1, 1], [5, 5], [6, 5]]) test(`shelf: ${n} marked -> ${shown} shown`, () => assert.equal(onShelf(many(n, 'shelf')).length, shown));
  for (const [n, shown] of [[0, 0], [1, 1], [3, 3], [4, 3]]) test(`new: ${n} marked -> ${shown} shown`, () => assert.equal(newDishes(many(n, 'new')).length, shown));
  test('toppings: only a group marked addOn that holds something', () => {
    assert.equal(addOns(menu([dish()])), null);
    assert.equal(addOns(menu([], { addOn: true })), null);
    assert.equal(addOns(menu([dish()], { addOn: true })).id, 'a');
  });
  test('one price for all, or none', () => {
    assert.equal(samePrice([{ price: 10000 }, { price: 10000 }]), 10000);
    assert.equal(samePrice([{ price: 10000 }, { price: 12000 }]), null);
    assert.equal(samePrice([{ price: 10000 }, { price: null }]), null);
    assert.equal(samePrice([]), null);
  });
});

describe('columns(): the order of the menu stays, the two sides end near each other', () => {
  const group = (n, desc = true) => ({ items: Array.from({ length: n }, () => ({ desc })) });
  test('one group is on the left; two groups stand side by side', () => {
    assert.deepEqual(columns([group(3)]), ['l']);
    assert.deepEqual(columns([group(3), group(3)]), ['l', 'r']);
  });
  test('a long group is answered by several short ones', () => assert.deepEqual(columns([group(12), group(2), group(2), group(2)]), ['l', 'r', 'r', 'r']));
});

describe('relative links: never from the root, so the site works under any sub-path', () => {
  test('href between pages and languages', () => {
    assert.equal(href('home', 'vi'), 'index.html');
    assert.equal(href('menu', 'vi', 'en'), 'en/menu.html');
    assert.equal(href('home', 'en', 'vi'), '../index.html');
    assert.equal(href('menu', 'en'), 'menu.html');
    assert.equal(asset('en', 'main.css'), '../assets/main.css');
    assert.equal(asset('vi', 'art/ruot-sua.svg'), 'assets/art/ruot-sua.svg');
    assert.equal(pageUrl('https://x.vn/oola/', 'en/index.html'), 'https://x.vn/oola/en/');
    assert.equal(pageUrl('https://x.vn/', 'thuc-don.html'), 'https://x.vn/thuc-don.html');
  });
  test("maps: the shop's link first, then a search for the address, else nothing", () => {
    assert.equal(mapsUrl({ mapsLink: 'https://maps.app.goo.gl/a', address: 'x' }), 'https://maps.app.goo.gl/a');
    assert.equal(mapsUrl({ mapsLink: null, address: { vi: 'Số 1', en: 'No 1' } }), 'https://www.google.com/maps/search/?api=1&query=S%E1%BB%91%201');
    assert.equal(mapsUrl({ mapsLink: null, address: '[ĐỊA CHỈ]' }), null);
  });
});

describe('escaping', () => {
  test('esc() and safeJson() close every way out of an attribute or a script block', () => {
    assert.equal(esc(`<a href="x" onclick='y'>&`), '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;');
    const j = safeJson({ s: '</script><script>alert(1)</script>&\u2028' });
    assert.doesNotMatch(j, /<|>|&|\u2028/);
    assert.equal(JSON.parse(j).s, '</script><script>alert(1)</script>&');
  });
});

test('svgSize() reads the box of the logo, whatever its shape', () => {
  const { w, h } = svgSize(new URL('../../src/logo/logo.svg', import.meta.url));
  assert.ok(w > 0 && h > 0);
});
