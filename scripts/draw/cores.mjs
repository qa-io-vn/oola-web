// What is inside the ring, seen from straight above: radius 50, filled to the edge. One drawing per thing in the cup.
// tran-chau, sua, vai and matcha are the brand book's own; the rest are drawn the same way for the dishes of the
// shop's menu. A core never shows a thing that the dish does not hold.
import { circle, oval, path, line, box, clip, g, put, polar, poly, straw, pearl, cube, dice, drop, inkRing, contrast, f, RAD } from './lib.mjs';

let ringed = false;
const readsAsInk = (k) => contrast(k, 'nau') < 1.5;
/** A ground of two shades: the dark one shows as a crescent at the bottom right, unless an ink ring stands there and
 * the dark shade reads as ink. */
const ground = (k, dark = `${k}Dam`) => (ringed && readsAsInk(dark) ? circle(0, 0, 50, k) : circle(0, 0, 50, dark) + circle(-2.6, -2.6, 47.6, k));
const gleam = (k) => path('M-47.6 -14A49.6 49.6 0 0 1 -10 -48.6A62 62 0 0 0 -47.6 -14Z', k);
const dots = (list, k, op) => list.map(([x, y, r]) => circle(x, y, r, k, op)).join('');
/** n things on a circle of radius r; fn(x, y, angle, i). */
const around = (n, r, fn, turn = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = (360 / n) * i + turn;
    const [x, y] = polar(r, a);
    return fn(x, y, a, i);
  }).join('');
const each = (list, fn) => list.map((a, i) => fn(...a, i)).join('');

// ---------- parts, drawn around (0, 0) ----------
/** A pointed petal from the centre up to -h, w to each side. */
const petalD = (h, w) => `M0 0C${f(w * 0.9)} ${f(-h * 0.22)} ${f(w * 1.05)} ${f(-h * 0.66)} 0 ${f(-h)}C${f(-w * 1.05)} ${f(-h * 0.66)} ${f(-w * 0.9)} ${f(-h * 0.22)} 0 0Z`;
const petals = (n, h, w, k, turn = 0) => Array.from({ length: n }, (_, i) => g(`rotate(${f((360 / n) * i + turn)})`, path(petalD(h, w), k))).join('');

export const jasmine = (r) =>
  around(6, r * 0.56, (x, y, a) => g(`translate(${f(x)} ${f(y)}) rotate(${f(a)})`, oval(0, 0, r * 0.46, r * 0.27, 'trang') + oval(r * 0.02, r * 0.1, r * 0.34, r * 0.1, 'nhSang')), -90) + circle(0, 0, r * 0.19, 'nhi');
/** A lotus from above: three rounds of petals and the seed head. */
export const lotus = (r, k) =>
  petals(8, r, r * 0.36, `${k}Dam`, 22.5) + petals(8, r * 0.86, r * 0.31, k) + petals(8, r * 0.64, r * 0.24, `${k}Sang`, 22.5) + circle(0, 0, r * 0.25, 'svDam') + circle(-r * 0.02, -r * 0.02, r * 0.2, 'guong') + around(5, r * 0.1, (x, y) => circle(x, y, r * 0.036, 'laDam'));
const magnolia = (r) => petals(8, r, r * 0.2, 'smDam', 12) + petals(8, r * 0.95, r * 0.15, 'trang', 12) + petals(5, r * 0.52, r * 0.13, 'kem', 40) + circle(0, 0, r * 0.12, 'guong');
const mum = (r) => petals(14, r, r * 0.17, 'cucDam') + petals(14, r * 0.84, r * 0.13, 'cuc', 12.8) + circle(0, 0, r * 0.32, 'svDam') + circle(-r * 0.03, -r * 0.03, r * 0.26, 'sv');

/** A slice of citrus: [rind dark, rind, pith, flesh, flesh light]. */
export const slice = (n, [rindDark, rind, pith, flesh, light]) => {
  const segments = (r1, r2, pinch, k) => {
    let o = '';
    for (let i = 0; i < n; i++) {
      const a = (360 / n) * i - 90;
      const m = 180 / n - pinch / r2 / RAD;
      const p = (r, t) => polar(r, a + t);
      const [tip, s1, s2, c1, c2, e1, e2] = [p(r1, 0), p(r2 - 6, -m + 0.6), p(r2 - 6, m - 0.6), p(r2 - 1, -m), p(r2 - 1, m), p(r2, -m + 5), p(r2, m - 5)].map(([x, y]) => `${f(x)} ${f(y)}`);
      o += `M${tip}L${s1}Q${c1} ${e1}A${r2} ${r2} 0 0 1 ${e2}Q${c2} ${s2}Z`;
    }
    return path(o, k);
  };
  return circle(0, 0, 50, rindDark) + circle(-1, -1, 48.4, rind) + circle(0, 0, 43, pith) + segments(5, 39.5, 1.5, flesh) + segments(9, 33, 3.4, light);
};
export const LEMON = ['chanhDam', 'chanh', 'cuiChanh', 'chanh', 'chanhSang'];
export const LIME = ['xanhDam', 'xanh', 'cuiChanh', 'xanh', 'xanhSang'];
export const POMELO = ['buoiVoDam', 'buoiVo', 'cuiBuoi', 'buoi', 'buoiSang'];

