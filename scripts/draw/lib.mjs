// The pen of the Oola drawings (from the brand book): exact circles, a straw cut at a slant, a drop. Every thing has
// three shades (plain, light, dark), no face. An ink outline is an option of the cores and the cups (inkBehind, inkRing), on
// for the files ruot-*.svg and ly-*.svg; the big name and the logo have none. Used by cores.mjs, cups.mjs and draw.mjs.
export const P = {
  // the brand
  dong: '#9A4E1E', dongDam: '#75380F', dongSang: '#C27A45', sua: '#F7ECDD', trang: '#FFFFFF', nau: '#2B2724',
  ly: '#FBF5EC', lyDam: '#E4D3BD', giay: '#EDB26B', giaySang: '#F8D79A', giayDam: '#D8913F',
  // pearls
  tran: '#34161F', tranSang: '#5C2F3A', gao: '#C98B45', gaoSang: '#E3B06B', ngoc: '#E3CFCB', ngocSang: '#FFFFFF',
  // milk teas: brown (ts), oolong (ol), black (ht), roasted (rn), amber (hp)
  ts: '#D6A47D', tsSang: '#EBC7A6', tsDam: '#BC8660', ol: '#E6C39B', olSang: '#F5DFC2', olDam: '#CDA277',
  ht: '#C27C5C', htSang: '#E7AF90', htDam: '#A25F43', rn: '#CB9A6A', rnSang: '#E2BC91', rnDam: '#AE7C4E',
  hp: '#D8913F', hpSang: '#EDB56C', hpDam: '#A9601D',
  // clear teas
  tra: '#F2B45F', traSang: '#FAD08F', traDam: '#DC9440', den: '#C4552B', denSang: '#E07A44', denDam: '#9C3D1B',
  nh: '#EFE3A0', nhSang: '#F9F2C9', nhDam: '#D9C76E', nhi: '#F2B632', nhiDam: '#D99A1C',
  // creams
  kem: '#FFF3E4', kemDam: '#EDD6BC', kemSang: '#FFFBF4', trung: '#FBD779', trungSang: '#FEE9A9', trungDam: '#EDB84A', nuong: '#A85A22', nuongSang: '#D08A3C',
  // fruit and flowers
  dao: '#FFB35C', daoSang: '#FFD08C', daoDo: '#E4573D', daoVo: '#F27F62', hat: '#7B3A26', hatDam: '#5A2618',
  dt: '#FDEDE4', dtSang: '#FFF8F2', dtVo: '#F7C3B6', dtHong: '#F2A08F',
  vai: '#F6C2B8', vaiSang: '#FBDAD3', vaiDam: '#E79F93', thit: '#FFF8F4', thitDam: '#F0D6CE', vv: '#D6455C', vvSang: '#EE7C88', vvDam: '#B02E48',
  cam: '#F6962B', camSang: '#FFB454', camDam: '#DE7612', cui: '#FFEBCB',
  chanh: '#FBD43A', chanhSang: '#FEE67C', chanhDam: '#EBB413', cuiChanh: '#FFF9DC', xanh: '#9CC44A', xanhSang: '#C5DE86', xanhDam: '#6C9A2C',
  buoi: '#F0657A', buoiSang: '#F88F9B', buoiVo: '#F7B75A', buoiVoDam: '#E99A33', cuiBuoi: '#FFEDE6',
  mc: '#86A744', mcSang: '#B9CF7F', mcDam: '#66862E', mcBot: '#DCE8B4', sm: '#FFF7EE', smSang: '#FFFFFF', smDam: '#F0DFCC',
  mg: '#FBF8EE', mgDam: '#E3E0C4', mgVo: '#5D8A38', mgVoSang: '#8DB45C',
  dau: '#DC2F45', dauSang: '#F0606B', dauDam: '#B51C37', dauRuot: '#FBC4C4', la: '#5F8A35', laSang: '#86B04E', laDam: '#466B22',
  mo: '#F7A23C', moSang: '#FFC471', moDam: '#DF7F1E',
  dua: '#FBC72E', duaSang: '#FFE07C', duaDam: '#E3A012', dac: '#FBF3E3', dacDam: '#DDC39A',
  coc: '#DCE58F', cocSang: '#EFF3BD', cocVo: '#7FA33A', cocHat: '#B9A14E', xm: '#8C3A34', xmSang: '#B4584C', xmDam: '#64231F',
  xoai: '#FDB52A', xoaiSang: '#FFD062', xoaiDam: '#EC9212',
  sen: '#F58CAE', senSang: '#FBBACD', senDam: '#E05E8B', sv: '#F9CB4A', svSang: '#FDE389', svDam: '#E3A722', guong: '#9DB84C',
  dc: '#A9C15A', dcSang: '#C9DA86', dcDam: '#7E9A36', dcVo: '#EAD2A6', dcVoDam: '#CFAE78', dcLua: '#9A5B62',
  vo: '#7A4A2C', voDam: '#5C341D', cuiDua: '#FFFDF7', cuiDuaDam: '#E8DECB',
  tao: '#A9262B', taoSang: '#CC4B45', taoDam: '#7E161D', ky: '#EF5A2E', cuc: '#FFFDF2', cucDam: '#EFE0A8',
  dam: '#DCEBC6', damSang: '#F4FAE8', damDam: '#B4D08E',
  // coffee, cocoa
  cf: '#4A2A1B', cfSang: '#6E4430', cfDam: '#301810', nd: '#A9724A', ndSang: '#CFA078', ndDam: '#84532F',
  bx: '#E9CFAE', bxSang: '#F6E6CF', bxDam: '#D2B089', cb: '#6B2F16', cbSang: '#94492A', cbDam: '#451A0A',
  sc: '#6A3C2A', scSang: '#925F45', scDam: '#4A271A',
  // grains, snacks
  lua: '#D99A48', luaSang: '#F0C27C', luaDam: '#A86A24', gr: '#F6E2B8', grSang: '#FFF4DA', grDam: '#B87D33', no: '#FBF0D8', noDam: '#D6B27C',
  ga: '#E0913C', gaSang: '#F2B468', gaDam: '#B4621F', heo: '#9E3526', heoSang: '#C65640', heoDam: '#6F1F18', dia: '#FBE9D2', diaDam: '#EBCFAC',
  hd: '#33292B', hdSang: '#F5EDE4', muoi: '#FFFFFF', muoiDam: '#D9C2AC',
};
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [dark, light] = [luminance(P[a]), luminance(P[b])].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
};
export const f = (n) => +n.toFixed(1);
const fine = (n) => +n.toFixed(2);
export const RAD = Math.PI / 180;

