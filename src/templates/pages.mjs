// The home page, the menu and the 404 (each page in Vietnamese and English), laid out as in the brand book's mock-ups
// (S1-trang-chu, S1-thuc-don). A block whose facts are not in data/*.json is left out completely, so nothing looks
// missing. No order button, no cart, no payment code: the shop takes no orders on the web.
import { esc, href, filled, text, tx, formatPrice, phoneDigits, nbsp, addressText, allItems, onShelf, newDishes, addOns, samePrice, columns, dishId, safeJson, asset, PAGES } from './lib.mjs';
import { art, ring, directions, ext, lineOf } from './layout.mjs';
import { icon } from './icons.mjs';
import { S, TAGLINE } from './strings.mjs';

/** The name in the page's language, the other name under it. */
function names(it, lang, { tag = 'b', other = true } = {}) {
  const main = filled(it[lang]) ? it[lang] : it.vi;
  const mainLang = filled(it[lang]) ? lang : 'vi';
  const o = lang === 'vi' ? 'en' : 'vi';
  const second = other && filled(it[o]) && it[o] !== main ? `<small class="en" lang="${o}">${esc(it[o])}</small>` : '';
  return { main: `<${tag} class="ten"${mainLang !== lang ? ` lang="${mainLang}"` : ''}>${esc(main)}</${tag}>`, second, text: main };
}
/** "Mới": a label in the shape of the tag. "Nên thử": the shop's own star. */
const newMark = (lang) => `<span class="nhan-giot">${S[lang].isNew}</span>`;
const starMark = (lang) => `<span class="sao">${icon('star', 'bt-sao')}<span class="sr-only">${S[lang].star}</span></span>`;
/** U+202F, a narrow space that never breaks, keeps the star on the line of the last word. */
const marks = (it, lang) => `${it.star ? `\u202f${starMark(lang)}` : ''}${it.new ? ` ${newMark(lang)}` : ''}`;

// ---------- home ----------
/** The two rings of the big name show pearls and soursop at first when the menu has them, else its first two cores. */
function ringCores(d) {
  const seen = new Set();
  const all = allItems(d.menu).filter((i) => i.core && !seen.has(i.core) && seen.add(i.core));
  const first = ['tran-chau', 'mang-cau'].map((c) => all.find((i) => i.core === c)).filter(Boolean);
  const start = [...first, ...all.filter((i) => !first.includes(i))].slice(0, 2);
  // what a tap on a ring shows next: the new and the starred dishes, then the start again
  const more = all.filter((i) => (i.star || i.new) && !start.includes(i));
  return { start, list: [...start, ...more] };
}

function hero(d, lang) {
  const t = S[lang];
  const k = d.known;
  const groups = d.menu.categories.filter((c) => c.items.length && !c.addOn).slice(0, 3).map((c) => text(c, lang).toLowerCase());
  const kinds = groups.length ? `${groups.join(', ').replace(/^./, (c) => c.toUpperCase())}.` : '';
  const lines = [esc(lineOf(d, lang)), esc(kinds)].filter(Boolean);
  const buttons = [
    k.menu ? `<a class="nut" href="${href('menu', lang)}">${t.seeMenu}</a>` : '',
    k.maps ? directions(d, lang, 'nut phu') : k.fresh ? `<a class="nut phu" href="#mon-moi">${t.fresh}</a>` : '',
  ].filter(Boolean);
  const { start, list } = ringCores(d);
  const label = (it) => { const p = formatPrice(it.price); return `${names(it, lang).text}${p ? `, ${p}` : ''}`; };
  const data = list.length > 2 ? `<script type="application/json" id="ring-data">${safeJson(list.map((it) => ({ src: asset(lang, `art/ruot-${it.core}.svg`), text: label(it) })))}</script>` : '';
  return `<section class="dautien nen-sua" aria-labelledby="reo"><div class="hop">
  <div class="loi"><h1 class="reo" id="reo">${TAGLINE[lang].join('<br>')}</h1></div>
  ${lines.length || buttons.length ? `<div class="moi">${lines.length ? `<p class="than">${lines.join('<br>')}</p>` : ''}${buttons.length ? `<p class="nuts">${buttons.join('')}</p>` : ''}</div>` : ''}
  <div class="oola"${data ? ` data-rings data-labels="${esc(t.ringButton.join('|'))}"` : ''}>${start.map((it, i) => art(lang, `ruot-${it.core}`, 100, 100, { cls: `ruot r${i + 1}`, lazy: false })).join('')}${art(lang, 'vong-oola', 718, 320, { cls: 'net', alt: t.ringsAlt, lazy: false })}</div>
  ${data ? `<p class="nho homnay" data-ring-text aria-live="polite">${t.ringHint}</p>${data}` : ''}
</div></section>`;
}