export const lycheePeeled = (r, q = 0) =>
  g(`rotate(${q})`, circle(0, 0, r, 'thitDam') + circle(-r * 0.1, -r * 0.1, r * 0.9, 'thit') + path(`M${f(-r * 0.1)} ${f(-r * 0.62)}a${f(r * 0.4)} ${f(r * 0.4)} 0 0 1 ${f(r * 0.7)} ${f(r * 0.3)}a${f(r * 0.62)} ${f(r * 0.62)} 0 0 0 ${f(-r * 0.7)} ${f(-r * 0.3)}Z`, 'vaiDam'));
export const lychee = (r, q = 0) => {
  let bumps = '';
  for (let j = -3; j <= 3; j++) {
    for (let i = -3; i <= 3; i++) {
      const x = (i + (j & 1 ? 0.5 : 0)) * r * 0.4;
      const y = j * r * 0.35;
      if (Math.hypot(x, y) < r * 0.84) bumps += circle(x, y, r * 0.11, 'vvSang');
    }
  }
  return g(`rotate(${q})`, circle(0, 0, r, 'vvDam') + circle(-r * 0.07, -r * 0.07, r * 0.93, 'vv') + bumps);
};

/** A dollop of cream from above: a scalloped edge and two turns of the spoon. [plain, light, dark] */
export const cream = (r, [k, light, dark] = ['kem', 'kemSang', 'kemDam']) =>
  around(9, r * 0.7, (x, y) => circle(x + r * 0.035, y + r * 0.035, r * 0.39, dark)) + around(9, r * 0.7, (x, y) => circle(x - r * 0.015, y - r * 0.015, r * 0.35, k)) + circle(0, 0, r * 0.7, k) +
  circle(r * 0.06, r * 0.06, r * 0.52, dark) + circle(0, 0, r * 0.47, light) + circle(-r * 0.08, r * 0.06, r * 0.33, dark) + circle(-r * 0.1, r * 0.03, r * 0.27, k) + circle(-r * 0.02, -r * 0.04, r * 0.12, light);
const salt = (list) => each(list, (x, y, q) => put(x, y, 1, box(-2.6, -2.6, 5.2, 5.2, 1, 'muoiDam') + box(-2.6, -2.6, 4.2, 4.2, 0.9, 'muoi'), q));

export const riceGrain = (L) => oval(0, 0, L, L * 0.38, 'grDam') + oval(-L * 0.06, -L * 0.05, L * 0.84, L * 0.27, 'gr') + oval(-L * 0.2, -L * 0.1, L * 0.4, L * 0.09, 'grSang');
export const barley = (L) =>
  path(`M${f(-L)} 0Q${f(-L * 0.4)} ${f(-L * 0.56)} ${f(L * 0.5)} ${f(-L * 0.36)}Q${f(L * 0.92)} ${f(-L * 0.2)} ${f(L)} 0Q${f(L * 0.92)} ${f(L * 0.2)} ${f(L * 0.5)} ${f(L * 0.36)}Q${f(-L * 0.4)} ${f(L * 0.56)} ${f(-L)} 0Z`, 'luaDam') +
  path(`M${f(-L * 0.84)} 0Q${f(-L * 0.36)} ${f(-L * 0.44)} ${f(L * 0.46)} ${f(-L * 0.28)}Q${f(L * 0.8)} ${f(-L * 0.16)} ${f(L * 0.84)} 0Q${f(-L * 0.1)} ${f(L * 0.1)} ${f(-L * 0.84)} 0Z`, 'lua') +
  path(`M${f(-L * 0.6)} ${f(-L * 0.1)}Q0 ${f(-L * 0.38)} ${f(L * 0.5)} ${f(-L * 0.2)}Q0 ${f(-L * 0.2)} ${f(-L * 0.6)} ${f(-L * 0.1)}Z`, 'luaSang');
/** A puffed buckwheat grain. */
export const puff = (r) => {
  const lumps = [[-0.5, -0.2, 0.56], [0.1, -0.5, 0.5], [0.56, -0.02, 0.52], [0.16, 0.46, 0.54], [-0.4, 0.42, 0.46]];
  return each(lumps, (x, y, q) => circle(x * r + 0.6, y * r + 0.6, q * r, 'noDam')) + each(lumps, (x, y, q) => circle(x * r, y * r, q * r * 0.9, 'no')) + line(`M${f(-r * 0.3)} ${f(r * 0.04)}Q0 ${f(-r * 0.2)} ${f(r * 0.3)} ${f(r * 0.06)}`, 'noDam', r * 0.16);
};
export const palmSeed = (a = 11, b = 7.4) => oval(0, 0, a, b, 'dacDam') + oval(-a * 0.06, -b * 0.1, a * 0.88, b * 0.82, 'dac') + oval(-a * 0.3, -b * 0.34, a * 0.34, b * 0.17, 'trang');
const pistachio = (L) => oval(0, 0, L, L * 0.68, 'dcVoDam') + oval(-L * 0.05, -L * 0.05, L * 0.92, L * 0.58, 'dcVo') + oval(L * 0.06, 0, L * 0.74, L * 0.38, 'dcLua') + oval(L * 0.06, -L * 0.03, L * 0.68, L * 0.3, 'dc') + oval(-L * 0.06, -L * 0.1, L * 0.42, L * 0.1, 'dcSang');