export const c = (k, op) => {
  if (!P[k]) throw new Error(`no colour "${k}"`);
  return `fill="${P[k]}"${op ? ` fill-opacity="${op}"` : ''}`;
};
let n = 0;
let name = 'x';
/** Starts a new drawing: the ids inside it carry its name. */
export const begin = (t) => {
  name = t;
  n = 0;
};

export const circle = (x, y, r, k, op) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" ${c(k, op)}/>`;
export const oval = (x, y, a, b, k, op) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(a)}" ry="${f(b)}" ${c(k, op)}/>`;
export const path = (p, k, op) => `<path ${c(k, op)} d="${p}"/>`;
export const line = (p, k, w) => `<path fill="none" stroke="${P[k]}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round" d="${p}"/>`;
export const inkBehind = (d, shown) => `<path fill="none" stroke="${P.nau}" stroke-width="${f(shown * 2)}" stroke-linejoin="round" d="${d}"/>`;
export const inkRing = (r, w) => `<circle cx="0" cy="0" r="${f(r)}" fill="none" stroke="${P.nau}" stroke-width="${f(w)}"/>`;
export const box = (x, y, w, h, r, k, op) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${r ? ` rx="${f(r)}"` : ''} ${c(k, op)}/>`;
export const clip = (shape, body) => {
  const id = `${name}-${++n}`;
  return `<clipPath id="${id}">${shape.startsWith('<') ? shape : `<path d="${shape}"/>`}</clipPath><g clip-path="url(#${id})">${body}</g>`;
};
export const g = (t, body) => `<g transform="${t}">${body}</g>`;
/** Puts a part at (x, y), at a scale and an angle. */
export const put = (x, y, s, body, q = 0) => g(`translate(${f(x)} ${f(y)})${q ? ` rotate(${f(q)})` : ''}${s === 1 ? '' : ` scale(${+s.toFixed(3)})`}`, body);
export const polar = (r, a, x = 0, y = 0) => [x + r * Math.cos(a * RAD), y + r * Math.sin(a * RAD)];

/** A polygon with round corners: [[x, y, r], ...] */
export const poly = (pts, end = 'Z') => {
  let o = '';
  pts.forEach((p, i) => {
    const a = pts[(i + pts.length - 1) % pts.length];
    const b = pts[(i + 1) % pts.length];
    const r = p[2] ?? 0;
    const go = (q) => {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const t = Math.min(r, L / 2) / L;
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    };
    const [s, e] = [go(a), go(b)];
    o += `${i ? 'L' : 'M'}${fine(s[0])} ${fine(s[1])}${r ? `Q${fine(p[0])} ${fine(p[1])} ${fine(e[0])} ${fine(e[1])}` : ''}`;
  });
  return `${o}${end}`;
};

const strawCorners = (x1, y1, x2, y2, w, r, cut, dipped) => {
  const L = Math.hypot(x2 - x1, y2 - y1);
  const u = [(x2 - x1) / L, (y2 - y1) / L];
  const v = [-u[1], u[0]];
  const h = w / 2;
  const q = (s, t, rr) => [x1 + u[0] * s + v[0] * t, y1 + u[1] * s + v[1] * t, rr];
  const foot = (t) => (dipped ? q((-t * v[1]) / u[1], t, 0) : q(0, t, r));
  return [foot(-h), q(L - w * cut, -h, r), q(L, h, r * 0.8), foot(h)];
};
/** A straw from (x1,y1) up to (x2,y2), w wide, its top cut at a slant like the l of the logo. */
export const strawD = (x1, y1, x2, y2, w, r = w * 0.17, cut = 0.55) => poly(strawCorners(x1, y1, x2, y2, w, r, cut, false));
export const dippedStrawD = (x1, y1, x2, y2, w, end = 'Z', r = w * 0.17, cut = 0.55) => poly(strawCorners(x1, y1, x2, y2, w, r, cut, true), end);
export const straw = (x1, y1, x2, y2, w, k = 'dong', op) => path(strawD(x1, y1, x2, y2, w), k, op);
/** The copper straw with its streak of light. */
export const copperStraw = (x1, y1, x2, y2, w, shape = strawD(x1, y1, x2, y2, w)) => {
  const L = Math.hypot(x2 - x1, y2 - y1);
  const u = [(x2 - x1) / L, (y2 - y1) / L];
  const v = [-u[1], u[0]];
  const p = (s, t) => [x1 + u[0] * s + v[0] * t, y1 + u[1] * s + v[1] * t];
  const a = p(w * 0.3, -w * 0.2);
  const b = p(L - w * 0.75, -w * 0.2);
  return path(shape, 'dong') + straw(a[0], a[1], b[0], b[1], w * 0.2, 'dongSang');
};

/** A pearl: dark (oolong), golden (roasted rice) or white. */
export const pearl = (x, y, r, [k, light] = ['tran', 'tranSang']) =>
  circle(x, y, r, k) + circle(x - r * 0.13, y - r * 0.13, r * 0.74, light) + g(`translate(${f(x - r * 0.3)} ${f(y - r * 0.36)}) rotate(-38)`, box(-r * 0.27, -r * 0.1, r * 0.54, r * 0.2, r * 0.1, 'trang', 0.75));

/** A round-cornered cube with one light side: ice, jelly, fruit. */
export const cube = (x, y, s, q, k = 'trang', light = k, op = 0.55, opLight = 0.8) =>
  put(x, y, s / 20, box(-10, -10, 20, 20, 3.6, k, op) + path(poly([[-7.4, -7.4, 1.6], [4.2, -7.4, 0.8], [-1, -2.4, 0.8], [-2.4, 4.2, 0.8], [-7.4, 7.4, 0.8]]), light, opLight), q);
/** A cube of fruit: three shades, no transparency. */
export const dice = (x, y, s, q, k) => put(x, y, s / 20, box(-10, -10, 20, 20, 3.6, `${k}Dam`) + box(-10, -10, 17.6, 17.6, 3.4, k) + path(poly([[-7.4, -7.4, 1.6], [3.4, -7.4, 0.8], [-1.4, -2.8, 0.8], [-2.8, 3.4, 0.8], [-7.4, 6.6, 0.8]]), `${k}Sang`), q);

/** A pointed drop (a seed, honey), the tip up. */
export const dropD = (r) => `M0 ${f(-r * 1.9)}C${f(r * 0.55)} ${f(-r * 0.95)} ${f(r)} ${f(-r * 0.5)} ${f(r)} 0A${f(r)} ${f(r)} 0 1 1 ${f(-r)} 0C${f(-r)} ${f(-r * 0.5)} ${f(-r * 0.55)} ${f(-r * 0.95)} 0 ${f(-r * 1.9)}Z`;
export const drop = (x, y, r, q, k) => g(`translate(${f(x)} ${f(y)}) rotate(${f(q)})`, path(dropD(r), k));

export const svg = (view, body) => {
  const [, , w, h] = view.split(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${view}">${body}</svg>\n`;
};
