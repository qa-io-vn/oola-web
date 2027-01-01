import { posix } from 'node:path';

// Small helpers shared by the page templates. Everything that comes from data/*.json goes through esc().

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** JSON that is safe inside a <script type="application/json"> or ld+json block. */
export const safeJson = (o) =>
  JSON.stringify(o).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028|\u2029/g, '');

/**
 * A design place-holder such as [ĐỊA CHỈ], [SỐ ĐIỆN THOẠI] or [GIỜ MỞ]: capitals, digits and spaces in square brackets.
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

/** The address in `lang` (a plain text, or a { vi, en } pair); '' while it is not given. */
export const addressText = (shop, lang) => text(shop.address, lang);

export const shortAddress = (shop, lang) => {
  const street = addressText(shop, lang).split(',')[0].trim();
  if (!street) return '';
  const area = text(shop.area, lang);
  return [street, street.includes(area) ? '' : area].filter(Boolean).join(', ');
};

export const wholeWeekHours = (shop) => (shop.hours.length === 1 && new Set(shop.hours[0].days).size === 7 ? shop.hours[0] : null);
const CAPITALISED_PLAIN_WORD = /^\p{Lu}\p{Ll}+(?![\p{L}\p{N}])/u;
const ENGLISH_DAY_OR_MONTH = /^(mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;
const keepsItsCapital = (label, lang) => !CAPITALISED_PLAIN_WORD.test(label) || (lang === 'en' && ENGLISH_DAY_OR_MONTH.test(label));
export const midSentence = (label, lang) => {
  const words = String(label).trim();
  return keepsItsCapital(words, lang) ? words : words.charAt(0).toLocaleLowerCase(lang) + words.slice(1);
};

/** Directions: the shop's own Google Maps link, else a Maps search for the address, else null (no button at all). */
export function mapsUrl(shop) {
  if (filled(shop.mapsLink)) return shop.mapsLink;
  const a = addressText(shop, 'vi');
  if (a) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a)}`;
  return null;
}

/** The pages, with their file in each language. */
export const PAGES = [
  { key: 'home', vi: 'index.html', en: 'en/index.html' },
  { key: 'menu', vi: 'thuc-don.html', en: 'en/menu.html' },
];
/** Old addresses that must keep opening: a small page that leads on (where the shop is now stands on the home page). */
export const MOVED = [
  { file: 'tim-quan.html', lang: 'vi' },
  { file: 'en/find-us.html', lang: 'en' },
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

/** The id of a dish on the menu page: "Ô Long Nhài Sữa" -> "mon-o-long-nhai-sua". */
export const dishId = (it) =>
  `mon-${String(it.vi).normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

/** Every dish of the menu, flat (toppings and snacks too). */
export const allItems = (menu) => menu.categories.flatMap((c) => c.items);
/** The dishes on the home page's shelf: marked "shelf", at most five. */
export const onShelf = (menu) => allItems(menu).filter((i) => i.shelf === true).slice(0, 5);
/** The new dishes on the home page: marked "new", at most three. */
export const newDishes = (menu) => allItems(menu).filter((i) => i.new === true).slice(0, 3);
/** The group of things to add to a cup (marked "addOn"), or null. */
export const addOns = (menu) => menu.categories.find((c) => c.addOn === true && c.items.length) || null;
const withoutToppings = (menu) => menu.categories.filter((c) => c.addOn !== true).flatMap((c) => c.items);
export const dishesWithoutToppings = (menu) => withoutToppings(menu).length;
export const dishOfDayChoices = (menu) => withoutToppings(menu).filter((i) => filled(i.core));
export const dishShownWithoutScript = (choices) => choices.find((i) => i.star === true) ?? choices[0] ?? null;
const CLOSING_SHELF_CUPS = 3;
export function closingShelfDishes(menu) {
  const seenCups = new Set();
  const standing = allItems(menu).filter((i) => filled(i.cup) && filled(i.core) && !seenCups.has(i.cup) && seenCups.add(i.cup));
  if (standing.length <= CLOSING_SHELF_CUPS) return standing;
  const lastIndex = standing.length - 1;
  return Array.from({ length: CLOSING_SHELF_CUPS }, (_, n) => standing[Math.round((n * lastIndex) / (CLOSING_SHELF_CUPS - 1))]);
}
/** The one price that every dish of a list has, or null. */
export const samePrice = (items) => (items.length && items.every((i) => i.price && i.price === items[0].price) ? items[0].price : null);

const ROW_WITH_INGREDIENTS = 95;
const ROW_WITH_NAME_ONLY = 78;
const GROUP_HEAD_AND_GAP = 133;
const groupHeight = (c) => c.items.reduce((sum, i) => sum + (i.desc ? ROW_WITH_INGREDIENTS : ROW_WITH_NAME_ONLY), GROUP_HEAD_AND_GAP);
/**
 * Two columns on a wide screen: the first groups stand in the left column, the rest in the right one, cut where the two
 * columns end nearest to each other, so the menu reads down the left column and then down the right. Returns 'l' or
 * 'r' per group.
 */
export function columns(cats) {
  const heights = cats.map(groupHeight);
  const whole = heights.reduce((sum, h) => sum + h, 0);
  let inLeft = cats.length;
  let left = 0;
  let nearest = Infinity;
  heights.slice(0, -1).forEach((h, i) => {
    left += h;
    const apart = Math.abs(whole - 2 * left);
    if (apart < nearest) [nearest, inLeft] = [apart, i + 1];
  });
  return cats.map((_, i) => (i < inLeft ? 'l' : 'r'));
}

/**
 * Which facts are known; the templates show a block only when its facts are. This is the decision table of the site:
 * every section of every page is shown or left out from these values alone (see README, "Khi nào phần nào hiện").
 */
export function known(shop, menu) {
  const k = {
    area: text(shop.area, 'vi') !== '',
    line: text(shop.line, 'vi') !== '',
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
    tray: shop.tray === true,
    pan: shop.pan === true,
    menu: allItems(menu).length > 0,
    shelf: onShelf(menu).length > 0,
    fresh: newDishes(menu).length > 0,
    toppings: addOns(menu) !== null,
    sugar: menu.options.sugar.length > 0,
    ice: menu.options.ice.length > 0,
    star: allItems(menu).some((i) => i.star === true),
    dishOfDay: dishOfDayChoices(menu).length > 0,
  };
  // the parts of the page built from those facts
  k.place = k.address || k.hours || k.phone || k.maps || k.zalo || k.facebook || k.parking || k.seating;
  k.visit = k.area || k.place;
  k.options = k.sugar || k.ice;
  return k;
}

const NARROW_ANSWER_LINE = 17;
const WIDE_ANSWER_LINE = 26;
const balancedHalves = (words) => {
  const lengthOf = (list) => list.join(' ').length;
  let cut = 1;
  for (let i = 2; i < words.length; i++) if (Math.max(lengthOf(words.slice(0, i)), lengthOf(words.slice(i))) < Math.max(lengthOf(words.slice(0, cut)), lengthOf(words.slice(cut)))) cut = i;
  return [words.slice(0, cut), words.slice(cut)];
};
const shortLines = (phrase, longest) => {
  const words = phrase.split(' ');
  if (phrase.length <= longest || words.length < 2) return [phrase];
  return balancedHalves(words).flatMap((half) => shortLines(half.join(' '), longest));
};
export function answerLines(answer, longest = NARROW_ANSWER_LINE) {
  const lines = [];
  for (const phrase of String(answer).trim().split(/(?<=[.,!?…])\s+/)) {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${phrase}`.length <= longest) lines[lines.length - 1] = `${last} ${phrase}`;
    else lines.push(...shortLines(phrase, longest));
  }
  return lines;
}
export const answerRows = (answer) => answerLines(answer, WIDE_ANSWER_LINE).map((row) => answerLines(row, NARROW_ANSWER_LINE));

/** Text for a phone number: escaped, spaces non-breaking (so it never wraps). */
export const nbsp = (s) => esc(s).replace(/ /g, '&nbsp;');