const berryD = (r) => `M0 ${f(r * 1.15)}C${f(-r * 0.55)} ${f(r * 0.9)} ${f(-r * 1.12)} ${f(-r * 0.1)} ${f(-r * 0.86)} ${f(-r * 0.62)}Q${f(-r * 0.5)} ${f(-r)} 0 ${f(-r * 0.8)}Q${f(r * 0.5)} ${f(-r)} ${f(r * 0.86)} ${f(-r * 0.62)}C${f(r * 1.12)} ${f(-r * 0.1)} ${f(r * 0.55)} ${f(r * 0.9)} 0 ${f(r * 1.15)}Z`;
const BERRY_SEEDS = [[-0.5, -0.25], [0, -0.3], [0.5, -0.25], [-0.26, 0.1], [0.26, 0.1], [-0.44, 0.36], [0, 0.46], [0.42, 0.38], [0, 0.84]];
export const strawberry = (r) =>
  path(berryD(r), 'dauDam') + g('translate(-.8 -.8) scale(.92)', path(berryD(r), 'dau')) + each(BERRY_SEEDS, (x, y) => drop(x * r, y * r, r * 0.075, 0, 'trungSang')) + g(`translate(0 ${f(-r * 0.72)})`, petals(5, r * 0.62, r * 0.2, 'la', 108) + petals(3, r * 0.5, r * 0.16, 'laSang', 144));
export const strawberryHalf = (r) => path(berryD(r), 'dau') + g('scale(.8)', path(berryD(r), 'dauSang')) + g('scale(.58)', path(berryD(r), 'dauRuot')) + g(`translate(0 ${f(-r * 0.05)}) scale(.22 .4)`, path(berryD(r), 'trang'));

const coconutHalf = (r) => circle(0, 0, r, 'voDam') + circle(-r * 0.03, -r * 0.03, r * 0.95, 'vo') + circle(0, 0, r * 0.82, 'cuiDuaDam') + circle(-r * 0.02, -r * 0.02, r * 0.78, 'cuiDua') + circle(0, 0, r * 0.52, 'cuiDuaDam') + circle(r * 0.05, r * 0.05, r * 0.45, 'trang');
const flake = (x, y, q, L = 6) => put(x, y, 1, box(-L, -1.8, 2 * L, 3.6, 1.6, 'cuiDuaDam') + box(-L, -1.8, 2 * L - 0.8, 2.7, 1.3, 'cuiDua'), q);
const bean = (L) => oval(0, 0, L, L * 0.68, 'cfDam') + oval(-L * 0.06, -L * 0.07, L * 0.88, L * 0.56, 'cfSang') + line(`M${f(-L * 0.78)} ${f(L * 0.08)}Q${f(-L * 0.3)} ${f(-L * 0.3)} 0 0T${f(L * 0.74)} ${f(-L * 0.1)}`, 'cfDam', L * 0.17);

/** A ring of pineapple: scalloped rim, fibres, the hole showing what is behind (hole = a colour). */
export const pineapple = (r, hole) =>
  around(18, r * 0.9, (x, y) => circle(x + r * 0.02, y + r * 0.02, r * 0.115, 'duaDam')) + circle(0, 0, r * 0.95, 'duaDam') + around(18, r * 0.89, (x, y) => circle(x - r * 0.01, y - r * 0.01, r * 0.09, 'dua')) + circle(0, 0, r * 0.92, 'dua') +
  Array.from({ length: 12 }, (_, i) => g(`rotate(${i * 30 + 15})`, path(`M${f(-r * 0.05)} ${f(-r * 0.42)}L${f(-r * 0.085)} ${f(-r * 0.76)}Q0 ${f(-r * 0.84)} ${f(r * 0.085)} ${f(-r * 0.76)}L${f(r * 0.05)} ${f(-r * 0.42)}Q0 ${f(-r * 0.37)} ${f(-r * 0.05)} ${f(-r * 0.42)}Z`, i % 2 ? 'duaSang' : 'duaDam', i % 2 ? undefined : 0.55))).join('') +
  circle(0, 0, r * 0.32, 'duaDam') + circle(-r * 0.02, -r * 0.02, r * 0.27, hole);
