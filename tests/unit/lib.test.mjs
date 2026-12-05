// The small helpers. ISTQB: equivalence partitions of "filled or not", boundary values of prices and phone numbers,
// and the relative links between the two languages.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { filled, text, tx, formatPrice, phoneDigits, href, asset, pageUrl, esc, safeJson, mapsUrl, PLACEHOLDER } from '../../src/templates/lib.mjs';

describe('filled(): what counts as given', () => {
  for (const v of ['a', 'Oola', '0', 0, 35000, 'Giá [tạm]']) test(`given: ${JSON.stringify(v)}`, () => assert.equal(filled(v), true));
  for (const v of [null, undefined, '', '   ', '[SĐT]', '[ĐỊA CHỈ THẬT]', '[GIỜ MỞ CỬA]', 'Gọi [SĐT]', '[WI‑FI]', {}, []]) test(`not given: ${JSON.stringify(v)}`, () => assert.equal(filled(v), false));
  test('the place-holder pattern is the kit\'s: capitals in square brackets', () => {
    assert.match('[CHỜ XÁC NHẬN]', PLACEHOLDER);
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
  for (const [p, d] of [['0912 345 678', '+84912345678'], ['+84 912 345 678', '+84912345678'], ['0912.345.678', '+84912345678'], ['0221 312 3456', '+842213123456'], ['0912 345 67', null], ['[SĐT]', null], [null, null], ['abc', null]])
    test(`${JSON.stringify(p)} -> ${d}`, () => assert.equal(phoneDigits(p), d));
});

describe('relative links: never from the root, so the site works under any sub-path', () => {
  test('href between pages and languages', () => {
    assert.equal(href('home', 'vi'), 'index.html');
    assert.equal(href('menu', 'vi', 'en'), 'en/menu.html');
    assert.equal(href('find', 'en', 'vi'), '../tim-quan.html');
    assert.equal(href('menu', 'en'), 'menu.html');
    assert.equal(asset('en', 'main.css'), '../assets/main.css');
    assert.equal(asset('vi', 'art/mark.svg'), 'assets/art/mark.svg');
    assert.equal(pageUrl('https://x.vn/oola/', 'en/index.html'), 'https://x.vn/oola/en/');
    assert.equal(pageUrl('https://x.vn/', 'thuc-don.html'), 'https://x.vn/thuc-don.html');
  });
  test('maps: the shop\'s link first, then a search for the address, else nothing', () => {
    assert.equal(mapsUrl({ mapsLink: 'https://maps.app.goo.gl/a', address: 'x' }), 'https://maps.app.goo.gl/a');
    assert.equal(mapsUrl({ mapsLink: null, address: { vi: 'Số 1', en: 'No 1' } }), 'https://www.google.com/maps/search/?api=1&query=S%E1%BB%91%201');
    assert.equal(mapsUrl({ mapsLink: null, address: '[ĐỊA CHỈ THẬT]' }), null);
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
