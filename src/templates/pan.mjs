// The part "Pan shows the map" of the home page: Pan, who owns the shop, points at a card with two sides, Việt Nam and
// Ecopark. src/js/pan.js turns the card over, src/css/pan.css sets it, src/pan/ holds the pictures. No inline style (the
// CSP refuses it): what depends on a place on the map is worked out here once and stands in the same units in pan.css.
import { esc, asset } from './lib.mjs';
import { ext } from './layout.mjs';
import { S } from './strings.mjs';

const SHOPS = { xoday: 'Xô Đây', oola: 'Oola Ecopark', banhmi: 'Bánh Mì Hội An' };
const THIS_SHOP = 'oola';
const OSM_LICENCE = 'https://www.openstreetmap.org/copyright';
const PAN_WIDTHS = [380, 570, 760];

const picture = (lang, file) => asset(lang, `pan/${file}`);
const logoOf = (lang, shop) => `<img class="l-${shop}" src="${picture(lang, `logo-${shop}.webp`)}" alt="" width="132" height="132" loading="lazy" decoding="async">`;

// A drop-shaped pin. Its tip is the 0,0 of its drawing, its round head stands at [x, y] from there. One unit is a thousandth
// of the side of a map.
const PIN_HEADS = { vn: [0, -104], xoday: [34, -112], oola: [-104, 22], banhmi: [-78, -92] };
const HEAD_RADIUS = { vn: 60, own: 56, other: 46 };
function pin(lang, place, shop) {
  const own = shop === THIS_SHOP;
  const [x, y] = PIN_HEADS[place];
  const r = place === 'vn' ? HEAD_RADIUS.vn : own ? HEAD_RADIUS.own : HEAD_RADIUS.other;
  const halfAngle = Math.acos(r / Math.hypot(x, y));
  const towardsTip = Math.atan2(-y, -x);
  const touches = (side) => [x + r * Math.cos(towardsTip + side * halfAngle), y + r * Math.sin(towardsTip + side * halfAngle)].map(Math.round).join(' ');
  return `<span class="pan-ghim g-${place}${own ? ' minh' : ''}"><svg viewBox="-180 -180 360 360" aria-hidden="true" focusable="false"><ellipse rx="${Math.round(r * 0.36)}" ry="${Math.round(r * 0.15)}"/><path d="M0 0L${touches(1)}A${r} ${r} 0 1 1 ${touches(-1)}Z"/></svg>${logoOf(lang, shop)}</span>`;
}

// The dotted line from Pan's finger to the place, in the units of the card (a tenth of its em). `map` is the 0,0 of the map
// on the card and its scale: the --x, --y and --k of pan.css. `bend` pulls the middle of the line sideways.
const CARDS = {
  wide: {
    size: [700, 500],
    vn: { finger: [155.2, 233.3], map: [56, 0, 0.5], to: [444, 192], bend: ([fx], [tx], middle) => [Math.min(fx, tx) + 6, middle - 20] },
    ep: { finger: [211, 310.2], map: [44, 12, 0.47], to: [428, 842], bend: ([fx], [, ty]) => [fx + 34, ty - 22] },
  },
  narrow: {
    size: [350, 498],
    vn: { finger: [134.9, 366.6], map: [-5, 4, 0.35], to: [444, 192], bend: ([fx], [tx], middle) => [Math.min(fx, tx) - 118, middle - 20] },
    ep: { finger: [134.9, 366.6], map: [-5, 4, 0.35], to: [470, 968], bend: ([fx], [tx], middle) => [Math.min(fx, tx) - 4, middle] },
  },
};
const LEFT_FREE = { atTheFinger: 12, atThePlace: 9 };
function dottedLine({ finger, map: [x, y, unit], to, bend }) {
  const place = [x + to[0] * unit, y + to[1] * unit];
  const control = bend(finger, place, (finger[1] + place[1]) / 2);
  const length = Math.hypot(place[0] - finger[0], place[1] - finger[1]);
  const a = Math.min(0.3, LEFT_FREE.atTheFinger / length);
  const b = 1 - Math.min(0.3, LEFT_FREE.atThePlace / length);
  // the piece of the curve between a and b is a curve of the same kind
  const blossom = (s, t) => [0, 1].map((i) => ((1 - s) * (1 - t) * finger[i] + (s * (1 - t) + t * (1 - s)) * control[i] + s * t * place[i]).toFixed(1)).join(' ');
  return `M${blossom(a, a)}Q${blossom(a, b)} ${blossom(b, b)}`;
}
const lines = (name) => {
  const [w, h] = CARDS[name].size;
  const line = (side) => {
    const d = dottedLine(CARDS[name][side]);
    const id = `pan-${name}-${side}`;
    return `<mask id="${id}" maskUnits="userSpaceOnUse" x="-50" y="0" width="${w}" height="${h}"><path d="${d}" pathLength="1"/></mask><g class="n-${side}" mask="url(#${id})"><path d="${d}"/></g>`;
  };
  return `<svg class="pan-net ${name}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">${line('vn')}${line('ep')}</svg>`;
};

