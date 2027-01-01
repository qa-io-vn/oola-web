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
import { SHOP_KEYS, svgSize } from '../../src/templates/data.mjs';
import { artSize } from '../../src/templates/layout.mjs';
import { matTien, diaDiem } from '../../scripts/draw/mat-tien.mjs';
import { khayQuai, TRAY_BOX, TRAY_CUPS, TRAY_INK } from '../../scripts/draw/khay.mjs';
import { P as DRAWING_COLOURS } from '../../scripts/draw/lib.mjs';
import { CORES, core } from '../../scripts/draw/cores.mjs';
import { CUPS, cup } from '../../scripts/draw/cups.mjs';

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
  test('about the shop: what its own Google business profile says (2026-12-24), and Pan with the map, which the owner asked for (2027-01-01); every other fact is still null', () => {
    const s = json('data/shop.json');
    assert.equal(s.area, 'Ecopark');
    assert.deepEqual(s.line, { vi: 'Trà ô long đậm vị', en: 'Bold oolong tea' });
    for (const k of SHOP_KEYS.filter((x) => !['area', 'line', 'address', 'addressParts', 'mapsLink', 'phone', 'hours', 'pan'].includes(x))) assert.equal(s[k], null, k);
    assert.equal(s.pan, true);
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
const INK = '#2B2724';
const SHELF = { ink: 2.6, cupHeight: 230, coreWidth: 60 };
const CUP_BOX = { width: 300, height: 520, middle: 150, foot: 500, scale: 2.3 };
const inkStrokes = (svg) => [...svg.matchAll(/<(?:path|circle)\b[^>]*\sstroke="#2B2724"[^>]*\/>/g)].map((m) => m[0]);
const numberOf = (tag, name) => Number(tag.match(new RegExp(`\\s${name}="(-?[\\d.]+)"`))[1]);
const arcPoints = ([x0, y0], [rx, ry, , large, sweep, x, y]) => {
  const [mx, my] = [(x0 - x) / 2, (y0 - y) / 2];
  const grow = Math.max(1, Math.hypot(mx / rx, my / ry));
  const [a, b] = [rx * grow, ry * grow];
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (a * a * b * b) / (a * a * my * my + b * b * mx * mx) - 1));
  const [cx, cy] = [(k * a * my) / b + (x0 + x) / 2, (-k * b * mx) / a + (y0 + y) / 2];
  const from = Math.atan2((y0 - cy) / b, (x0 - cx) / a);
  const fullTurn = 2 * Math.PI;
  const turn = (((Math.atan2((y - cy) / b, (x - cx) / a) - from) % fullTurn) + fullTurn) % fullTurn - (sweep ? 0 : fullTurn);
  return Array.from({ length: 65 }, (_, i) => [cx + a * Math.cos(from + (turn * i) / 64), cy + b * Math.sin(from + (turn * i) / 64)]);
};
const reach = (d) => {
  const points = [];
  let at = [0, 0];
  for (const [, command, rest] of d.matchAll(/([MLQAVHZ])([^MLQAVHZ]*)/g)) {
    const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (command === 'A') points.push(...arcPoints(at, n));
    if (command === 'Q') points.push(n.slice(0, 2));
    if (command === 'V') at = [at[0], n[0]];
    else if (command === 'H') at = [n[0], at[1]];
    else if (command !== 'Z') at = n.slice(-2);
    points.push(at);
  }
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
};

