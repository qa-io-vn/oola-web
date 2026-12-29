// The cups, seen from the front with the eye a little above the rim (so the ring of the lid shows). Unit: millimetre;
// the bottom of the cup is y = 0, its middle x = 0. The cup, the lid and the straw are the brand book's; what is in
// the cup follows the ingredients of the shop's menu.
import { circle, oval, path, box, clip, g, put, poly, pearl, cube, dice, straw, dippedStrawD, copperStraw, inkBehind, f } from './lib.mjs';
import { jasmine, lotus, lychee, lycheePeeled, riceGrain, barley, puff, palmSeed, pineapple, pineappleBit } from './cores.mjs';

const K = 0.15; // how flat a circle looks from the side
const S = { H: 116, T: 45, B: 31 };
const H = -S.H;
const bottom = -S.B * K;
const half = (y) => S.B + (S.T - S.B) * (-y / S.H); // half the width at height y (y is negative)

/** The body of the cup from y0 down to y1; inset: how far inside the wall. */
const body = (y0, y1, inset = 0, r = 5) => {
  const a = half(y0) - inset;
  const b = half(y1) - inset;
  const cx = b * Math.cos(0.5);
  const cy = y1 + b * K * Math.sin(0.5);
  const u = half(y1 - r) - inset;
  return `M${f(-a)} ${f(y0)}A${f(a)} ${f(a * K)} 0 0 0 ${f(a)} ${f(y0)}L${f(u)} ${f(y1 - r)}Q${f(b)} ${f(y1 + b * K * 0.1)} ${f(cx)} ${f(cy)}A${f(b)} ${f(b * K)} 0 0 1 ${f(-cx)} ${f(cy)}Q${f(-b)} ${f(y1 + b * K * 0.1)} ${f(-u)} ${f(y1 - r)}Z`;
};
/** The border of two layers: half circles in a row. */
const waves = (y, n, h) => {
  const w = half(y) + 2;
  const b = (2 * w) / n;
  let o = `M${f(-w)} 10V${f(y)}`;
  for (let i = 0; i < n; i++) o += `A${f(b / 2)} ${f(h)} 0 0 ${i % 2} ${f(-w + b * (i + 1))} ${f(y)}`;
  return `${o}V10Z`;
};
const LID_EDGE = `M-48 ${H}A48 7.2 0 0 1 48 ${H}V${H + 2.6}A48 7.2 0 0 1 -48 ${H + 2.6}Z`;
const lid = (inside, light) => {
  const i = 28;
  return (
    path(`M-48 ${H}V${H + 2.6}A48 7.2 0 0 0 48 ${H + 2.6}V${H}Z`, 'dongDam') + oval(0, H, 48, 7.2, 'dong') + oval(0, H, i, i * K, inside) +
    clip(`<ellipse cx="0" cy="${H}" rx="${i}" ry="${f(i * K)}"/>`, oval(0, H + 2.4, i, i * K, light)) +
    path(`M-43.6 ${f(H - 0.6)}A44 6.6 0 0 1 -20 ${f(H - 5.6)}L-18.6 ${f(H - 4.5)}A41 6.2 0 0 0 -40.6 ${f(H + 0.1)}Z`, 'dongSang')
  );
};
/** Rows of round things lying on the bottom. */
const bed = (rows, r, draw) =>
  rows.map((m, j) => {
    const y = -r - 1.6 - j * r * 1.75;
    const w = half(y) - 3.4 - r;
    return Array.from({ length: m }, (_, i) => { const x = -w + (2 * w * i) / (m - 1); return draw(x, y - Math.abs(x / w) ** 2 * 2.4 * (j ? 1 : 1.2) + 1.4, j * 10 + i); }).join('');
  }).join('');
