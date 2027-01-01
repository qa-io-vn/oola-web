import path from 'node:path';
import { esc, safeJson, PAGES, LANGS, href, asset, rootOf, pageUrl, mapsUrl, phoneDigits, filled, text, nbsp, addressText, closingShelfDishes } from './lib.mjs';
import { ROOT, svgSize } from './data.mjs';
import { S, TAGLINE } from './strings.mjs';
import { icon } from './icons.mjs';

/** The page's Content-Security-Policy: nothing is loaded from outside the site, nothing is sent anywhere. */
export const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

/** An <img> of a drawing in src/art/. Decorative unless `alt` is given; lazy unless it is on the first screen. */
export const art = (lang, name, w, h, { alt = '', cls = '', lazy = true, largestPaint = false } = {}) =>
  `<img${cls ? ` class="${cls}"` : ''} src="${asset(lang, `art/${name}.svg`)}" width="${w}" height="${h}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''}${largestPaint ? ' fetchpriority="high"' : ' decoding="async"'}>`;
export const artSize = (name) => svgSize(path.join(ROOT, 'src', 'art', `${name}.svg`));
/** A ring core with its ink outline (what is in the cup); an empty ring when the dish names no core. */
export const ring = (lang, core, { lazy = true, cls = '' } = {}) =>
  `<span class="vong${core ? '' : ' rong'}${cls ? ` ${cls}` : ''}">${core ? art(lang, `ruot-${core}`, 100, 100, { lazy }) : ''}</span>`;
const drawnOnShelf = (lang, dish) =>
  `${filled(dish.cup) ? art(lang, `ly-${dish.cup}`, 300, 520, { cls: 'ly' }) : ''}${filled(dish.core) ? art(lang, `ruot-${dish.core}`, 100, 100, { cls: 'ruot' }) : ''}`;
export const standing = (lang, dish) => `<span class="san">${drawnOnShelf(lang, dish) || '<span class="vong rong"></span>'}</span>`;

/**
 * The logo. It is taken from ONE folder, src/logo/: logo.svg (on light grounds), logo-dem.svg (on the dark footer) and
 * bieu-tuong.svg (the square mark: browser tab, phone icon). Another logo = other files with these names; the size is
 * read from the file.
 */
const LOGO_DIR = path.join(ROOT, 'src', 'logo');
export function logo(lang, file, alt) {
  const { w, h } = svgSize(path.join(LOGO_DIR, `${file}.svg`));
  return `<img class="logo" src="${asset(lang, `logo/${file}.svg`)}" width="${Math.round((96 * w) / h)}" height="96" alt="${esc(alt)}" decoding="async">`;
}

/** "Oola Ecopark" once the area is known, as at the head of the shop's own menu; else the name alone. */
export const shopName = (d, lang) => [d.site.name, text(d.shop.area, lang)].filter(Boolean).join(' ');
/** The shop's own description with a full stop: "Trà ô long đậm vị." ('' while it is not given). */
export const lineOf = (d, lang) => { const s = text(d.shop.line, lang); return s ? `${s.replace(/[.!?]$/, '')}.` : ''; };

/** The menu as schema.org sees it: groups, names, ingredients and prices, all from data/menu.json. */
function menuLd(d, lang) {
  return {
    '@type': 'Menu',
    name: S[lang].menu,
    inLanguage: lang,
    url: pageUrl(d.site.url, PAGES[1][lang]),
    hasMenuSection: d.menu.categories.filter((c) => c.items.length).map((c) => ({
      '@type': 'MenuSection',
      name: text(c, lang),
      hasMenuItem: c.items.map((it) => ({
        '@type': 'MenuItem',
        name: text(it, lang),
        ...(text(it.desc, lang) ? { description: text(it.desc, lang) } : {}),
        ...(it.price ? { offers: { '@type': 'Offer', price: it.price, priceCurrency: 'VND' } } : {}),
      })),
    })),
  };
}

