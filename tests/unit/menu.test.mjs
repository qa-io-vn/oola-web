// The committed facts. Regression: the menu below was read from the shop's own bilingual menu a second time, apart from
// data/menu.json, so a slip in either one shows. And the drawings: every dish has a core, and no core shows a thing that
// the dish does not hold (decision table: core -> the word its name or ingredients must have).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHOP_KEYS } from '../../src/templates/data.mjs';
import { CORES } from '../../scripts/draw/cores.mjs';
import { CUPS } from '../../scripts/draw/cups.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const json = (f) => JSON.parse(readFileSync(path.join(root, f), 'utf8'));
const MENU = json('data/menu.json');
const items = MENU.categories.flatMap((c) => c.items);

/** Second reading of the shop's menu: name | English name | ingredients | price in thousands | * star, + new */
const SECOND = {
  'Trà sữa': `Gạo Rang Hổ Phách|Amber Roasted Rice Milk Tea|Trà sữa gạo rang, đác rim đường đen|55|+
Ô Long Lúa Mạch|Roasted Barley Oolong Milk Tea|Ô long, lúa mạch rang, sữa, hạt nổ kiều mạch|55|*+
Ô Long Nhài Sữa|Jasmine Oolong Milk Tea|Trà ô long, hoa nhài, sữa|40|*
Hồng Trà Kem Cheese|Black Tea with Cheese Foam|Hồng trà ủ lạnh, kem cheese|40|
Ô Long Trứng Nướng|Oolong Milk Tea with Toasted Egg Cream|Trà ô long, sữa, kem trứng nướng|45|*
Ô Long Sen Bách Diệp|Lotus Oolong Milk Tea|Ô long sen ủ lạnh, sữa|40|
Nhài Dẻ Cười|Jasmine Milk Tea with Pistachio Cream|Ô long nhài, sữa tươi, kem dẻ cười, vụn dừa|55|
Ô Long Sữa Oola|Oola Oolong Milk Tea|Trà ô long, sữa|40|
Ô Long Nướng Sữa|Roasted Oolong Milk Tea|Trà ô long, sữa, hoa ngọc lan|40|
Ô Long B’lao Sữa|Roasted Rice Oolong Milk Tea|Trà ô long, sữa, gạo rang|40|
Hồng Trà Nguyên Lá|Whole-Leaf Black Tea with Milk|Hồng trà ủ lạnh, sữa, trân châu trắng|40|`,
  'Trà trái cây': `Ô Long Chanh Vàng|Lemon Oolong Tea|Ô long nhài ủ lạnh, chanh vàng, nha đam|35|
Ô Long Sen Vàng|Golden Lotus Oolong Tea|Trà ô long ủ lạnh, sen vàng, kem cheese|45|*
Ô Long Mãng Cầu|Soursop Oolong Tea|Trà ô long, mãng cầu, quất|50|*
Ô Long Dâu Đà Lạt|Da Lat Strawberry Oolong Tea|Trà ô long ủ lạnh, dâu Đà Lạt|45|
Ô Long Lệ Chi|Lychee Oolong Tea|Trà ô long ủ lạnh, quả vải, mứt vải|45|*
Ô Long Đào Tuyết|Snow Peach Oolong Tea|Trà ô long ủ lạnh, quả đào tuyết|45|
Mộc Sương|Jasmine & Apricot Oolong Tea|Ô long nhài ủ lạnh, mứt hoa nhài, mơ đá|45|
Nhài Dứa Đác|Pineapple & Palm Seed Oolong Tea|Ô long ủ lạnh, dứa tươi, hạt đác|55|
Cóc Xí Muội|Ambarella & Salted Plum Tea|Trà ô long, ép cóc, xí muội|45|
Ô Long Nhiệt Đới|Tropical Fruit Tea|Mật ong, chanh, trà nhài, hoa quả nhiệt đới|45|
Ô Long Xoài|Mango Oolong Tea|Trà ô long ủ lạnh, xoài tươi|40|
Ô Long Xoài Kem Cheese|Mango Oolong Tea with Cheese Foam|Trà ô long ủ lạnh, xoài tươi, kem cheese|50|`,
  Matcha: `Matcha Kem Cheese|Matcha Latte with Cheese Foam|Matcha nguyên chất, sữa, kem cheese|50|*
Matcha Sữa Dừa|Coconut Milk Matcha|Matcha nguyên chất, sữa dừa|45|
Matcha Latte||Sữa tươi, matcha nguyên chất|45|
Matcha Xoài|Mango Matcha Latte|Matcha, xoài tươi, sữa|45|*
Sen Xanh|Pandan Oolong with Matcha Cream|Ô long lá nếp, kem matcha, thạch lá nếp|60|`,
  Topping: `Trân Châu Ô Long|Oolong Pearls||10|
Trân Châu Gạo Rang|Roasted Rice Pearls||10|
Trân Châu Trắng|White Pearls||10|
Nha Đam|Aloe Vera||10|
Kem Trứng|Egg Cream||10|
Kem Cheese|Cheese Foam||10|`,
  'Cà phê phin': `Đen Đá|Iced Black Coffee|Cà phê phin, đá, đường|30|
Nâu Đá|Iced Milk Coffee|Cà phê phin, sữa đặc, đá|30|
Bạc Xỉu|Iced White Coffee|Cà phê phin, sữa đặc, sữa tươi, sữa dừa|35|
Cafe Kem Mặn|Salted Cream Coffee|Cà phê phin, sữa đặc, lớp kem muối|35|`,
  'Cold brew': `Cold Brew Nguyên Bản|Original Cold Brew|Cà phê ủ lạnh|40|
Cold Brew Bưởi Hồng|Pink Pomelo Cold Brew|Cà phê ủ lạnh, bưởi hồng, cam vàng|45|*
Cold Brew Dứa|Pineapple Cold Brew|Cà phê ủ lạnh, dứa tươi|55|+
Cold Brew Kem Mặn|Salted Cream Cold Brew|Cà phê ủ lạnh, lớp kem muối|45|`,
  'Đá xay': `Matcha Đá Xay|Matcha Ice Blended|Matcha, sữa tươi|55|*
Ô Long Cốt Dừa|Coconut Oolong Ice Blended|Trà ô long ủ lạnh, cốt dừa đá xay|45|`,
  'Không trà': `Sữa Tươi Táo Đỏ|Fresh Milk with Red Dates & Goji|Sữa tươi, táo đỏ, kỉ tử, hoa cúc|50|
Latte Dẻ Cười|Pistachio Latte|Sữa tươi, cafe, kem dẻ cười|60|
Sữa Chua Đông|Strawberry Yogurt|Sữa chua, dâu Đà Lạt, panacotta|65|*`,
  Cacao: `Cacao|Cocoa Milk|Cacao nguyên chất, sữa tươi|45|
Cacao Kem Mặn|Cocoa with Salted Cream|Cacao nguyên chất, sữa tươi, lớp kem muối|50|*`,
  'Đồ ăn kèm': `Khô Gà|Chicken Jerky||35|
Khô Heo|Pork Jerky||40|
Hướng Dương Vị Dừa|Coconut Sunflower Seeds||15|
Hướng Dương Truyền Thống|Classic Sunflower Seeds||15|`,
};

