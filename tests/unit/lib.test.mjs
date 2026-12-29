// The small helpers. ISTQB: equivalence partitions of "filled or not", boundary values of prices, phone numbers and the
// home page's limits (5 on the shelf, 3 new), the two columns of the menu, and the relative links of the two languages.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { filled, text, tx, formatPrice, phoneDigits, href, asset, pageUrl, esc, safeJson, mapsUrl, PLACEHOLDER, dishId, onShelf, newDishes, addOns, samePrice, columns, shortAddress, wholeWeekHours, midSentence, dishesWithoutToppings, dishOfDayChoices, dishShownWithoutScript, closingShelfDishes, answerLines, answerRows } from '../../src/templates/lib.mjs';
import { S, TAGLINE } from '../../src/templates/strings.mjs';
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

describe('what the home page counts and chooses from: the dishes without the toppings', () => {
  const menu = { categories: [
    { id: 'a', vi: 'A', items: [{ vi: 'a1', core: 'sua' }, { vi: 'a2', core: null }, { vi: 'a3', core: 'xoai', star: true }] },
    { id: 't', vi: 'Topping', addOn: true, items: [{ vi: 't1', core: 'tran-chau', star: true }] },
    { id: 'b', vi: 'B', items: [{ vi: 'b1', core: '[RUỘT]' }, { vi: 'b2', core: 'dau', star: true }] },
  ] };
  test('the number in "N món": every dish but the toppings, with or without a ring core', () => {
    assert.equal(dishesWithoutToppings(menu), 5);
    assert.equal(dishesWithoutToppings({ categories: [] }), 0);
    assert.equal(S.vi.menuAnswer(dishesWithoutToppings(menu)), '5 món, mời bạn chọn.');
    assert.equal(S.en.menuAnswer(dishesWithoutToppings(menu)), '5 drinks and snacks. Take your pick.');
    assert.equal(S.vi.seeAll(dishesWithoutToppings(menu)), 'Xem cả 5 món');
  });
  test('the dish of the day: no topping, no dish without a core, in the order of the menu', () => {
    assert.deepEqual(dishOfDayChoices(menu).map((i) => i.vi), ['a1', 'a3', 'b2']);
    assert.deepEqual(dishOfDayChoices({ categories: [menu.categories[1]] }), []);
  });
  test('without the script: the first starred dish of those, else the first, else none', () => {
    assert.equal(dishShownWithoutScript(dishOfDayChoices(menu)).vi, 'a3');
    assert.equal(dishShownWithoutScript([{ vi: 'x' }, { vi: 'y' }]).vi, 'x');
    assert.equal(dishShownWithoutScript([]), null);
  });
  test('the closing shelf: the first, the middle and the last of the different drawn cups that have a core', () => {
    const withCups = (...cups) => ({ categories: [{ id: 'a', vi: 'A', items: cups.map((cup, i) => ({ vi: `x${i}`, cup, core: cup === 'no-core' ? null : 'sua' })) }] });
    assert.deepEqual(closingShelfDishes(withCups()).map((i) => i.cup), []);
    assert.deepEqual(closingShelfDishes(withCups('a', null, 'a', 'no-core')).map((i) => i.cup), ['a']);
    assert.deepEqual(closingShelfDishes(withCups('a', 'b', 'c')).map((i) => i.cup), ['a', 'b', 'c']);
    assert.deepEqual(closingShelfDishes(withCups('a', 'b', 'c', 'd')).map((i) => i.cup), ['a', 'c', 'd']);
    assert.deepEqual(closingShelfDishes(withCups('a', 'b', 'c', 'd', 'e', 'f', 'g')).map((i) => i.cup), ['a', 'd', 'g']);
  });
});