/** schema.org data for crawlers: only what data/*.json already says, never a guess. */
export function jsonLd(d, page) {
  const { site, shop, known: k } = d;
  const { lang } = page;
  const out = {
    '@context': 'https://schema.org',
    '@type': 'FoodEstablishment',
    name: shopName(d, lang),
    slogan: TAGLINE[lang].join(' '),
    url: pageUrl(site.url, PAGES[0][lang]),
    image: site.url + site.ogImage,
    logo: `${site.url}apple-touch-icon.png`,
  };
  if (k.line) out.description = text(shop.line, lang);
  if (k.menu) out.hasMenu = page.key === 'menu' ? menuLd(d, lang) : pageUrl(site.url, PAGES[1][lang]);
  if (k.address) {
    const parts = shop.addressParts && typeof shop.addressParts === 'object' ? shop.addressParts : { streetAddress: addressText(shop, 'vi') };
    out.address = { '@type': 'PostalAddress', ...parts, addressCountry: 'VN' };
  } else if (k.area) out.address = { '@type': 'PostalAddress', addressLocality: text(shop.area, lang), addressCountry: 'VN' };
  const phone = phoneDigits(shop.phone);
  if (phone) out.telephone = phone;
  const maps = mapsUrl(shop);
  if (maps) out.hasMap = maps;
  const same = [shop.facebook, shop.zalo].filter(filled);
  if (same.length) out.sameAs = same;
  if (k.hours) {
    const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    out.openingHoursSpecification = shop.hours.map((r) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: r.days.map((x) => `https://schema.org/${DAY[x]}`), opens: r.open, closes: r.close }));
  }
  return out;
}

/** An outside link: new tab, rel="noopener noreferrer", and a hidden note that says so. */
export const ext = (url, label, cls, lang) => `<a${cls ? ` class="${cls}"` : ''} href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}<span class="sr-only"> ${S[lang].opensNewTab}</span></a>`;

/** "Chỉ đường" to Google Maps: only once the address or the map link is known. */
export function directions(d, lang, cls) {
  const maps = mapsUrl(d.shop);
  return maps ? ext(maps, S[lang].directions, cls, lang) : '';
}

/** The other language, as one short link ("EN" on the Vietnamese pages, "VI" on the English ones). */
function langLink(page, lang, cls) {
  const other = LANGS.find((l) => l !== lang);
  const key = page.notFound ? 'home' : page.key;
  return `<a class="${cls}" href="${href(key, lang, other)}" hreflang="${other}" lang="${other}"><span class="sr-only">${S[other].langName}</span><span aria-hidden="true">${other.toUpperCase()}</span></a>`;
}

/** The links of the header (wide screens) and the footer: each only when its block is on the page. */
function sections(d, page, lang) {
  const t = S[lang];
  const k = d.known;
  const home = page.key === 'home' ? '' : href('home', lang);
  return [
    k.fresh ? [`${home}#mon-moi`, t.fresh] : null,
    k.toppings ? [`${home}#topping`, t.toppingNav] : null,
    k.visit ? [`${home}#quan`, t.placeNav] : null,
  ].filter(Boolean);
}
const here = (page, key) => (page.key === key ? ' aria-current="page"' : '');

function header(d, page, lang) {
  const t = S[lang];
  const links = [`<li><a href="${href('menu', lang)}"${here(page, 'menu')}>${t.menu}</a></li>`, ...sections(d, page, lang).map(([u, l]) => `<li><a href="${u}">${l}</a></li>`)];
  return `<header class="tren nen-sua">
  <div class="hop">
    <a class="ve-nha" href="${href('home', lang)}"${here(page, 'home')}>${logo(lang, 'logo', `Oola · ${t.home}`)}</a>
    <nav aria-label="${t.navLabel}"><ul>${links.join('')}</ul></nav>
    ${langLink(page, lang, 'ngu')}
  </div>
</header>`;
}