describe('the menu is the shop’s own, dish by dish', () => {
  test('ten groups in the order of the menu', () => assert.deepEqual(MENU.categories.map((c) => c.vi), Object.keys(SECOND)));
  for (const c of MENU.categories) {
    test(`${c.vi}: names, English names, ingredients, prices, stars, new marks`, () => {
      const got = c.items.map((i) => `${i.vi}|${i.en ?? ''}|${i.desc?.vi ?? ''}|${i.price / 1000}|${i.star ? '*' : ''}${i.new ? '+' : ''}`);
      assert.deepEqual(got, SECOND[c.vi].split('\n'));
    });
  }
  test('53 dishes, 12 with a star, 3 new, 5 on the shelf; every ingredients line has its English', () => {
    assert.equal(items.length, 53);
    assert.deepEqual([items.filter((i) => i.star).length, items.filter((i) => i.new).length, items.filter((i) => i.shelf).length], [12, 3, 5]);
    for (const i of items) if (i.desc) assert.ok(i.desc.en, i.vi);
  });
  test('one price a dish: no sizes, no sugar or ice levels, no price note, because the menu has none', () => {
    for (const i of items) assert.equal('priceLarge' in i, false, i.vi);
    assert.deepEqual([MENU.sizes, MENU.note, MENU.options], [null, null, { sugar: [], ice: [] }]);
  });
  test('about the shop: what its own Google business profile says (2026-12-24); every other fact is still null', () => {
    const s = json('data/shop.json');
    assert.equal(s.area, 'Ecopark');
    assert.deepEqual(s.line, { vi: 'Trà ô long đậm vị', en: 'Bold oolong tea' });
    for (const k of SHOP_KEYS.filter((x) => !['area', 'line', 'address', 'addressParts', 'mapsLink', 'phone', 'hours'].includes(x))) assert.equal(s[k], null, k);
    assert.equal(s.address.vi, 'S02 Thuỷ Tiên 1, Khu đô thị Ecopark, Phụng Công, Hưng Yên');
    assert.equal(s.phone, '0977 287 042');
    assert.deepEqual(s.hours.map((h) => [h.days.length, h.open, h.close]), [[7, '07:00', '23:00']]);
  });
});