const ice = (list, op = 0.42) => list.map(([x, y, s, q]) => cube(x, y, s, q, 'trang', 'trang', op)).join('');
const at = (list, draw) => list.map(([x, y, s, q]) => put(x, y, s, draw, q)).join('');
/** A layer of cream on top, its lower edge scalloped. */
const creamTop = (y, k = 'kem', dark = 'kemDam') => {
  const b = [[-33, 0, 13], [-15, 2, 11], [2, -1, 13], [20, 2, 11], [36, 0, 12]];
  return b.map(([x, d, r]) => circle(x + 1, y + d + 2.4, r, dark)).join('') + b.map(([x, d, r]) => circle(x - 0.6, y + d, r, k)).join('') + box(-50, -118, 100, 118 + y + 0.4, 0, k);
};
const milkFoam = (k) => [[-38, 5], [-29, 7], [-17, 5.4], [-7, 7.6], [5, 5], [15, 7.2], [27, 6], [37, 6.6]].map(([x, r], i) => circle(x, H + 19.2 + (i % 2) * 1.4, r, k)).join('') + box(-50, H + 11, 100, 8, 0, k);

/** [what it is, colour of the drink, its light shade, colour seen in the lid, what floats in it, the straw shows through] */
export const CUPS = {
  'tran-chau': ['Trà sữa, trân châu', 'ts', 'tsSang', ['ts', 'tsSang'], () => bed([6, 6, 7], 4.7, (x, y) => pearl(x, y, 4.7)) + [[-19, -31], [6, -30.5], [27, -33], [-4, -38]].map(([x, y]) => pearl(x, y, 4.7)).join('')],
  'gao-rang-ho-phach': ['Trà sữa gạo rang, đác rim đường đen', 'hp', 'hpSang', ['hp', 'hpSang'], () =>
    path('M-46 -96Q-40 -70 -38 -40T-30 4H-20Q-30 -30 -30 -56T-38 -100ZM8 -104Q14 -80 8 -58T14 4H28Q18 -30 22 -56T18 -104Z', 'hpDam') + milkFoam('hpSang') +
    at([[-26, -91, 0.72, 20], [-8, -95, 0.72, -24], [10, -90, 0.72, 12], [27, -94, 0.72, -36], [-17, -84, 0.72, -10], [20, -83, 0.72, 40]], riceGrain(11)) +
    at([[-18, -7, 0.72, -12], [0, -6, 0.72, 10], [18, -8, 0.72, -20], [-10, -17, 0.72, 16], [9, -17, 0.72, -8], [-23, -20, 0.72, 40], [24, -21, 0.72, 24], [-1, -28, 0.72, -18]], palmSeed())],
  'o-long-lua-mach': ['Ô long sữa, lúa mạch rang, hạt nổ kiều mạch', 'ol', 'olSang', ['ol', 'olSang'], () =>
    milkFoam('olSang') + at([[-30, -96, 1, 10], [-18, -92, 1, 50], [-5, -97, 1, 0], [8, -92, 1, 70], [21, -97, 1, 20], [33, -92, 1, 0], [-24, -86, 0.86, 30], [14, -85, 0.86, 10]], puff(5.4)) +
    at([[-20, -7, 0.8, 16], [-3, -6, 0.8, -20], [15, -7, 0.8, 24], [-12, -16, 0.8, -34], [6, -16, 0.8, 8], [24, -18, 0.8, -28], [-24, -24, 0.8, 50], [-4, -26, 0.8, 20], [14, -27, 0.8, -14]], barley(11)) +
    ice([[-16, -62, 16, 14], [10, -66, 15, -18]])],
  'o-long-nhai-sua': ['Ô long sữa, hoa nhài', 'ol', 'olSang', ['ol', 'olSang'], () => milkFoam('olSang') + ice([[24, -78, 15, 28], [-24, -34, 14, 12]]) + put(-13, -72, 1, jasmine(17), 8) + put(13, -48, 1, jasmine(15), 30) + put(-6, -20, 1, jasmine(12), -14)],
  'o-long-le-chi': ['Ô long, vải', 'vai', 'vaiSang', ['vai', 'vaiSang'], () => put(-17, -15, 1, lycheePeeled(11.5)) + put(5.5, -14, 1, lycheePeeled(11, 70)) + put(20.5, -30, 1, lycheePeeled(10.5, 200)) + put(-2.5, -34.5, 1, lychee(11.5, 120)) + put(-22, -39, 1, lycheePeeled(9.5, 310)) + ice([[-23, -87, 17, -12], [0, -84, 16, 22], [25, -88, 17, 8]]), true],
  'o-long-sen-vang': ['Ô long, sen vàng, kem cheese', 'tra', 'traSang', ['kem', 'kemSang'], () => ice([[-22, -66, 16, 18], [23, -62, 16, -14], [-20, -14, 14, 30], [20, -17, 14, -22]]) + put(1, -40, 1, lotus(26, 'sv')) + creamTop(-90), true],
  'matcha-xoai': ['Matcha, xoài, sữa', 'mc', 'mcSang', ['mc', 'mcSang'], () =>
    path(waves(-68, 5, 7), 'mcSang') + path(waves(-62, 5, 7), 'sm') + path(waves(-34, 5, 6), 'xoaiSang') + path(waves(-29, 5, 6), 'xoai') +
    [[-18, -9, 13, 12], [0, -8, 13, -16], [17, -10, 12, 20], [-9, -21, 11, 32], [9, -22, 11, -8]].map(([x, y, s, q]) => dice(x, y, s, q, 'xoai')).join('') + ice([[-22, -89, 17, 16], [2, -84, 17, -14], [25, -90, 16, 24]])],
  'cold-brew-dua': ['Cà phê ủ lạnh, dứa', 'cb', 'cbSang', ['cb', 'cbSang'], () =>
    put(-11, -58, 1, pineapple(19, 'cbSang'), 8) + put(17, -36, 1, pineapple(17, 'cbSang'), 20) + at([[-19, -13, 0.8, -10], [1, -11, 0.8, 16], [19, -11, 0.7, -26], [-14, -31, 0.7, 30]], pineappleBit(1)) + ice([[-24, -89, 17, 16], [2, -86, 16, -18], [26, -84, 16, 24]], 0.34)],
  'cacao-kem-man': ['Cacao, sữa tươi, kem muối', 'sc', 'scSang', ['kem', 'kemSang'], () =>
    [[-20, -58, 5], [14, -52, 7], [-2, -42, 4], [24, -34, 3], [-15, -28, 3.4], [6, -22, 5], [-8, -66, 3], [22, -66, 4]].map(([x, y, r]) => circle(x, y, r, 'scSang')).join('') + creamTop(-89) +
    [[-28, -96, 20], [-12, -92, 50], [4, -97, 10], [21, -92, 35], [33, -98, 60], [-20, -101, 5], [13, -102, 40]].map(([x, y, q]) => put(x, y, 1, box(-1.7, -1.7, 3.4, 3.4, 0.6, 'muoiDam') + box(-1.7, -1.7, 2.7, 2.7, 0.5, 'muoi'), q)).join('')],
};