/** "Trà gì nào?": five drawn cups on a shelf, each leading to its place on the menu. */
function shelf(d, lang) {
  const t = S[lang];
  return `<section class="ke nen-trang" aria-labelledby="ke-t"><div class="hop"><h2 class="nhom" id="ke-t">${t.shelfTitle}</h2>
  <ul class="hang">${onShelf(d.menu).map((it) => {
    const n = names(it, lang, { tag: 'span' });
    return `<li><a href="${href('menu', lang)}#${dishId(it)}"><span class="ly">${art(lang, `ly-${it.cup}`, 300, 520)}</span>${n.main}${formatPrice(it.price) ? `<b class="gia">${formatPrice(it.price)}</b>` : ''}</a></li>`;
  }).join('')}</ul>
</div></section>`;
}

/** The new dishes: big white rings on the raspberry ground. */
function fresh(d, lang) {
  const t = S[lang];
  return `<section class="moira nen-hong" id="mon-moi" aria-labelledby="moi-t"><div class="hop"><h2 class="nhom" id="moi-t">${t.freshTitle}</h2>
  <ul class="ba">${newDishes(d.menu).map((it) => {
    const n = names(it, lang, { tag: 'h3' });
    return `<li>${ring(lang, it.core)}<div>${newMark(lang)}${n.main}${n.second}${tx(it.desc, lang, 'p', 'nho')}${formatPrice(it.price) ? `<b class="gia">${formatPrice(it.price)}</b>` : ''}</div></li>`;
  }).join('')}</ul>
</div></section>`;
}

/** "Ngọt bao nhiêu là vừa?": only once the shop has given its sugar levels. A pearl core marks the middle one. */
function sweet(d, lang) {
  const t = S[lang];
  const levels = d.menu.options.sugar;
  const mid = levels[Math.floor(levels.length / 2)];
  return `<section class="ngot nen-hong" aria-labelledby="ngot-t"><div class="hop"><h2 class="nhom" id="ngot-t">${t.sweetTitle}</h2>
  <ul class="nam">${levels.map((x) => `<li><span class="tron">${x === mid && levels.length > 2 ? art(lang, 'ruot-tran-chau', 100, 100, { alt: String(x) }) : x}</span>${t.sweetWords[x] ? `<p>${t.sweetWords[x]}</p>` : ''}</li>`).join('')}</ul>
</div></section>`;
}

function toppings(d, lang) {
  const t = S[lang];
  const { items } = addOns(d.menu);
  const same = samePrice(items);
  return `<section class="khay them nen-sua" id="topping" aria-labelledby="them-t"><div class="hop">
  <div class="tranh">${art(lang, 'ly-o-long-sen-vang', 300, 520, { cls: 'sau' })}${art(lang, 'ly-tran-chau', 300, 520, { cls: 'truoc' })}</div>
  <div><h2 class="nhom" id="them-t">${t.toppingTitle}</h2>${same ? `<p class="than">${t.toppingSame(formatPrice(same))}</p>` : ''}
  <ul class="sau-vong">${items.map((it) => { const n = names(it, lang, { tag: 'span' }); return `<li>${ring(lang, it.core)}<span>${n.main}${n.second}${!same && it.price ? `<b class="gia">+${formatPrice(it.price)}</b>` : ''}</span></li>`; }).join('')}</ul></div>
</div></section>`;
}

function tray(lang) {
  const t = S[lang];
  return `<section class="khay nen-trang" id="hai-ly" aria-labelledby="khay-t"><div class="hop"><div class="tranh">${art(lang, 'khay-quai', 464, 508, { alt: t.trayAlt })}</div><div><h2 class="nhom" id="khay-t">${t.trayTitle}</h2><p class="than">${t.trayText}</p></div></div></section>`;
}