describe('the lead of the banner: the street and the area, the hours only when one row covers the week', () => {
  test('shortAddress(): the first part of the address, then the area unless the street names it', () => {
    assert.equal(shortAddress({ address: 'S02 Thuỷ Tiên 1, Khu đô thị Ecopark, Phụng Công, Hưng Yên', area: 'Ecopark' }, 'vi'), 'S02 Thuỷ Tiên 1, Ecopark');
    assert.equal(shortAddress({ address: { vi: 'Số 1 Đường Thử', en: '1 Test Street' }, area: { vi: 'Khu Thử', en: 'Test Park' } }, 'en'), '1 Test Street, Test Park');
    assert.equal(shortAddress({ address: 'Phố Ecopark 3, Hưng Yên', area: 'Ecopark' }, 'vi'), 'Phố Ecopark 3');
    assert.equal(shortAddress({ address: 'Số 1 Đường Thử', area: null }, 'vi'), 'Số 1 Đường Thử');
    assert.equal(shortAddress({ address: null, area: 'Ecopark' }, 'vi'), '');
    assert.equal(shortAddress({ address: '[ĐỊA CHỈ]', area: 'Ecopark' }, 'vi'), '');
  });
  test('wholeWeekHours(): the one row that names all seven days, else nothing', () => {
    const row = (days) => ({ days, vi: 'Mỗi ngày', en: 'Every day', open: '07:00', close: '23:00' });
    assert.deepEqual(wholeWeekHours({ hours: [row([0, 1, 2, 3, 4, 5, 6])] }), row([0, 1, 2, 3, 4, 5, 6]));
    assert.equal(wholeWeekHours({ hours: [row([1, 2, 3, 4, 5, 6])] }), null);
    assert.equal(wholeWeekHours({ hours: [row([1, 2, 3, 4, 5]), row([0, 6])] }), null);
    assert.equal(wholeWeekHours({ hours: [] }), null);
    assert.equal(S.vi.heroOpenWholeWeek('07:00', '23:00', 'mỗi ngày'), 'Mở cửa 07:00 – 23:00 mỗi ngày.');
    assert.equal(S.en.heroOpenWholeWeek('07:00', '23:00', 'every day'), 'Open 07:00 – 23:00 every day.');
  });
  test('midSentence(): the label of the hours inside a sentence loses the capital of a plain first word and keeps every other one', () => {
    const cases = [
      ['Mỗi ngày', 'vi', 'mỗi ngày'],
      ['Every day', 'en', 'every day'],
      ['Daily', 'en', 'daily'],
      ['Thứ Hai – Chủ Nhật', 'vi', 'thứ Hai – Chủ Nhật'],
      ['Mon – Sun', 'en', 'Mon – Sun'],
      ['Monday to Sunday', 'en', 'Monday to Sunday'],
      ['T2 – CN', 'vi', 'T2 – CN'],
      ['CN', 'vi', 'CN'],
      ['  Mỗi ngày ', 'vi', 'mỗi ngày'],
      ['mỗi ngày', 'vi', 'mỗi ngày'],
    ];
    for (const [label, lang, inSentence] of cases) assert.equal(midSentence(label, lang), inSentence, `${label} (${lang})`);
    assert.equal(S.en.heroOpenWholeWeek('07:00', '23:00', midSentence('Mon – Sun', 'en')), 'Open 07:00 – 23:00 Mon – Sun.');
  });
});