/** The bar at the bottom of a phone: home, menu, and the phone call once the number is known (else the new drinks). */
function bar(d, page, lang) {
  const t = S[lang];
  const k = d.known;
  const phone = phoneDigits(d.shop.phone);
  const item = (url, name, label, cur = '') => `<li><a href="${url}"${cur}>${icon(name)}${label}</a></li>`;
  const third = phone ? item(`tel:${phone}`, 'phone', nbsp(t.call)) : k.fresh ? item(`${page.key === 'home' ? '' : href('home', lang)}#mon-moi`, 'straws', t.fresh) : '';
  return `<nav class="day" aria-label="${t.barLabel}"><ul>${item(href('home', lang), 'home', t.home, here(page, 'home'))}${item(href('menu', lang), 'cup', t.menu, here(page, 'menu'))}${third}</ul></nav>`;
}

function footer(d, page, lang) {
  const t = S[lang];
  const { shop, known: k } = d;
  const other = LANGS.find((l) => l !== lang);
  const phone = phoneDigits(shop.phone);
  // the legal line holds only the parts the shop has given; with none, there is no line at all
  const legal = [
    k.legalName ? `${t.legalLabel} ${esc(shop.legalName.replace(/^Hộ kinh doanh\s+/i, ''))}` : '',
    k.address ? tx(shop, lang) : '',
    phone ? `<a href="tel:${phone}">${nbsp(shop.phone)}</a>` : '',
  ].filter(Boolean);
  const links = [
    `<li><a href="${href('menu', lang)}">${t.menu}</a></li>`,
    ...sections(d, page, lang).map(([u, l]) => `<li><a href="${u}">${l}</a></li>`),
    k.facebook ? `<li>${ext(shop.facebook, 'Facebook', '', lang)}</li>` : '',
    `<li><a href="${href(page.notFound ? 'home' : page.key, lang, other)}" hreflang="${other}" lang="${other}">${S[other].langName}</a></li>`,
  ].join('');
  const closing = closingShelfDishes(d.menu);
  return `<footer class="chantrang">${closing.length ? `\n  <div class="ke-cuoi nen-sua" aria-hidden="true"><ul class="hop">${closing.map((dish) => `<li>${standing(lang, dish)}</li>`).join('')}</ul></div>` : ''}
  <div class="chan-nen nen-dem"><div class="hop">
    <div>${logo(lang, 'logo-dem', 'Oola')}
      <p class="chan">${[esc(shopName(d, lang)), k.line ? esc(text(shop.line, lang)) : ''].filter(Boolean).join(' · ')}</p>${legal.length ? `\n      <p class="chan phap-ly">${legal.join(' · ')}</p>` : ''}
    </div>
    <nav aria-label="${t.footerNav}"><ul class="lk">${links}</ul></nav>
  </div></div>
</footer>`;
}
const tx = (shop, lang) => esc(addressText(shop, lang));

/** The title and description for search results and link previews: they promise only what the page shows. */
export function headOf(d, page) {
  const t = S[page.lang];
  const line = text(d.shop.line, page.lang);
  if (page.notFound) return { title: `${t.notFoundTitle.replace(/\.$/, '')} · Oola`, description: t.notFoundBody };
  const name = shopName(d, page.lang);
  if (page.key === 'menu') return { title: `${t.menu} · ${name}`, description: d.known.menu ? t.menuDescription : t.soonMenu };
  const title = `${name} · ${line || TAGLINE[page.lang].join(' ')}`;
  return { title, description: [`${name}:`, lineOf(d, page.lang) || TAGLINE[page.lang].join(' '), d.known.menu ? t.homeDescription : ''].filter(Boolean).join(' ') };
}

