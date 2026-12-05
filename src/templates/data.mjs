// Loads and checks data/site.json, data/shop.json and data/menu.json. The build refuses a file that would put a wrong
// or broken fact on the page; an empty value (null, "", [] or a "[...]" place-holder) is always allowed: its block is
// simply left out. Keys starting with "_" are comments and are ignored.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { filled, PHONE_RE, HHMM, ARTS } from './lib.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export class DataError extends Error {}
const fail = (file, msg) => {
  throw new DataError(`data/${file}: ${msg}`);
};
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string';
const optStr = (v) => v === null || isStr(v);
const optPair = (v) => v === null || isStr(v) || (isObj(v) && optStr(v.vi ?? null) && optStr(v.en ?? null) && Object.keys(v).every((k) => k === 'vi' || k === 'en'));
const known = (obj, keys, file, where) => {
  for (const k of Object.keys(obj)) if (!k.startsWith('_') && !keys.includes(k)) fail(file, `${where}unknown field "${k}"`);
};

/** The site's public address. SITE_URL (environment) wins over data/site.json "url". */
export function siteUrlFrom(site, env = process.env) {
  const url = (env.SITE_URL || site.url || '').trim();
  const withSlash = url.endsWith('/') ? url : `${url}/`;
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?\/([^?#]*\/)?$/i.test(withSlash)) fail('site.json', `url must be an https address such as https://owner.github.io/repo/ (got "${url}")`);
  return withSlash;
}
/** The path the site is served under: "/oola-web/" on github.io, "/" at a domain root. */
export const basePathOf = (siteUrl) => new URL(siteUrl).pathname;

export function validateSite(s) {
  if (!isObj(s)) fail('site.json', 'must be an object');
  if (!filled(s.name)) fail('site.json', 'name is required');
  if (!/^#[0-9a-f]{6}$/i.test(s.themeColor ?? '')) fail('site.json', 'themeColor must be a #rrggbb colour');
}

/** The link checks, shared with the tests: https only, and only the expected host for each kind of link. */
export const URL_RULES = {
  mapsLink: { re: /^https:\/\/(maps\.app\.goo\.gl|(www\.)?google\.[a-z.]+\/maps|goo\.gl\/maps)\/[^\s?#]+$/, msg: 'a Google Maps https link without ?… or #… (for example https://maps.app.goo.gl/abc123)' },
  zalo: { re: /^https:\/\/zalo\.me\/[A-Za-z0-9._-]+$/, msg: 'a https://zalo.me/... link' },
  facebook: { re: /^https:\/\/(www\.|m\.)?facebook\.com\/[A-Za-z0-9._\/-]+$/, msg: 'a https://www.facebook.com/... link' },
};

export const SHOP_KEYS = ['intro', 'address', 'addressParts', 'mapsLink', 'phone', 'zalo', 'facebook', 'legalName', 'hours', 'holidays', 'parking', 'seating', 'story', 'brewedDaily'];

export function validateShop(s) {
  const f = 'shop.json';
  if (!isObj(s)) fail(f, 'must be an object');
  known(s, SHOP_KEYS, f, '');
  for (const k of SHOP_KEYS) if (!(k in s)) fail(f, `"${k}" must be present (null until the shop gives it)`);
  for (const k of ['mapsLink', 'phone', 'zalo', 'facebook', 'legalName']) if (!optStr(s[k])) fail(f, `"${k}" must be a text or null`);
  for (const k of ['intro', 'address', 'holidays', 'parking', 'seating', 'story']) if (!optPair(s[k])) fail(f, `"${k}" must be a text, { "vi": ..., "en": ... } or null`);
  if (s.addressParts !== null) {
    const p = s.addressParts;
    if (!isObj(p) || !Object.entries(p).every(([k, v]) => ['streetAddress', 'addressLocality', 'addressRegion', 'postalCode'].includes(k) && isStr(v)))
      fail(f, 'addressParts may only hold streetAddress, addressLocality, addressRegion, postalCode (texts), or be null');
  }
  if (filled(s.phone) && (!PHONE_RE.test(s.phone.trim()) || !/^\+84\d{9,10}$/.test(s.phone.trim().replace(/[ .]/g, '').replace(/^0/, '+84'))))
    fail(f, 'phone must look like a Vietnamese number (0... or +84..., 10 or 11 digits) or be null');
  for (const [k, r] of Object.entries(URL_RULES)) if (filled(s[k]) && !r.re.test(s[k].trim())) fail(f, `${k} must be ${r.msg}, or null`);
  if (s.brewedDaily !== null && typeof s.brewedDaily !== 'boolean') fail(f, 'brewedDaily must be true (the owner confirmed it), false or null');
  if (!Array.isArray(s.hours)) fail(f, 'hours must be a list ([] until the shop gives its hours)');
  const seen = new Set();
  for (const [i, r] of s.hours.entries()) {
    if (!isObj(r)) fail(f, `hours[${i}] must be { "days", "vi", "en", "open", "close" }`);
    known(r, ['days', 'vi', 'en', 'open', 'close'], f, `hours[${i}]: `);
    if (!filled(r.vi) || !filled(r.en)) fail(f, `hours[${i}] needs "vi" and "en" labels`);
    if (!Array.isArray(r.days) || !r.days.length || !r.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) fail(f, `hours[${i}].days must list days 0 (Sunday) to 6 (Saturday)`);
    if (!HHMM.test(r.open ?? '') || !HHMM.test(r.close ?? '')) fail(f, `hours[${i}] open and close must be HH:MM (00:00 to 23:59)`);
    if (r.open === r.close) fail(f, `hours[${i}] opens and closes at the same time`);
    for (const d of r.days) {
      if (seen.has(d)) fail(f, `hours: day ${d} is in two rows`);
      seen.add(d);
    }
  }
}

const isPrice = (p) => Number.isInteger(p) && p > 0 && p <= 10_000_000 && p % 500 === 0;
const PRICE_MSG = 'must be a whole number of đồng, a multiple of 500 (for example 35000), or null';
const pairList = (v) => Array.isArray(v) && v.every((o) => isObj(o) && filled(o.vi) && optStr(o.en ?? null) && Object.keys(o).every((k) => k === 'vi' || k === 'en'));

export function validateMenu(m) {
  const f = 'menu.json';
  if (!isObj(m)) fail(f, 'must be an object');
  known(m, ['note', 'options', 'toppings', 'categories'], f, '');
  if (!Array.isArray(m.categories)) fail(f, 'categories must be a list ([] until the shop gives its menu)');
  if (!optPair(m.note ?? null)) fail(f, 'note must be { "vi": ..., "en": ... } or null');
  const o = m.options ?? { sugar: [], ice: [], size: [] };
  if (!isObj(o)) fail(f, 'options must be { "sugar": [], "ice": [], "size": [] }');
  known(o, ['sugar', 'ice', 'size'], f, 'options: ');
  const sugar = o.sugar ?? [];
  if (!Array.isArray(sugar) || !sugar.every((x) => Number.isInteger(x) && x >= 0 && x <= 100)) fail(f, 'options.sugar must list whole percentages from 0 to 100, for example [0, 50, 100]');
  if (sugar.some((x, i) => i > 0 && x <= sugar[i - 1])) fail(f, 'options.sugar must go up, each level once');
  for (const k of ['ice', 'size']) if (!pairList(o[k] ?? [])) fail(f, `options.${k} must be a list of { "vi": ..., "en": ... }`);
  const tops = m.toppings ?? [];
  if (!Array.isArray(tops)) fail(f, 'toppings must be a list');
  for (const t of tops) {
    if (!isObj(t) || !filled(t.vi)) fail(f, 'every topping needs a Vietnamese name ("vi")');
    known(t, ['vi', 'en', 'price'], f, `topping "${t.vi}": `);
    if (!optStr(t.en ?? null)) fail(f, `topping "${t.vi}": en must be a text or null`);
    if (t.price != null && !isPrice(t.price)) fail(f, `topping "${t.vi}": price ${PRICE_MSG}`);
  }
  const ids = new Set();
  for (const c of m.categories) {
    if (!isObj(c)) fail(f, 'every category must be an object');
    known(c, ['id', 'vi', 'en', 'art', 'items'], f, `category "${c.id}": `);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id ?? '')) fail(f, 'every category needs an "id" (small letters, digits, hyphens)');
    if (ids.has(c.id)) fail(f, `category id "${c.id}" is used twice`);
    ids.add(c.id);
    if (!filled(c.vi)) fail(f, `category "${c.id}" needs a Vietnamese name ("vi")`);
    if (!optStr(c.en ?? null)) fail(f, `category "${c.id}": en must be a text or null`);
    if (c.art != null && !ARTS.includes(c.art)) fail(f, `category "${c.id}": art must be one of ${ARTS.join(', ')}`);
    if (!Array.isArray(c.items)) fail(f, `category "${c.id}" needs "items" (a list)`);
    for (const it of c.items) {
      if (!isObj(it) || !filled(it.vi)) fail(f, `a drink in "${c.id}" needs a Vietnamese name ("vi")`);
      known(it, ['vi', 'en', 'desc', 'price', 'priceLarge', 'art', 'featured'], f, `drink "${it.vi}": `);
      if (!optStr(it.en ?? null)) fail(f, `drink "${it.vi}": en must be a text or null`);
      if (it.desc != null && !optPair(it.desc)) fail(f, `drink "${it.vi}": desc must be { "vi": ..., "en": ... } or null`);
      for (const k of ['price', 'priceLarge']) if (it[k] != null && !isPrice(it[k])) fail(f, `drink "${it.vi}": ${k} ${PRICE_MSG}`);
      if (it.priceLarge != null && it.price == null) fail(f, `drink "${it.vi}": priceLarge needs price (the regular size) too`);
      if (it.art != null && !ARTS.includes(it.art)) fail(f, `drink "${it.vi}": art must be one of ${ARTS.join(', ')}`);
      if (it.featured !== undefined && typeof it.featured !== 'boolean') fail(f, `drink "${it.vi}": featured must be true or false`);
    }
  }
}

/** Reads and checks the data files. DATA_DIR (tests only) points at another folder holding shop.json and menu.json. */
export function loadData(env = process.env) {
  const read = (dir, f) => JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
  const main = path.join(ROOT, 'data');
  const dir = env.DATA_DIR ? path.resolve(env.DATA_DIR) : main;
  const site = read(main, 'site.json');
  const shop = read(dir, 'shop.json');
  const menu = read(dir, 'menu.json');
  validateSite(site);
  validateShop(shop);
  validateMenu(menu);
  menu.options = { sugar: [], ice: [], size: [], ...(menu.options || {}) };
  menu.toppings = menu.toppings || [];
  const url = siteUrlFrom(site, env);
  return { site: { ...site, url, basePath: basePathOf(url) }, shop, menu, theme: read(main, 'theme.json') };
}