/** What a core shows -> the words that the dish must have in its name or ingredients (every one of them). */
const SHOWS = {
  'tran-chau': [/trân châu/i], 'tran-chau-gao': [/trân châu gạo/i], 'tran-chau-trang': [/trân châu trắng/i], sua: [/ô long, sữa/i], 'gao-rang': [/gạo rang/i, /sữa/i], 'gao-rang-dac': [/gạo rang/i, /đác/i, /đường đen/i],
  'lua-mach': [/lúa mạch/i, /kiều mạch/i], 'nhai-sua': [/nhài/i, /sữa/i], 'hong-tra-kem': [/hồng trà/i, /kem cheese/i], 'trung-nuong': [/trứng nướng/i], sen: [/sen/i, /sữa/i], 'de-cuoi': [/dẻ cười/i, /dừa/i], 'ngoc-lan': [/ngọc lan/i, /sữa/i],
  'chanh-vang': [/chanh vàng/i], 'sen-vang': [/sen vàng/i, /kem cheese/i], 'mang-cau': [/mãng cầu/i], dau: [/dâu/i], vai: [/vải/i], 'dao-tuyet': [/đào tuyết/i], 'mo-nhai': [/mơ/i, /nhài/i], 'dua-dac': [/dứa/i, /đác/i], coc: [/cóc/i, /xí muội/i],
  'nhiet-doi': [/chanh/i, /mật ong/i, /hoa quả nhiệt đới/i], xoai: [/xoài/i], 'xoai-kem': [/xoài/i, /kem cheese/i], matcha: [/matcha/i], 'matcha-kem': [/matcha/i, /kem cheese/i], 'matcha-dua': [/matcha/i, /dừa/i], 'matcha-xoai': [/matcha/i, /xoài/i], 'la-nep': [/lá nếp/i, /kem matcha/i, /thạch/i],
  'nha-dam': [/nha đam/i], 'kem-trung': [/kem trứng/i], 'kem-cheese': [/kem cheese/i], 'ca-phe-den': [/cà phê/i, /đá/i], 'ca-phe-nau': [/cà phê/i, /sữa đặc/i, /đá/i], 'bac-xiu': [/cà phê/i, /sữa tươi/i], 'ca-phe-kem': [/cà phê/i, /kem muối/i], 'cold-brew': [/cà phê/i],
  'buoi-hong': [/bưởi hồng/i], 'dua-ca-phe': [/dứa/i, /cà phê/i], 'cold-brew-kem': [/cà phê ủ lạnh/i, /kem muối/i], 'matcha-da-xay': [/matcha/i, /đá xay/i], 'cot-dua': [/dừa/i, /đá xay/i], 'tao-do': [/táo đỏ/i, /kỉ tử/i, /hoa cúc/i], 'latte-de-cuoi': [/cafe/i, /dẻ cười/i],
  'sua-chua-dau': [/sữa chua/i, /dâu/i], cacao: [/cacao/i], 'cacao-kem': [/cacao/i, /kem muối/i], 'kho-ga': [/khô gà/i], 'kho-heo': [/khô heo/i], 'huong-duong': [/hướng dương/i], 'huong-duong-dua': [/hướng dương/i, /dừa/i],
};
describe('the drawings', () => {
  const words = (i) => `${i.vi} | ${i.desc?.vi ?? ''}`;
  test('every dish has a core, and the core shows only what the dish holds', () => {
    for (const i of items) {
      assert.ok(i.core && SHOWS[i.core], `${i.vi}: ${i.core}`);
      for (const re of SHOWS[i.core]) assert.match(words(i), re, `${i.vi} has the core "${i.core}"`);
    }
  });
  test('every drawn core belongs to a dish of the menu', () => assert.deepEqual(Object.keys(CORES).filter((k) => !items.some((i) => i.core === k)), []));
  test('src/art holds exactly what the drawing script draws, plus the glass mark and the tray', () => {
    const have = readdirSync(path.join(root, 'src/art')).sort();
    const want = [...Object.keys(CORES).map((k) => `ruot-${k}.svg`), ...Object.keys(CUPS).map((k) => `ly-${k}.svg`), 'ten-oola.svg', 'vet-ly-dem.svg', 'khay-quai.svg'].sort();
    assert.deepEqual(have, want);
    const dir = mkdtempSync(path.join(tmpdir(), 'oola-draw-'));
    execFileSync(process.execPath, ['scripts/draw/draw.mjs', dir], { cwd: root, stdio: 'pipe' });
    for (const f of readdirSync(dir)) assert.equal(readFileSync(path.join(dir, f), 'utf8'), readFileSync(path.join(root, 'src/art', f), 'utf8').replace(/\r\n/g, '\n'), f);
    rmSync(dir, { recursive: true, force: true });
  });
  // security: an SVG is a document; ours are shapes only
  test('no script, link, outside address, style or text in any SVG; all under 60 kB; ids that cannot clash', () => {
    const ids = new Set();
    for (const [dir, f] of ['art', 'logo'].flatMap((d) => readdirSync(path.join(root, 'src', d)).map((x) => [d, x]))) {
      const s = readFileSync(path.join(root, 'src', dir, f), 'utf8');
      assert.ok(s.length < 60_000, `${f}: ${s.length} bytes`);
      assert.doesNotMatch(s, /<script|<foreignObject|<image|<use|<style|<text|\son\w+=|href=|javascript:|data:|<!ENTITY/i, f);
      assert.equal(s.replace('http://www.w3.org/2000/svg', '').includes('://'), false, f);
      for (const m of s.matchAll(/\sid="([^"]+)"/g)) {
        assert.equal(ids.has(m[1]), false, `${f}: id ${m[1]}`);
        ids.add(m[1]);
      }
    }
  });
});