/** A cut piece of pineapple. */
export const pineappleBit = (s) => put(0, 0, s, path(poly([[-10, -8, 3], [10, -8, 3], [5.4, 10, 3], [-5.4, 10, 3]]), 'duaDam') + path(poly([[-9.6, -8, 3], [8.6, -8, 3], [4.2, 8.6, 3], [-5, 8.6, 3]]), 'dua') + path(poly([[-6, -5.4, 1], [-2.6, -5.4, 1], [-1.8, 5.6, 1], [-3.6, 5.6, 1]]), 'duaSang') + path(poly([[1, -5.4, 1], [4, -5.4, 1], [2.2, 5.6, 1], [0.6, 5.6, 1]]), 'duaSang'));

const sunflowerSeed = (L) =>
  path(`M0 ${f(-L)}C${f(L * 0.3)} ${f(-L * 0.55)} ${f(L * 0.5)} ${f(-L * 0.05)} ${f(L * 0.44)} ${f(L * 0.4)}A${f(L * 0.44)} ${f(L * 0.44)} 0 0 1 ${f(-L * 0.44)} ${f(L * 0.4)}C${f(-L * 0.5)} ${f(-L * 0.05)} ${f(-L * 0.3)} ${f(-L * 0.55)} 0 ${f(-L)}Z`, 'hd') +
  [-1, 1].map((s) => path(`M${f(s * L * 0.06)} ${f(-L * 0.66)}Q${f(s * L * 0.36)} ${f(-L * 0.05)} ${f(s * L * 0.28)} ${f(L * 0.52)}Q${f(s * L * 0.2)} ${f(L * 0.64)} ${f(s * L * 0.12)} ${f(L * 0.54)}Q${f(s * L * 0.18)} 0 ${f(s * L * 0.06)} ${f(-L * 0.66)}Z`, 'hdSang')).join('');
const redDate = (L) => oval(0, 0, L, L * 0.7, 'taoDam') + oval(-L * 0.05, -L * 0.06, L * 0.92, L * 0.6, 'tao') + line(`M${f(-L * 0.6)} ${f(L * 0.18)}Q${f(-L * 0.2)} ${f(-L * 0.02)} ${f(L * 0.1)} ${f(L * 0.18)}M${f(L * 0.02)} ${f(-L * 0.24)}Q${f(L * 0.3)} ${f(-L * 0.08)} ${f(L * 0.62)} ${f(-L * 0.18)}`, 'taoDam', L * 0.09) + oval(-L * 0.36, -L * 0.3, L * 0.3, L * 0.1, 'taoSang');
const goji = () => oval(0, 0, 6.6, 3.8, 'daoDo') + oval(-1, -0.8, 4.6, 2.1, 'ky');
const chickenStrip = (L, w, k, light) =>
  path(`M${f(-L)} ${f(-w * 0.2)}Q${f(-L * 0.4)} ${f(-w * 1.1)} ${f(L * 0.2)} ${f(-w * 0.5)}T${f(L)} ${f(-w * 0.1)}Q${f(L * 0.5)} ${f(w * 0.7)} 0 ${f(w * 0.45)}T${f(-L)} ${f(-w * 0.2)}Z`, k) + path(`M${f(-L * 0.7)} ${f(-w * 0.3)}Q${f(-L * 0.2)} ${f(-w * 0.75)} ${f(L * 0.5)} ${f(-w * 0.2)}Q0 ${f(-w * 0.3)} ${f(-L * 0.7)} ${f(-w * 0.3)}Z`, light);
const porkSheet = (s, q, x, y) =>
  put(x, y, 1, path(poly([[-s, -s * 0.8, 4], [s * 0.9, -s, 4], [s, s * 0.85, 4], [-s * 0.85, s, 4]]), 'heoDam') + path(poly([[-s * 0.94, -s * 0.78, 4], [s * 0.8, -s * 0.92, 4], [s * 0.88, s * 0.72, 4], [-s * 0.82, s * 0.86, 4]]), 'heo') +
    line(`M${f(-s * 0.6)} ${f(-s * 0.4)}Q0 ${f(-s * 0.62)} ${f(s * 0.5)} ${f(-s * 0.42)}M${f(-s * 0.5)} ${f(s * 0.1)}Q${f(s * 0.1)} ${f(-s * 0.1)} ${f(s * 0.56)} ${f(s * 0.14)}M${f(-s * 0.4)} ${f(s * 0.54)}Q0 ${f(s * 0.4)} ${f(s * 0.3)} ${f(s * 0.52)}`, 'heoSang', 2.4), q);