/** The fonts of the first screen, asked for early: the Vietnamese letters too where the first screen uses them. */
const preload = (lang, families) =>
  families.flatMap((family) => [`${family}-latin`, ...(lang === 'vi' ? [`${family}-vietnamese`] : [])]).map((f) => `<link rel="preload" href="${asset(lang, `fonts/${f}.woff2`)}" as="font" type="font/woff2" crossorigin="anonymous">`).join('\n');
const FIRST_SCREEN_FONTS = ['Philosopher', 'Lexend'];
const HANDWRITING = 'PatrickHand';

/**
 * The whole document. page: { key, file, lang, notFound }.
 * Every link is relative, so the same output works under https://owner.github.io/repo/ and at a domain root;
 * only 404.html carries <base href="basePath">, because GitHub Pages serves it at any depth.
 */
export function layout(d, page, body) {
  const { lang } = page;
  const t = S[lang];
  const { site } = d;
  const { title, description } = headOf(d, page);
  const url = page.notFound ? site.url : pageUrl(site.url, page.file);
  const og = site.url + site.ogImage;
  const entry = PAGES.find((p) => p.key === page.key);
  const alternates = page.notFound
    ? ''
    : LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${pageUrl(site.url, entry[l])}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${pageUrl(site.url, entry.vi)}">`;
  const r = rootOf(lang);
  const withPan = page.key === 'home' && d.known.pan;
  const hours = page.key === 'home' ? d.shop.hours.map((x) => ({ days: x.days, open: x.open, close: x.close })) : [];
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
${page.notFound ? `<base href="${esc(site.basePath)}">\n` : ''}<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="color-scheme" content="light">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${page.notFound ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(url)}">\n${alternates}`}
<meta name="theme-color" content="${esc(site.themeColor)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(shopName(d, lang))}">
<meta property="og:locale" content="${lang === 'vi' ? 'vi_VN' : 'en_GB'}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(t.ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(og)}">
<link rel="icon" href="${r}favicon.svg" type="image/svg+xml">
<link rel="icon" href="${r}favicon-48.png" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="${r}apple-touch-icon.png">
${preload(lang, page.notFound ? FIRST_SCREEN_FONTS : [...FIRST_SCREEN_FONTS, HANDWRITING])}
<link rel="stylesheet" href="${asset(lang, 'main.css')}">
${withPan ? `<link rel="stylesheet" href="${asset(lang, 'pan.css')}">\n` : ''}<script src="${asset(lang, 'site.js')}"></script>
${withPan ? `<script src="${asset(lang, 'pan.js')}" defer></script>\n` : ''}${page.notFound ? '' : `<script type="application/ld+json">${safeJson(jsonLd(d, page))}</script>\n`}${hours.length ? `<script type="application/json" id="hours-data">${safeJson(hours)}</script>\n` : ''}</head>
<body class="trang-${page.key}">
<a class="skip" href="#main">${t.skip}</a>
${header(d, page, lang)}
<main id="main" tabindex="-1">
${body}
</main>
${footer(d, page, lang)}
${bar(d, page, lang)}
</body>
</html>
`;
}

/** A page whose address moved: it leads on at once, and shows a link to those whose browser does not. */
export function movedPage(d, { lang }) {
  const t = S[lang];
  const target = `${href('home', lang)}${d.known.visit ? '#quan' : ''}`;
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta http-equiv="refresh" content="0; url=${target}">
<title>${t.movedTitle} · Oola</title>
<meta name="description" content="${esc(t.movedBody)}">
<meta name="robots" content="noindex">
<link rel="canonical" href="${esc(pageUrl(d.site.url, PAGES[0][lang]))}">
<link rel="icon" href="${rootOf(lang)}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${asset(lang, 'main.css')}">
</head>
<body class="trang-moved nen-sua">
<main class="moved">
<h1 class="nhom">${t.movedTitle}</h1>
<p class="than">${t.movedBody}</p>
<p><a class="nut" href="${target}">${t.movedLink}</a></p>
</main>
</body>
</html>
`;
}