/** Where the shop is. While only the area is known it says just that; each further fact brings its own line. */
function place(d, lang) {
  const t = S[lang];
  const { shop, known: k } = d;
  const phone = phoneDigits(shop.phone);
  const row = (name, body) => `<li>${icon(name)}<span>${body}</span></li>`;
  const rows = [
    k.address ? row('place', esc(addressText(shop, lang))) : '',
    ...shop.hours.map((r) => row('clock', `${t.open} ${esc(r.open)} – ${esc(r.close)}${shop.hours.length > 1 || r.days.length < 7 ? ` <small>${esc(r[lang])}</small>` : ''}`)),
    k.hours && k.holidays ? row('clock', `${t.holidays}: ${tx(shop.holidays, lang)}`) : '',
    phone ? row('phone', `<a href="tel:${phone}">${nbsp(shop.phone)}</a>`) : '',
    k.zalo ? row('chat', ext(shop.zalo, t.zalo, '', lang)) : '',
    k.parking ? row('ride', tx(shop.parking, lang)) : '',
    k.seating ? row('seat', tx(shop.seating, lang)) : '',
  ].filter(Boolean);
  const title = k.place || !k.area ? t.placeTitle : t.areaTitle(text(shop.area, lang));
  const status = k.hours ? `<p class="status" data-hours-status data-open-until="${t.openUntil}" data-closed-opens="${t.closedOpens}" hidden><span class="dot" aria-hidden="true"></span><span data-text></span></p>` : '';
  const button = k.maps ? directions(d, lang, 'nut') : k.menu ? `<a class="nut" href="${href('menu', lang)}">${t.seeMenu}</a>` : '';
  return `<section class="quan nen-dem" id="quan" aria-labelledby="quan-t">${art(lang, 'vet-ly-dem', 640, 640, { cls: 'vet' })}<div class="hop"><h2 class="nhom" id="quan-t">${esc(title)}</h2>${status}
  ${rows.length ? `<ul class="ds">${rows.join('')}</ul>` : k.line ? `<p class="than">${esc(lineOf(d, lang))}</p>` : ''}
  ${button ? `<p class="nuts">${button}</p>` : ''}
  <svg class="ghim" viewBox="0 0 200 200" width="104" height="104" aria-hidden="true" focusable="false"><path fill="currentColor" d="M0 100A100 100 0 0 1 200 100V187A13 13 0 0 1 187 200H100A100 100 0 0 1 0 100ZM43 100A57 57 0 1 0 157 100A57 57 0 1 0 43 100Z"/></svg>
</div></section>`;
}

function home(d, lang) {
  const k = d.known;
  return [
    hero(d, lang),
    k.shelf ? shelf(d, lang) : '',
    k.fresh ? fresh(d, lang) : '',
    k.sugar ? sweet(d, lang) : '',
    k.toppings ? toppings(d, lang) : '',
    k.tray ? tray(lang) : '',
    k.visit ? place(d, lang) : '',
  ].filter(Boolean).join('\n');
}

// ---------- menu ----------
/** Five rings in a row, the filled ones up to the level: the sugar and ice scale of the brand book. */
const levels = (label, list) => `<li><span class="nhan">${label}</span><span class="muc">${list.map((x) => `<span>${x}%</span>`).join('')}</span></li>`;