/** Pearls on a grid of hexagons turned by 13 degrees, as in the brand book. */
const pearls = (tone, R = 11.8) => {
  const u = R * 2.07;
  const free = new Set(['-1,-1', '0,-2', '-1,0', '1,-2', '0,-1']);
  let o = '';
  for (let j = -3; j <= 3; j++) {
    for (let i = -3; i <= 3; i++) {
      if (free.has(`${i},${j}`)) continue;
      const X = (i + (j & 1 ? 0.5 : 0)) * u;
      const Y = j * u * 0.866;
      const x = X * Math.cos(13 * RAD) - Y * Math.sin(13 * RAD) + 3;
      const y = X * Math.sin(13 * RAD) + Y * Math.cos(13 * RAD) + 5;
      if (Math.hypot(x, y) < 58 && x + y >= -30) o += pearl(x, y, R, tone);
    }
  }
  return o + pearl(-21, -19, R, tone);
};
const milkBubbles = (k) =>
  dots([[-27, -25, 15], [-3, -37, 9.6], [-41, 1, 11], [17, -39, 11], [35, -25, 7], [44, -9, 9.6], [-32, 23, 9], [-17, 39, 10.4], [5, 42, 6.4], [21, 39, 10], [38, 26, 7.4], [44, 11, 5], [-9, -20, 4.2], [-20, 25, 3], [29, -13, 3]], `${k}Sang`) +
  dots([[-25.4, -23.4, 11], [18.4, -37.6, 7.4], [-39.4, 2.4, 7.4], [-15.6, 37.6, 6.8], [21.8, 37.4, 6.4]], k);
/** Foam beaten with a whisk: circles that each touch the next one at another point. */
const whisked = (k, light, foam) => circle(-3.5, 4.5, 37, light) + circle(3, 1, 30, k) + circle(3.8, -4.6, 22.4, foam) + circle(-1, -1.5, 16.2, k) + circle(-5.4, 2.9, 10.8, light) + dots([[31, 27, 3.6], [38, 17, 2.2], [24, 35, 2]], foam);
const crushed = (n, r0, step, tones) =>
  Array.from({ length: n }, (_, i) => {
    const [x, y] = polar(r0 + step * Math.sqrt(i + 0.4), i * 137.5);
    return put(x, y, 0.32 + (i % 3) * 0.08, box(-10, -10, 20, 20, 5, tones[i % tones.length]), i * 137.5);
  }).join('');
const teaGleam = path('M-34 -6A34.5 34.5 0 0 1 -6 -34A2.6 2.6 0 0 1 -5 -29A29.5 29.5 0 0 0 -29 -5A2.6 2.6 0 0 1 -34 -6Z', 'denSang');
const SALT = [[-14, -10, 20], [12, -16, 50], [18, 8, 10], [-4, 19, 35], [-22, 9, 60], [3, 2, 25]];