const DRAWN_LAST_ON_TOP = ['xoday', 'banhmi', THIS_SHOP];
const ZONES = ['k5', 'k4', 'k2', 'k3', 'k1'];
const VIETNAMESE_ZONE = 'k1';

/** `heading` is the call and the answer of the part, `headingId` the id of its answer. */
export function panAndTheMap(lang, { heading, headingId }) {
  const t = S[lang];
  const vietnamese = lang === 'en' ? ' lang="vi"' : '';
  const key = (mark, label, inLang = '') => `<li><i class="m-${mark}"></i><span${inLang}>${esc(label)}</span></li>`;
  const side = (name, { map, alt, marks, title, keys, source = '' }) => `<div class="pan-mat ${name}"><div class="pan-o"><img class="pan-bd" src="${picture(lang, `ban-do-${map}.svg`)}" alt="${esc(alt)}" width="1660" height="1480" loading="lazy" decoding="async">${marks}</div><div class="pan-cg"><b>${esc(title)}</b><ul>${keys}</ul></div>${source}</div>`;
  const island = (cls, name) => `<span class="pan-dao ${cls}"${vietnamese}><b>${name}</b></span>`;
  const pose = (name, alt) => `<img class="p-${name}" src="${picture(lang, `pan-${name}-${PAN_WIDTHS[0]}.webp`)}" srcset="${PAN_WIDTHS.map((w) => `${picture(lang, `pan-${name}-${w}.webp`)} ${w}w`).join(', ')}" sizes="(min-width: 1441px) calc(12.92vw + 186px), (min-width: 1280px) 372px, (min-width: 768px) 31vw, 190px" alt="${esc(alt)}" width="940" height="960" loading="lazy" decoding="async">`;
  return `<section class="pan nen-sua" id="chu-quan" aria-labelledby="${headingId}" data-pan>
  <div class="pan-hop">
    <div class="pan-chu">${heading}<p class="than">${esc(t.panText)}</p>
      <ul class="pan-quan">${Object.entries(SHOPS).map(([shop, name]) => `<li>${logoOf(lang, shop)}<span class="pan-ten"><span${vietnamese}>${name}</span>${shop === THIS_SHOP ? ` <em>${esc(t.panThisShop)}</em>` : ''}</span></li>`).join('')}</ul></div>
    <div class="pan-san">
      <div class="pan-the"><div class="pan-lat">
        ${side('vn', { map: 'viet-nam', alt: t.panVietnamAlt, marks: island('hoang-sa', 'Hoàng Sa') + island('truong-sa', 'Trường Sa') + pin(lang, 'vn', THIS_SHOP), title: t.panVietnam, keys: key('v1', t.panNorth) + key('v2', t.panCentral) + key('v3', t.panSouth) + key('ghim', t.panWeAreHere) })}
        ${side('ep', { map: 'ecopark', alt: t.panEcoparkAlt, marks: DRAWN_LAST_ON_TOP.map((shop) => pin(lang, shop, shop)).join(''), title: 'Ecopark', keys: ZONES.map((zone, i) => key(zone, t.panZones[i], zone === VIETNAMESE_ZONE ? vietnamese : '')).join(''), source: ext(OSM_LICENCE, '© OpenStreetMap', 'pan-nguon', lang) })}
      </div></div>
      ${lines('wide')}${lines('narrow')}
      <div class="pan-nguoi">${pose('len', t.panAlt)}${pose('phai', '')}</div>
      <div class="pan-loi">${esc(t.panSays)}</div>
    </div>
    <div class="pan-nut" role="group" aria-label="${esc(t.panChoose)}" hidden><button type="button" data-mat="vn" aria-pressed="true">${esc(t.panVietnam)}<i></i></button><button type="button" data-mat="ep" aria-pressed="false">Ecopark<i></i></button><button type="button" class="pan-dung" aria-label="${esc(t.panStop)}" data-dung="${esc(t.panStop)}" data-chay="${esc(t.panGo)}"><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path class="dung" d="M3 2h3.6v12H3zM9.4 2H13v12H9.4z"/><path class="chay" d="M4 1.6v12.8L14 8z"/></svg></button></div>
  </div>
</section>`;
}