const STRAW = [0, H + 0.8, 8.5, H - 62, 12];

export function cup(key, { ink = 0 } = {}) {
  const [, k, light, [inLid, inLidLight], inside, showStraw] = CUPS[key];
  const edge = (d) => (ink ? inkBehind(d, ink) : '');
  const top = H + 12; // the surface of the drink
  const w = half(top) - 2.2;
  let drink = box(-60, H - 9, 120, S.H + 12, 0, 'ly') + box(-60, top, 120, S.H, 0, k) + oval(0, top, w, w * K, k);
  if (showStraw) drink += straw(-6.6, -4, -1, H, 11, 'dong', 0.3);
  drink += inside();
  drink += clip(`M-60 ${top - 20}H60V${top}H${f(w)}A${f(w)} ${f(w * K)} 0 0 1 ${f(-w)} ${top}H-60Z`, box(-60, top - 20, 120, 20, 0, 'ly')) + oval(0, top, w, w * K, inLid === 'kem' ? 'kem' : light);
  // the wall: one darker side at the right, one streak of light at the left, shaped like the straw
  const shade = path(poly([[half(H) * 0.74, H], [60, H], [60, 10], [half(0) * 0.66, 10]]), 'nau', 0.1);
  const a = half(H + 26) * 0.78;
  const b = half(-20) * 0.78;
  const strawInLid = ink ? edge(dippedStrawD(...STRAW, '')) + copperStraw(...STRAW, dippedStrawD(...STRAW)) : copperStraw(...STRAW);
  return edge(body(H, bottom)) + path(body(H, bottom), 'lyDam') + clip(body(H + 1, bottom - 0.4, 2.2), drink) + clip(body(H, bottom), shade) + straw(-b, -20, -a, H + 24, 4.6, 'trang', 0.5) + edge(LID_EDGE) + lid(inLid, inLidLight) + strawInLid;
}