describe('the drawings', () => {
  const words = (i) => `${i.vi} | ${i.desc?.vi ?? ''}`;
  const art = (f) => readFileSync(path.join(root, 'src/art', f), 'utf8');
  test('every dish has a core, and the core shows only what the dish holds', () => {
    for (const i of items) {
      assert.ok(i.core && SHOWS[i.core], `${i.vi}: ${i.core}`);
      for (const re of SHOWS[i.core]) assert.match(words(i), re, `${i.vi} has the core "${i.core}"`);
    }
  });
  test('every drawn core belongs to a dish of the menu', () => assert.deepEqual(Object.keys(CORES).filter((k) => !items.some((i) => i.core === k)), []));
  test('src/art holds exactly what the drawing script draws (cores, cups, the big name, the shop front, the find-us drawing, the two-cup tray) and no file kept by hand', () => {
    const have = readdirSync(path.join(root, 'src/art')).sort();
    const want = [...Object.keys(CORES).map((k) => `ruot-${k}.svg`), ...Object.keys(CUPS).map((k) => `ly-${k}.svg`), 'ten-oola.svg', 'mat-tien.svg', 'dia-diem.svg', 'khay-quai.svg'].sort();
    assert.deepEqual(have, want);
    const dir = mkdtempSync(path.join(tmpdir(), 'oola-draw-'));
    execFileSync(process.execPath, ['scripts/draw/draw.mjs', dir], { cwd: root, stdio: 'pipe' });
    const drawn = readdirSync(dir);
    assert.deepEqual([...drawn].sort(), want, 'the drawing script draws every file of src/art');
    for (const f of drawn) assert.equal(readFileSync(path.join(dir, f), 'utf8'), readFileSync(path.join(root, 'src/art', f), 'utf8').replace(/\r\n/g, '\n'), f);
    rmSync(dir, { recursive: true, force: true });
  });
  test('the shop front and the find-us drawing: one function each, shapes only, their own ids, a box the page can rely on, light enough', () => {
    assert.equal(matTien(), art('mat-tien.svg'));
    assert.equal(diaDiem(), art('dia-diem.svg'));
    const scenes = [['mat-tien.svg', 'mt-', 60_000], ['dia-diem.svg', 'dd-', 10_000]];
    for (const [file, idPrefix, mostBytes] of scenes) {
      const svg = art(file);
      assert.ok(Buffer.byteLength(svg) <= mostBytes, `${file}: ${Buffer.byteLength(svg)} bytes`);
      assert.doesNotMatch(svg, /<text|<tspan|<image|<filter|\sfilter=|Gradient|<style|\sstyle=|<script|<pattern|<mask|<foreignObject/i, file);
      for (const [, id] of svg.matchAll(/\sid="([^"]+)"/g)) assert.ok(id.startsWith(idPrefix), `${file}: id ${id}`);
    }
    assert.deepEqual(svgSize(path.join(root, 'src/art/dia-diem.svg')), { w: 600, h: 600 });
    const shopFront = svgSize(path.join(root, 'src/art/mat-tien.svg'));
    assert.deepEqual(shopFront, { w: 1600, h: 900 });
    assert.match(art('mat-tien.svg'), /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 1600 900"/);
    assert.deepEqual(artSize('mat-tien'), shopFront);
  });
  test('the two-cup tray: one function; two cups of the shelf stand in a paper tray with a handle, all in the colours of the drawings and under one weight of ink; nothing of an older name', () => {
    const svg = art('khay-quai.svg');
    assert.equal(khayQuai(), svg);
    assert.ok(svg.startsWith(`<svg xmlns="http://www.w3.org/2000/svg" width="${TRAY_BOX.width}" height="${TRAY_BOX.height}" viewBox="${TRAY_BOX.left} ${TRAY_BOX.top} ${TRAY_BOX.width} ${TRAY_BOX.height}">`));
    assert.deepEqual(svgSize(path.join(root, 'src/art/khay-quai.svg')), { w: 232, h: 254 });
    assert.equal(TRAY_BOX.width / TRAY_BOX.height, 464 / 508, 'the page reserves a box of 464 by 508');
    assert.ok(Buffer.byteLength(svg) <= 20_000, `${Buffer.byteLength(svg)} bytes`);
    assert.doesNotMatch(svg, /<text|<tspan|<image|<filter|\sfilter=|Gradient|<style|\sstyle=|\sclass=|<script|<pattern|<mask|<foreignObject/i);
    for (const [, id] of svg.matchAll(/\sid="([^"]+)"/g)) assert.match(id, /^khay-quai-\d+$/);
    assert.deepEqual(TRAY_CUPS, ['tran-chau', 'o-long-sen-vang']);
    for (const key of TRAY_CUPS) assert.ok(CUPS[key], `no cup "${key}"`);
    const colours = new Set([...svg.matchAll(/\s(?:fill|stroke)="(#[0-9A-Fa-f]{3,8})"/g)].map((m) => m[1]));
    const palette = new Set(Object.values(DRAWING_COLOURS));
    for (const colour of colours) assert.ok(palette.has(colour), `${colour} is no colour of the drawings`);
    for (const paper of ['giay', 'giaySang', 'giayDam']) assert.ok(colours.has(DRAWING_COLOURS[paper]), paper);
    assert.equal(DRAWING_COLOURS.giay, '#EDB26B', 'the paper is the lamp amber of the site');
    const ink = inkStrokes(svg);
    assert.equal(ink.length, 3 + TRAY_CUPS.length * 3, 'the handle, its hand hole and the front of the tray, then body, lid and straw of each cup');
    for (const stroke of ink) assert.equal(numberOf(stroke, 'stroke-width'), TRAY_INK * 2);
    const [left, top, right, bottom] = [TRAY_BOX.left, TRAY_BOX.top, TRAY_BOX.left + TRAY_BOX.width, TRAY_BOX.top + TRAY_BOX.height];
    const ownInk = [ink[0], ink[1], ink.at(-1)];
    for (const stroke of ownInk) {
      assert.match(stroke, /^<path fill="none" stroke="#2B2724" stroke-width="[\d.]+" stroke-linejoin="round" d="[MLQAVHZ\d\s.-]+"\/>$/);
      const reached = reach(stroke.match(/\sd="([^"]+)"/)[1]);
      assert.ok(reached.left - TRAY_INK >= left && reached.right + TRAY_INK <= right && reached.top - TRAY_INK >= top && reached.bottom + TRAY_INK <= bottom, `ink out of the box: ${JSON.stringify(reached)}`);
    }
    const cupsStandAt = [...svg.matchAll(/<g transform="translate\((-?[\d.]+) (-?[\d.]+)\)"><path fill="none" stroke="#2B2724"/g)].map((m) => [Number(m[1]), Number(m[2])]);
    assert.deepEqual(cupsStandAt, [[-57, -24], [57, -24]], 'the two cups stand side by side, their feet behind the front of the tray');
    assert.ok(reach(ownInk[2].match(/\sd="([^"]+)"/)[1]).top < -24, 'the front of the tray rises above the feet of the cups');
  });
  test('the shop front in a box wider than its frame: the drawing holds to the right and the bottom, and its lawn runs on to the left of the frame, so a wide window shows no empty band beside it', () => {
    const svg = art('mat-tien.svg');
    assert.match(svg, /^<svg [^>]*viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMax meet"/);
    assert.doesNotMatch(art('dia-diem.svg'), /preserveAspectRatio/);
    const lawn = svg.match(/<path d="(M-[^"]+Z)" fill="#A3C77A"\/>/);
    assert.ok(lawn, 'the lawn is one closed shape that starts left of the frame');
    const lawnPoints = lawn[1].replace(/[MCZ]/g, ' ').replace(/-/g, ' -').trim().split(/\s+/).map(Number);
    assert.ok(lawnPoints.every(Number.isFinite), 'the lawn is drawn with M and C only');
    const lawnXs = lawnPoints.filter((_, i) => i % 2 === 0);
    const lawnYs = lawnPoints.filter((_, i) => i % 2 === 1);
    assert.ok(Math.min(...lawnXs) <= -1300, `the lawn stops at x = ${Math.min(...lawnXs)}`);
    assert.ok(Math.max(...lawnXs) >= 960, `the lawn reaches only x = ${Math.max(...lawnXs)} under the shop`);
    assert.ok(Math.min(...lawnYs) >= 780 && Math.max(...lawnYs) <= 900, `the lawn lies between y = ${Math.min(...lawnYs)} and ${Math.max(...lawnYs)}`);
  });
  test('the ink outline is an option of the drawing functions, off unless asked for; the big name carries no ink', () => {
    for (const k of Object.keys(CORES)) assert.deepEqual(inkStrokes(core(k)), [], k);
    for (const k of Object.keys(CUPS)) assert.deepEqual(inkStrokes(cup(k)), [], k);
    assert.equal(art('ten-oola.svg').includes(INK), false);
  });
  test('every core wears one ink ring: a stroked circle drawn last on the edge of the drawing, inside the box, 2.6 px thick on a core 60 px wide', () => {
    for (const k of Object.keys(CORES)) {
      const svg = art(`ruot-${k}.svg`);
      const [ring, ...more] = inkStrokes(svg);
      assert.match(svg, /^<svg [^>]*viewBox="-50 -50 100 100">/, k);
      assert.doesNotMatch(svg, /<filter|\sfilter=|\sstyle=|\sclass=/, k);
      assert.deepEqual(more, [], k);
      assert.match(ring, /^<circle cx="0" cy="0" r="[\d.]+" fill="none" stroke="#2B2724" stroke-width="[\d.]+"\/>$/, k);
      assert.ok(svg.endsWith(`${ring}</svg>\n`), `${k}: the ring is not the last thing drawn`);
      const [r, width] = [numberOf(ring, 'r'), numberOf(ring, 'stroke-width')];
      assert.ok(r + width / 2 <= 50, `${k}: the ring reaches ${r + width / 2}`);
      assert.ok(svg.includes(`<g transform="scale(${+(r / 50).toFixed(3)})"><clipPath`), `${k}: the drawing does not end on the middle of the ring`);
      assert.ok(Math.abs((width * SHELF.coreWidth) / 100 - SHELF.ink) < 0.05, `${k}: a ring ${width} wide`);
    }
  });
  test('every cup wears the ink round its body, its lid and the sides of its straw: round strokes with their inner half under the shape, inside the box, as thick on a cup 230 px high as the ring of a core 60 px wide; the foot stays in the middle on y = 500', () => {
    for (const k of Object.keys(CUPS)) {
      const svg = art(`ly-${k}.svg`);
      const ink = inkStrokes(svg);
      assert.ok(svg.startsWith(`<svg xmlns="http://www.w3.org/2000/svg" width="${CUP_BOX.width}" height="${CUP_BOX.height}" viewBox="0 0 ${CUP_BOX.width} ${CUP_BOX.height}"><g transform="translate(${CUP_BOX.middle} ${CUP_BOX.foot}) scale(${CUP_BOX.scale})">`), k);
      assert.doesNotMatch(svg, /<filter|\sfilter=|\sstyle=|\sclass=/, k);
      assert.equal(ink.length, 3, k);
      const widths = new Set();
      for (const stroke of ink) {
        assert.match(stroke, /^<path fill="none" stroke="#2B2724" stroke-width="[\d.]+" stroke-linejoin="round" d="[MLQAVZ\d\s.-]+"\/>$/, k);
        assert.match(svg.slice(svg.indexOf(stroke) + stroke.length), /^<path fill="#[0-9A-F]{6}" d="/, `${k}: no shape lies on the inner half of the ink`);
        const half = numberOf(stroke, 'stroke-width') / 2;
        widths.add(half);
        const { left, right, top, bottom } = reach(stroke.match(/\sd="([^"]+)"/)[1]);
        const inBox = [CUP_BOX.middle + CUP_BOX.scale * (left - half), CUP_BOX.width - CUP_BOX.middle - CUP_BOX.scale * (right + half), CUP_BOX.foot + CUP_BOX.scale * (top - half), CUP_BOX.height - CUP_BOX.foot - CUP_BOX.scale * (bottom + half)];
        assert.ok(Math.min(...inBox) >= 0, `${k}: room left, right, above, below: ${inBox.map((n) => n.toFixed(1))}`);
      }
      assert.equal(widths.size, 1, k);
      const [shown] = widths;
      assert.ok(Math.abs((shown * CUP_BOX.scale * SHELF.cupHeight) / CUP_BOX.height - SHELF.ink) < 0.05, `${k}: ink ${shown} wide`);
      const body = reach(ink[0].match(/\sd="([^"]+)"/)[1]);
      assert.ok(Math.abs(body.bottom) < 0.1 && Math.abs(body.left + body.right) < 0.1, `${k}: foot at ${body.bottom}, sides ${body.left} and ${body.right}`);
    }
  });
  // security: an SVG is a document; ours are shapes only
  test('no script, link, outside address, style or text in any SVG; all under 60 kB; ids that cannot clash', () => {
    const ids = new Set();
    for (const [dir, f] of ['art', 'logo', 'pan'].flatMap((d) => readdirSync(path.join(root, 'src', d)).filter((x) => x.endsWith('.svg')).map((x) => [d, x]))) {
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