function group(d, c, side, lang) {
  const t = S[lang];
  const sizes = d.menu.sizes && c.items.some((i) => i.priceLarge) ? d.menu.sizes : null;
  const other = names(c, lang).second ? names(c, lang, { tag: 'span' }) : null;
  const title = text(c, lang);
  const sub = filled(c.sub) && lang === 'vi' ? esc(c.sub) : '';
  const rows = c.items.map((it) => {
    const n = names(it, lang);
    const price = (p) => (formatPrice(p) ? `${c.addOn ? '+' : ''}${formatPrice(p)}` : '');
    // with two sizes the name of the size is in each price, for a screen reader and for a narrow column (see main.css)
    const co = (i) => tx(sizes[i], lang, 'span', 'co sr-only');
    const cell = (i, p) => `<span class="gia">${price(p) ? `${co(i)} ${price(p)}` : ''}</span>`;
    const cells = sizes ? cell(0, it.price) + cell(1, it.priceLarge) : price(it.price) ? `<span class="gia">${price(it.price)}</span>` : '';
    return `<li class="dong" id="${dishId(it)}">${ring(lang, it.core)}<div class="chu"><p class="tl">${n.main}${marks(it, lang)}</p>${n.second}${tx(it.desc, lang, 'p', 'nho')}</div>${cells}</li>`;
  });
  return `<section class="n ${side}${sizes ? ' hai-co' : ''}" id="${esc(c.id)}" aria-labelledby="${esc(c.id)}-t"><h2 class="nhom" id="${esc(c.id)}-t"${lang === 'en' && !filled(c.en) ? ' lang="vi"' : ''}>${esc(title)}</h2>${sub ? `<p class="en">${sub}</p>` : other && title.toLowerCase() !== String(lang === 'vi' ? c.en : c.vi).toLowerCase() ? `<p class="en" lang="${lang === 'vi' ? 'en' : 'vi'}">${esc(lang === 'vi' ? c.en : c.vi)}</p>` : ''}
${sizes ? `<p class="dau-gia" aria-hidden="true">${sizes.map((s) => tx(s, lang)).join('')}</p>` : ''}<ul>${rows.join('\n')}</ul></section>`;
}

function menu(d, lang) {
  const t = S[lang];
  const k = d.known;
  const title = `<h1 class="reo">${t.menuTitle.join('<br>')}</h1>`;
  if (!k.menu) return `<section class="dautd nen-sua"><div class="hop">${title}<p class="than">${t.soonMenu}</p></div>${ring(lang, 'sua', { lazy: false, cls: 'to' })}</section>`;
  const cats = d.menu.categories.filter((c) => c.items.length);
  const sides = columns(cats);
  const lemon = cats.some((c) => c.items.some((i) => i.core === 'chanh-vang')) ? 'chanh-vang' : cats.flatMap((c) => c.items).find((i) => i.core)?.core;
  const o = d.menu.options;
  const legend = [k.star ? `<span>${icon('star', 'bt-sao')} ${t.star}</span>` : '', allItems(d.menu).some((i) => i.new) ? `<span>${newMark(lang)} ${t.fresh}</span>` : ''].filter(Boolean).join('');
  const chips = cats.length > 1 ? `<nav class="chips" aria-label="${t.menuGroups}">${cats.map((c) => `<a class="nut phu" href="#${esc(c.id)}">${tx(c, lang)}</a>`).join('')}</nav>` : '';
  return `<section class="dautd nen-sua">${ring(lang, lemon, { lazy: false, cls: 'to' })}<div class="hop">${title}${k.line ? `<p class="than">${esc(lineOf(d, lang))}</p>` : ''}${legend ? `<p class="chu-giai">${legend}</p>` : ''}${chips}</div></section>
<div class="td nen-trang"><div class="hop cot">
${cats.map((c, i) => group(d, c, sides[i], lang)).join('\n')}
${k.options ? `<section class="ngotda" aria-labelledby="muc-t"><h2 class="nhom" id="muc-t">${t.levelsTitle}</h2><ul>${o.sugar.length ? levels(t.sugar, o.sugar) : ''}${o.ice.length ? levels(t.ice, o.ice) : ''}</ul></section>` : ''}
${tx(d.menu.note, lang, 'p', 'chan ghi-chu')}
</div></div>`;
}

const RENDER = { home, menu };

/** Every page to build: { key, lang, file, render }. */
export const PAGE_LIST = PAGES.flatMap((p) => ['vi', 'en'].map((lang) => ({ key: p.key, lang, file: p[lang], render: (d) => RENDER[p.key](d, lang) })));

/** 404: an empty ring. Vietnamese with an English line; its links work from any depth thanks to <base>. */
export function notFound() {
  const { vi, en } = S;
  return `<section class="trong nen-sua"><div class="hop">
  <span class="vong rong to" aria-hidden="true"></span>
  <h1 class="nhom">${vi.notFoundTitle}</h1>
  <p class="than">${vi.notFoundBody}</p>
  <p class="nho" lang="en">${en.notFoundTitle} ${en.notFoundBody}</p>
  <p class="nuts"><a class="nut" href="index.html">${vi.home}</a><a class="nut phu" href="thuc-don.html">${vi.menu}</a></p>
</div></section>`;
}