describe('the answer in its tile: whole phrases on a line, 26 letters at most on a wide tile, 17 on a phone', () => {
  const answers = (lang) => [TAGLINE[lang].join(' '), S[lang].dishAnswer, S[lang].shelfAnswer, S[lang].freshAnswer, S[lang].toppingSame('10.000đ'), S[lang].toppingAnswer, S[lang].sweetAnswer(5), S[lang].trayAnswer, S[lang].areaTitle('Ecopark'), S[lang].placeAnswer, S[lang].menuAnswer(47)];
  test('the owner’s answers, as they break on a phone', () => {
    assert.deepEqual(answerLines('Món của ngày đây!'), ['Món của ngày đây!']);
    assert.deepEqual(answerLines('Kệ nhà Oola đây!'), ['Kệ nhà Oola đây!']);
    assert.deepEqual(answerLines('Trong vòng có món mới!'), ['Trong vòng', 'có món mới!']);
    assert.deepEqual(answerLines('Topping nào cũng 10.000đ.'), ['Topping nào', 'cũng 10.000đ.']);
    assert.deepEqual(answerLines('47 món, mời bạn chọn.'), ['47 món,', 'mời bạn chọn.']);
    assert.deepEqual(answerLines('47 drinks and snacks. Take your pick.'), ['47 drinks', 'and snacks.', 'Take your pick.']);
  });
  test('and on a wide tile: one row when it fits, a break after a phrase when it does not', () => {
    assert.deepEqual(answerRows('Topping nào cũng 10.000đ.'), [['Topping nào', 'cũng 10.000đ.']]);
    assert.deepEqual(answerRows('47 món, mời bạn chọn.'), [['47 món,', 'mời bạn chọn.']]);
    assert.deepEqual(answerRows('47 drinks and snacks. Take your pick.'), [['47 drinks', 'and snacks.'], ['Take your pick.']]);
  });
  for (const lang of ['vi', 'en']) {
    test(`${lang}: no answer loses a word, no line is longer than its tile holds, three lines at most`, () => {
      for (const answer of answers(lang)) {
        assert.equal(answerRows(answer).flat().join(' '), answer);
        assert.equal(answerLines(answer).join(' '), answer);
        for (const line of answerLines(answer)) assert.ok(line.length <= 17, `"${line}" in "${answer}"`);
        for (const row of answerRows(answer)) assert.ok(row.join(' ').length <= 26, `"${row.join(' ')}" in "${answer}"`);
        assert.ok(answerLines(answer).length <= 3, answer);
      }
    });
  }
  test('one long word stays whole', () => assert.deepEqual(answerLines('Supercalifragilisticexpialidocious!'), ['Supercalifragilisticexpialidocious!']));
});

describe('columns(): the menu is read down the left side, then down the right one, and the two sides end near each other', () => {
  const group = (n, desc = true) => ({ items: Array.from({ length: n }, () => ({ desc })) });
  const ROW = { withIngredients: 95, nameOnly: 78, headAndGap: 133 };
  const heightOf = (g) => ROW.headAndGap + g.items.reduce((sum, item) => sum + (item.desc ? ROW.withIngredients : ROW.nameOnly), 0);
  const sideHeights = (groups) => { const sides = columns(groups); return ['l', 'r'].map((side) => groups.filter((_, i) => sides[i] === side).reduce((sum, g) => sum + heightOf(g), 0)); };
  test('no group gives no side; one group is on the left; two groups stand side by side', () => {
    assert.deepEqual(columns([]), []);
    assert.deepEqual(columns([group(3)]), ['l']);
    assert.deepEqual(columns([group(3), group(3)]), ['l', 'r']);
  });
  test('a long group is answered by several short ones', () => assert.deepEqual(columns([group(12), group(2), group(2), group(2)]), ['l', 'r', 'r', 'r']));
  test('a short group before a long one keeps its place: the left side never takes a later group before an earlier one', () => {
    for (const sizes of [[2, 12, 2, 2], [1, 1, 1, 9], [9, 1, 1, 1], [3, 3, 3, 3, 3], [11, 9, 5, 6, 3, 2, 2, 3, 2, 4]]) {
      const sides = columns(sizes.map((n) => group(n)));
      assert.match(sides.join(''), /^l+r*$/, `${sizes}: ${sides.join('')}`);
    }
  });
  test('the cut falls where the two sides differ least; rows without ingredients count as lower rows', () => {
    const groups = [11, 9, 5, 6, 3, 2, 2, 3, 2, 4].map((n) => group(n));
    const [left, right] = sideHeights(groups);
    for (let cut = 1; cut < groups.length; cut++) {
      const before = groups.slice(0, cut).reduce((sum, g) => sum + heightOf(g), 0);
      const after = groups.slice(cut).reduce((sum, g) => sum + heightOf(g), 0);
      assert.ok(Math.abs(left - right) <= Math.abs(before - after), `a cut after group ${cut} would end ${Math.abs(before - after)} apart, the chosen one ends ${Math.abs(left - right)} apart`);
    }
    assert.deepEqual(columns([group(8, false), group(2), group(8)]), ['l', 'l', 'r']);
    assert.deepEqual(columns([group(8), group(2), group(8, false)]), ['l', 'r', 'r']);
  });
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
