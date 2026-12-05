import { posix } from 'node:path';

// Small helpers shared by the page templates. Everything that comes from data/*.json goes through esc().

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** JSON that is safe inside a <script type="application/json"> or ld+json block. */
export const safeJson = (o) =>
  JSON.stringify(o).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028|\u2029/g, '');

/**
 * A design place-holder such as [ĐỊA CHỈ THẬT], [SĐT] or [GIỜ MỞ CỬA]: capitals, digits and spaces in square brackets.
 * Such a value counts as "not given yet", exactly like null: the page leaves the block out.
 */
export const PLACEHOLDER = /\[[\p{Lu}\d][\p{Lu}\d\s.…‑-]*\]/u;

/** True when a value is set and holds no place-holder: null, undefined, '', '   ' and "[SĐT]" are all "not given". */
export const filled = (v) =>
  v !== null && v !== undefined && typeof v !== 'object' && String(v).trim() !== '' && !PLACEHOLDER.test(String(v));

/**
 * The text of a { vi, en } pair in `lang`; the Vietnamese one when the English is not given; '' when neither is.
 * A plain string counts for both languages.
 */
export function text(v, lang) {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'object') return filled(v) ? String(v).trim() : '';
  if (filled(v[lang])) return String(v[lang]).trim();
  return filled(v.vi) ? String(v.vi).trim() : '';
}
/** The language a text() result is in (so an English page can mark a Vietnamese fallback with lang="vi"). */
export const textLang = (v, lang) => (v && typeof v === 'object' && !filled(v[lang]) && filled(v.vi) ? 'vi' : lang);
/** text() wrapped for HTML: escaped, with a lang attribute when it falls back to Vietnamese on an English page. */
export function tx(v, lang, tag = 'span', cls = '') {
  const s = text(v, lang);
  if (!s) return '';
  const l = textLang(v, lang);
  return `<${tag}${cls ? ` class="${cls}"` : ''}${l !== lang ? ` lang="${l}"` : ''}>${esc(s)}</${tag}>`;
}

/** 35000 -> "35.000đ"; '' when no price is given (the template then leaves the price out). */
export const formatPrice = (p) => (Number.isInteger(p) && p > 0 ? `${p.toLocaleString('de-DE')}đ` : '');

/** A Vietnamese phone number as the shop types it ("0912 345 678", "+84 912 345 678"). */
export const PHONE_RE = /^(\+84|0)[0-9 .]{8,13}$/;
/** The phone in international form for tel: links ("0912 345 678" -> "+84912345678"), or null while it is not given. */
export function phoneDigits(phone) {
  if (!filled(phone) || !PHONE_RE.test(String(phone).trim())) return null;
  const d = String(phone).trim().replace(/[ .]/g, '').replace(/^0/, '+84');
  return /^\+84\d{9,10}$/.test(d) ? d : null;
}

/** Opening time: 24-hour HH:MM, 00:00 to 23:59. */
export const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** The drink drawings of the kit (src/art/ly-<key>.svg). */
export const ARTS = ['trasua', 'traicay', 'matcha', 'daxay', 'tranong'];

/** The address in `lang` (a plain text, or a { vi, en } pair); '' while it is not given. */
export const addressText = (shop, lang) => text(shop.address, lang);

/** Directions: the shop's own Google Maps link, else a Maps search for the address, else null (no button at all). */
export function mapsUrl(shop) {
  if (filled(shop.mapsLink)) return shop.mapsLink;
  const a = addressText(shop, 'vi');
  if (a) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a)}`;
  return null;
}

/** The pages, in nav order, with their file in each language. */
export const PAGES = [
  { key: 'home', vi: 'index.html', en: 'en/index.html' },
  { key: 'menu', vi: 'thuc-don.html', en: 'en/menu.html' },
  { key: 'find', vi: 'tim-quan.html', en: 'en/find-us.html' },
];
export const LANGS = ['vi', 'en'];

/** From a page in `lang`, the relative path to the site root ("" or "../"): links never start with "/". */
export const rootOf = (lang) => (lang === 'en' ? '../' : '');
/** Relative link from a page in `fromLang` to page `key` in `toLang` (default: the same language). */
export const href = (key, fromLang, toLang = fromLang) => posix.relative(fromLang === 'en' ? 'en' : '.', PAGES.find((p) => p.key === key)[toLang]) || 'index.html';
/** Relative path from a page in `lang` to a file under dist/assets/. */
export const asset = (lang, file) => `${rootOf(lang)}assets/${file}`;
/** The public address of a page: the site URL + the file ("index.html" dropped). */
export const pageUrl = (siteUrl, file) => siteUrl + file.replace(/(^|\/)index\.html$/, '$1');

/** Every drink of the menu, flat. */
export const allItems = (menu) => menu.categories.flatMap((c) => c.items);
/** The drinks the home page shows: the ones marked "featured", at most four. */
export const featured = (menu) => allItems(menu).filter((i) => i.featured === true).slice(0, 4);
/** The drawing of a drink: its own "art", else its group's, else null (the page then shows the small mark). */
export function artOf(menu, it) {
  if (ARTS.includes(it.art)) return it.art;
  const cat = menu.categories.find((c) => c.items.includes(it));
  return cat && ARTS.includes(cat.art) ? cat.art : null;
}
/** True when the shop has given at least one sugar, ice or size level. */
export const hasOptions = (menu) => ['sugar', 'ice', 'size'].some((k) => Array.isArray(menu.options?.[k]) && menu.options[k].length > 0);

/**
 * Which facts are known; the templates show a block only when its facts are. This is the decision table of the site:
 * every section of every page is shown or left out from these values alone (see README, "Khi nào phần nào hiện").
 */
export function known(shop, menu) {
  const k = {
    intro: text(shop.intro, 'vi') !== '',
    address: addressText(shop, 'vi') !== '',
    maps: mapsUrl(shop) !== null,
    phone: phoneDigits(shop.phone) !== null,
    zalo: filled(shop.zalo),
    facebook: filled(shop.facebook),
    legalName: filled(shop.legalName),
    hours: shop.hours.length > 0,
    holidays: text(shop.holidays, 'vi') !== '',
    parking: text(shop.parking, 'vi') !== '',
    seating: text(shop.seating, 'vi') !== '',
    story: text(shop.story, 'vi') !== '',
    brewedDaily: shop.brewedDaily === true,
    menu: allItems(menu).length > 0,
    featured: featured(menu).length > 0,
    options: hasOptions(menu),
    toppings: allItems(menu).length > 0 && Array.isArray(menu.toppings) && menu.toppings.length > 0,
  };
  // the sections built from those facts
  k.place = k.address || k.hours;
  k.about = k.story || k.brewedDaily || k.seating || k.options;
  k.visit = k.address || k.hours || k.phone || k.zalo || k.maps;
  k.find = k.visit || k.parking || k.seating || k.facebook;
  k.legal = k.legalName || k.address || k.phone;
  k.social = k.zalo || k.facebook;
  return k;
}

/** Which "will be posted soon" line the home page shows: 'all', 'menu', 'place' or null (none needed). */
export function soonKind(k) {
  if (!k.menu && !k.place) return 'all';
  if (!k.menu) return 'menu';
  if (!k.place) return 'place';
  return null;
}

/** Text for a tel: link: escaped, spaces non-breaking (so the number never wraps). */
export const nbsp = (s) => esc(s).replace(/ /g, '&nbsp;');