// ---------- the cores: [what it shows, drawing] ----------
export const CORES = {
  // milk tea
  'tran-chau': ['Trân châu trong trà sữa', () => ground('ts') + gleam('tsSang') + pearls(['tran', 'tranSang'])],
  sua: ['Trà sữa ô long có bọt', () => ground('ol') + milkBubbles('ol')],
  'gao-rang': ['Gạo rang trong trà sữa', () => ground('ol') + milkBubbles('ol') + each([[-15, -17, 24], [15, -19, -38], [-2, 4, 70], [-26, 13, -20], [24, 8, 16], [4, 28, -8], [-16, 34, 48], [31, 30, -52]], (x, y, q) => put(x, y, 1, riceGrain(13), q))],
  'gao-rang-dac': ['Gạo rang, hạt đác, đường đen', () => ground('hp') + path('M-50 4Q-26 -10 -6 8T50 0V50H-50Z', 'hpDam') + each([[-20, -27, 20], [8, -32, -34], [31, -19, 30], [-38, -9, -50], [2, -10, 8]], (x, y, q) => put(x, y, 1, riceGrain(12), q)) + each([[-23, 15, -16], [7, 13, 18], [33, 12, -28], [-7, 34, 6], [22, 34, -10]], (x, y, q) => put(x, y, 1.2, palmSeed(), q))],
  'lua-mach': ['Lúa mạch rang, hạt nổ kiều mạch', () => ground('ol') + each([[-22, -20, 28], [12, -27, -24], [-7, 1, 62], [25, 0, 12], [-31, 14, -30], [2, 26, -12], [29, 28, 44]], (x, y, q) => put(x, y, 1, barley(15), q)) + each([[-1, -13, 0], [-42, -4, 40], [12, 12, 10], [-16, 33, 70], [37, -20, 20], [15, 41, 0]], (x, y, q) => put(x, y, 1, puff(7), q))],
  'nhai-sua': ['Hoa nhài trong trà sữa', () => ground('ol') + dots([[33, 22, 7], [38, 6, 4], [24, 36, 5], [-34, 26, 5], [-22, 38, 4]], 'olSang') + put(-4, -4, 1, jasmine(37), 8)],
  'hong-tra-kem': ['Hồng trà, kem cheese', () => ground('den') + teaGleam + put(5, 5, 1, cream(34))],
  'trung-nuong': ['Kem trứng nướng', () => ground('ol') + cream(43, ['trung', 'trungSang', 'trungDam']) + dots([[-25, -17, 8], [-3, -31, 7], [22, -21, 8], [31, 5, 6.6], [17, 26, 8], [-9, 30, 6.6], [-29, 12, 6.4]], 'nuongSang') + dots([[-25.6, -17.6, 5], [-3, -31.6, 4], [22.4, -21.6, 5], [17, 26, 4.8], [-29.4, 12, 3.4]], 'nuong')],
  sen: ['Hoa sen trong trà sữa', () => ground('ol') + lotus(45, 'sen')],
  'de-cuoi': ['Dẻ cười, vụn dừa', () => ground('dcSang', 'dc') + each([[-26, -30, 30], [30, -4, 80], [-34, 16, -60], [15, 38, 15]], (x, y, q) => flake(x, y, q, 7)) + put(-11, -9, 1, pistachio(19), -28) + put(18, -26, 1, pistachio(15), 24) + put(13, 13, 1, pistachio(17), 40) + put(-17, 28, 1, pistachio(14), -8)],
  'ngoc-lan': ['Hoa ngọc lan trong trà sữa', () => ground('rn') + dots([[34, 24, 6], [26, 36, 4], [-36, 22, 5]], 'rnSang') + put(-2, -1, 1, magnolia(45))],
  'tran-chau-trang': ['Trân châu trắng trong hồng trà sữa', () => ground('ht') + gleam('htSang') + pearls(['ngoc', 'ngocSang'])],

  // fruit tea
  'chanh-vang': ['Lát chanh vàng', () => slice(9, LEMON)],
  'sen-vang': ['Sen vàng, kem cheese', () => ground('tra') + put(-12, -11, 1, lotus(41, 'sv')) + put(26, 26, 1, cream(20))],
  'mang-cau': ['Lát mãng cầu', () =>
    circle(0, 0, 50, 'mgVo') + around(20, 48, (x, y) => circle(x, y, 2.6, 'mgVoSang')) + circle(0, 0, 44.8, 'mgDam') + circle(-1.4, -1.4, 42.8, 'mg') +
    around(10, 40, (x, y, a) => put(x, y, 1, path(petalD(27, 6.6), 'mgDam'), a - 90), 8) + around(10, 25.5, (x, y, a) => drop(x, y, 4.4, a - 90, 'nau'), 8) + around(5, 11.5, (x, y, a) => drop(x, y, 3.6, a - 90, 'nau'), 26)],
  dau: ['Dâu Đà Lạt', () => ground('tra') + put(-14, -8, 1, strawberry(24), -18) + put(20, 14, 1, strawberryHalf(20), 24)],
  vai: ['Vải', () => ground('vai') + put(-15, -14, 1, lychee(21), 12) + put(21.5, -3, 1, lycheePeeled(16.5), 40) + put(-3, 23, 1, lycheePeeled(18), 100)],
  'dao-tuyet': ['Nửa trái đào tuyết', () =>
    circle(0, 0, 50, 'dtHong') + circle(-1, -1, 47.6, 'dtVo') + circle(0, 0, 43, 'dt') + circle(-3, -3, 37, 'dtSang') + around(12, 20, (x, y, a) => drop(x, y, 3.4, a + 90, 'dtHong')) + circle(0, 0, 18, 'dtHong') + circle(0, 0, 14.4, 'hatDam') + circle(-1.2, -1.2, 12.6, 'hat') +
    g('rotate(38)', straw(-6, 5, -6, -5, 2.6, 'hatDam') + straw(0, 8, 0, -8, 2.6, 'hatDam') + straw(6, 5, 6, -5, 2.6, 'hatDam'))],
  'mo-nhai': ['Mơ, hoa nhài', () => ground('nh') + cube(33, -25, 21, 24, 'trang', 'trang', 0.6) + cube(-35, 20, 19, -16, 'trang', 'trang', 0.6) + put(-10, -11, 1, circle(0, 0, 28, 'moDam') + circle(-1.4, -1.4, 26, 'mo') + circle(-3, -3, 20, 'moSang') + oval(0, 0, 11, 8.6, 'moDam') + oval(-0.8, -0.8, 9.4, 7, 'hat') + line('M-6 -.8Q0 -3 5 -.8', 'hatDam', 1.8), -30) + put(20, 22, 1, jasmine(23), 12)],
  'dua-dac': ['Dứa, hạt đác', () => ground('nh') + put(-9, -9, 1, pineapple(37, 'nh')) + each([[25, 22, -30], [3, 35, 10], [36, -4, 60]], (x, y, q) => put(x, y, 1.25, palmSeed(), q))],
  coc: ['Cóc, xí muội', () => ground('nhi') + put(-10, -9, 1, circle(0, 0, 35, 'cocVo') + circle(-0.8, -0.8, 32.6, 'coc') + circle(-2, -2, 27, 'cocSang') + petals(5, 24, 7.6, 'coc') + petals(5, 19, 4.2, 'cocHat') + circle(0, 0, 5.4, 'cocHat')) + put(25, 25, 1, circle(0, 0, 16, 'xmDam') + circle(-1, -1, 14.4, 'xm') + line('M-9 -3Q-5 -10 2 -10M-7 5Q-2 -3 7 -5M-1 9Q5 7 9 1', 'xmSang', 2.6))],
  'nhiet-doi': ['Trái cây, chanh, mật ong', () => ground('tra') + put(-19, -18, 0.52, slice(8, LIME), 12) + dice(17, -25, 21, 18, 'xoai') + put(28, 3, 1.05, pineappleBit(1), 16) + dice(-3, 14, 19, -20, 'vv') + dice(16, 31, 19, 34, 'xoai') + drop(-29, 25, 9.6, 0, 'nuongSang') + drop(-29.8, 25.4, 6.2, 0, 'trung')],
  xoai: ['Xoài tươi', () => ground('tra') + each([[-19, -19, 27, 12], [14, -22, 24, -20], [24, 9, 25, 24], [-9, 14, 28, -10], [13, 35, 20, 34], [-37, 10, 18, 40]], (x, y, s, q) => dice(x, y, s, q, 'xoai'))],
  'xoai-kem': ['Xoài tươi, kem cheese', () => ground('tra') + each([[-22, 18, 27, 12], [6, 30, 24, -20], [-37, -9, 20, 34], [31, 18, 21, 24]], (x, y, s, q) => dice(x, y, s, q, 'xoai')) + put(7, -14, 1, cream(29))],

  // matcha
  matcha: ['Bọt matcha', () => ground('mc') + whisked('mc', 'mcSang', 'mcBot')],
  'matcha-kem': ['Matcha, kem cheese', () => ground('mc') + circle(-3.5, 4.5, 39, 'mcSang') + circle(3, 1, 35, 'mc') + put(4, -1, 1, cream(31))],
  'matcha-dua': ['Matcha, dừa', () => ground('mc') + dots([[31, -27, 6], [38, -13, 3.4], [-34, 26, 5]], 'mcBot') + put(-6, -5, 1, coconutHalf(33)) + each([[28, 26, -30], [7, 39, 14], [38, 6, 70]], (x, y, q) => flake(x, y, q, 7))],
  'matcha-xoai': ['Matcha, xoài', () => ground('mc') + path('M-60 18C-40 -2 -26 26 -6 10S26 4 60 -14V60H-60Z', 'mcBot') + path('M-60 25C-40 6 -26 33 -6 17S26 11 60 -7V60H-60Z', 'tra') + dots([[-18, -24, 8], [2, -34, 5], [16, -20, 6.4], [-34, -10, 4]], 'mcSang') + each([[-23, 32, 21, 12], [2, 31, 23, -18], [27, 17, 21, 22]], (x, y, s, q) => dice(x, y, s, q, 'xoai'))],
  'la-nep': ['Lá nếp, kem matcha', () => ground('mcSang', 'mc') + each([[-27, 20, 24, 14], [2, 33, 21, -18], [30, 19, 22, 30]], (x, y, s, q) => dice(x, y, s, q, 'la')) + put(-33, 6, 1, path(petalD(48, 7), 'laDam') + path(petalD(45, 3.2), 'laSang'), 14) + put(9, -13, 1, cream(27, ['mcBot', 'kemSang', 'mc']))],

  // toppings
  'tran-chau-gao': ['Trân châu gạo rang', () => ground('ol') + gleam('olSang') + pearls(['gao', 'gaoSang'])],
  'nha-dam': ['Nha đam', () => ground('damDam', 'mc') + each([[-20, -18, 27, 12], [13, -22, 24, -20], [23, 11, 26, 26], [-9, 17, 28, -8], [12, 37, 17, 40], [-38, 9, 17, 34]], (x, y, s, q) => cube(x, y, s, q, 'dam', 'damSang', 1, 1))],
  'kem-trung': ['Kem trứng', () => ground('trung') + cream(41, ['trungSang', 'kem', 'trungDam'])],
  'kem-cheese': ['Kem cheese', () => ground('kemDam', 'olDam') + cream(41)],

  // coffee
  'ca-phe-den': ['Cà phê, đá', () => ground('cf') + gleam('cfSang') + each([[-17, -14, 31, -14], [21, -10, 27, 22], [4, 23, 30, 48]], (x, y, s, q) => cube(x, y, s, q, 'trang', 'trang', 0.36, 0.62))],
  'ca-phe-nau': ['Cà phê, sữa đặc, đá', () => ground('nd') + dots([[-12, 26, 16], [12, 30, 13], [29, 14, 9]], 'ndSang') + dots([[-11, 26, 8], [11, 29, 6]], 'bxSang') + each([[-17, -15, 30, -14], [18, -14, 26, 24]], (x, y, s, q) => cube(x, y, s, q, 'trang', 'trang', 0.5, 0.75))],
  'bac-xiu': ['Bạc xỉu', () => ground('bx') + circle(4, 3, 36, 'bxSang') + dots([[-6, -10, 16], [13, -12, 11], [16, 7, 13], [-3, 12, 12], [-20, 4, 9]], 'nd') + dots([[-5, -8, 9], [10, -8, 6], [13, 6, 7], [-1, 9, 6.6]], 'cfSang')],
  'ca-phe-kem': ['Cà phê, kem muối', () => ground('nd') + cream(38) + salt(SALT)],
  'cold-brew': ['Hạt cà phê', () => ground('cb') + gleam('cbSang') + put(-15, -13, 1, bean(20), -34) + put(19, -4, 1, bean(17), 48) + put(-5, 25, 1, bean(17), 10)],
  'buoi-hong': ['Lát bưởi hồng', () => slice(10, POMELO)],
  'dua-ca-phe': ['Dứa trong cà phê ủ lạnh', () => ground('cb') + gleam('cbSang') + pineapple(40, 'cb')],
  'cold-brew-kem': ['Cà phê ủ lạnh, kem muối', () => ground('cb') + gleam('cbSang') + put(4, 4, 1, cream(34) + salt(SALT.map(([x, y, q]) => [x * 0.9, y * 0.9, q])))],

  // ice blended, without tea, cocoa
  'matcha-da-xay': ['Matcha đá xay', () => ground('mc') + crushed(24, 0, 9.4, ['mcBot', 'mcSang', 'trang'])],
  'cot-dua': ['Dừa đá xay', () => ground('bx') + crushed(26, 20, 5.4, ['trang', 'cuiDuaDam', 'bxSang']) + coconutHalf(30)],
  'tao-do': ['Táo đỏ, kỉ tử, hoa cúc', () => ground('sm') + put(-16, -16, 1, redDate(22), -28) + put(22, -20, 1, mum(20)) + put(14, 17, 1, redDate(19), 30) + each([[-24, 14, -20], [-10, 32, 30], [-38, 2, 70], [36, 6, 60]], (x, y, q) => put(x, y, 1, goji(), q))],
  'latte-de-cuoi': ['Latte, kem dẻ cười', () => ground('nd') + circle(1, 1, 39, 'dcDam') + circle(0, 0, 37, 'dcSang') + circle(4, 3, 26, 'dc') + circle(2, 0, 21, 'dcSang') + put(-8, -9, 1, pistachio(17), -24) + put(12, 12, 1, pistachio(15), 34)],
  'sua-chua-dau': ['Sữa chua, dâu', () => ground('sm', 'dauRuot') + circle(2, 2, 38, 'dauRuot') + circle(-1, -1, 35, 'trang') + put(-12, -8, 1, strawberryHalf(21), -20) + put(18, 14, 1, strawberryHalf(18), 26) + dots([[24, -21, 4], [-27, 22, 4.6], [-4, 29, 3]], 'dauSang')],
  cacao: ['Cacao', () => ground('sc') + whisked('sc', 'scSang', 'ndSang')],
  'cacao-kem': ['Cacao, kem muối', () => ground('sc') + cream(38) + salt(SALT)],

  // snacks
  'kho-ga': ['Khô gà', () => ground('dia') + each([[-14, -29, 20, 24], [17, -23, -36, 22], [-24, -6, -58, 22], [8, -5, 14, 26], [31, 8, 68, 20], [-13, 14, -14, 26], [13, 25, 30, 24], [-28, 29, 40, 18], [4, 40, -10, 20]], (x, y, q, L, i) => put(x, y, 1, chickenStrip(L, 9, i % 2 ? 'ga' : 'gaDam', i % 2 ? 'gaSang' : 'ga'), q))],
  'kho-heo': ['Khô heo', () => ground('dia') + porkSheet(21, 14, -14, -14) + porkSheet(19, -20, 18, 15)],
  'huong-duong': ['Hạt hướng dương', () => ground('dia') + each([[-21, -22, 20], [7, -27, -30], [31, -10, 60], [-33, 8, -60], [-3, 1, 8], [24, 17, -14], [-18, 30, 44], [8, 34, -40]], (x, y, q) => put(x, y, 1, sunflowerSeed(16), q))],
  'huong-duong-dua': ['Hạt hướng dương, dừa', () => ground('ol') + each([[-18, -20, 20], [15, -22, -34], [-2, 4, 10], [27, 10, 62], [-26, 15, -50], [8, 34, -20]], (x, y, q) => put(x, y, 1, sunflowerSeed(16), q)) + each([[-2, -32, 20], [-38, -4, 70], [13, -4, -20], [-12, 28, 30], [34, -11, 80], [29, 30, -36]], (x, y, q) => flake(x, y, q, 7))],
};

const EDGE = 50;
const drawn = (k, underRing) => {
  ringed = underRing;
  try {
    return clip(`<circle cx="0" cy="0" r="${EDGE}"/>`, CORES[k][1]());
  } finally {
    ringed = false;
  }
};

export const core = (k, { ink = 0 } = {}) => {
  if (!ink) return drawn(k, false);
  const inkTenths = Math.round(ink * 10);
  const rim = Math.floor(EDGE * 10 - inkTenths / 2) / 10;
  return g(`scale(${+(rim / EDGE).toFixed(3)})`, drawn(k, true)) + inkRing(rim, inkTenths / 10);
};
