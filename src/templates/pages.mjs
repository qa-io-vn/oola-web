// The three pages (each in Vietnamese and English) and the 404, in the look of the Oola kit (website.html): the pink
// hero with ripples and three drawn cups, round plates, pill buttons, the pearl-brown footer. A block whose facts are
// not in data/*.json yet is left out completely; where the page would otherwise be bare, one calm line says the shop
// will post it soon. No order button, no cart, no QR: the shop has not chosen how to sell online.
import { esc, href, filled, text, tx, formatPrice, phoneDigits, featured, nbsp, addressText, artOf, ARTS, soonKind, PAGES, mapsUrl } from './lib.mjs';
import { art, drink, mark, directions, ext } from './layout.mjs';
import { S, TAGLINE, KICKER } from './strings.mjs';

/** The Vietnamese name first, the English one under it (smaller, see main.css), on both languages' pages. */
function names(it, lang, tag = 'b') {
  const en = filled(it.en) && it.en !== it.vi ? `<i lang="en">${esc(it.en)}</i>` : '';
  return `<${tag} class="nm"${lang === 'vi' ? '' : ' lang="vi"'}>${esc(it.vi)}</${tag}>${en}`;
}
/** The plate: the drink's drawing, or the small mark when the menu names none. */
const plate = (d, it, lang, size) => {
  const k = artOf(d.menu, it);
  return `<span class="pl" aria-hidden="true">${k ? drink(lang, k, size, { lazy: true }) : mark(lang, Math.round(size * 0.9), { lazy: true })}</span>`;
};
function priceHtml(it, lang) {
  const p = formatPrice(it.price);
  if (!p) return '';
  const l = formatPrice(it.priceLarge);
  return `<p class="price"><span class="amt">${p}</span>${l ? `<small>${S[lang].regular}</small><small class="lg">${S[lang].large} <span class="amt">${l}</span></small>` : ''}</p>`;
}

/** The opening-hours table (only called when the shop has given its hours). */
function hoursTable(shop, lang) {
  const rows = shop.hours.map((r) => `<tr><th scope="row">${esc(r[lang])}</th><td>${esc(r.open)} – ${esc(r.close)}</td></tr>`);
  if (text(shop.holidays, lang)) rows.push(`<tr><th scope="row">${S[lang].holidays}</th><td>${tx(shop.holidays, lang)}</td></tr>`);
  return `<table class="hours"><tbody>${rows.join('')}</tbody></table>`;
}
/** The "open now / closed" line; filled in by site.js from the hours, hidden until then (and without hours). */
const hoursStatus = (lang) => `<p class="status" data-hours-status data-open-until="${S[lang].openUntil}" data-closed-opens="${S[lang].closedOpens}" hidden><span class="dot" aria-hidden="true"></span><span data-text></span></p>`;

/** Call, Zalo, Facebook buttons: one per contact the shop has given. */
function contactButtons(shop, lang, { facebook = false } = {}) {
  const t = S[lang];
  const phone = phoneDigits(shop.phone);
  return [
    phone ? `<a class="btn o" href="tel:${phone}">${nbsp(`${t.call}: ${shop.phone}`)}</a>` : '',
    filled(shop.zalo) ? ext(shop.zalo, t.zalo, 'btn o', lang) : '',
    facebook && filled(shop.facebook) ? ext(shop.facebook, t.facebook, 'btn o', lang) : '',
  ].filter(Boolean);
}
/** The drawn map as the picture of a real Google Maps link (never shown without one: it is a drawing, not the place). */
function mapLink(d, lang) {
  const k = d.known;
  if (!k.maps) return '';
  return `<a class="map" href="${esc(mapsUrl(d.shop))}" target="_blank" rel="noopener noreferrer">${art(lang, 'ban-do-ve', 600, 400, { alt: S[lang].mapAlt, lazy: true })}<span class="lbl" aria-hidden="true">Google Maps</span></a>`;
}

/** The facts as a definition list: address, hours, phone, and on the find page parking and seats. */
function facts(d, lang, { more = false } = {}) {
  const t = S[lang];
  const k = d.known;
  const rows = [];
  if (k.address) rows.push(`<div><dt>${t.address}</dt><dd>${esc(addressText(d.shop, lang))}</dd></div>`);
  if (k.hours) rows.push(`<div><dt>${t.hoursTitle}</dt><dd>${hoursTable(d.shop, lang)}</dd></div>`);
  if (k.phone) rows.push(`<div><dt>${t.phone}</dt><dd><a href="tel:${phoneDigits(d.shop.phone)}">${nbsp(d.shop.phone)}</a></dd></div>`);
  if (more && k.parking) rows.push(`<div><dt>${t.parking}</dt><dd>${tx(d.shop.parking, lang)}</dd></div>`);
  if (more && k.seating) rows.push(`<div><dt>${t.seating}</dt><dd>${tx(d.shop.seating, lang)}</dd></div>`);
  return rows.length ? `<dl>${rows.join('')}</dl>` : '';
}

/** The calm "posted soon" stamp, with the kit's five drawn cups under it when there is nothing else to look at. */
function soon(lang, line, { cups = true } = {}) {
  return `<div class="soon">${mark(lang, 72)}<p>${esc(line)}</p></div>${cups ? `<ul class="cups" aria-hidden="true">${ARTS.map((k) => `<li>${drink(lang, k, 72, { lazy: true })}</li>`).join('')}</ul>` : ''}`;
}

/** The kicker and the tagline: Vietnamese first and larger, English under it at most 3/4 of the size (main.css). */
const kicker = (lang) => `<p class="kick">${KICKER[lang]}</p>`;

// ---------- home ----------
function home(d, lang) {
  const t = S[lang];
  const k = d.known;
  const cta = [k.menu ? `<a class="btn k" href="${href('menu', lang)}">${t.seeMenu}</a>` : '', directions(d, lang, 'btn ok')].filter(Boolean);
  const hero = `<section class="hero" aria-labelledby="hero-title"><div class="w hero-in">
  <div class="hero-text">
    ${kicker(lang)}
    <h1 id="hero-title"><span class="h-vi" lang="vi">${TAGLINE.vi}</span><span class="h-en" lang="en">${TAGLINE.en}</span></h1>
    ${k.intro ? tx(d.shop.intro, lang, 'p', 'intro') : ''}
    ${cta.length ? `<div class="cta">${cta.join('')}</div>` : ''}
    ${k.hours ? hoursStatus(lang) : ''}
  </div>
  <div class="art" aria-hidden="true"><span class="blob"></span>${['trasua', 'traicay', 'matcha'].map((x, i) => `<span class="d d${i}">${drink(lang, x, 140)}</span>`).join('')}<i class="pe p1"></i><i class="pe p2"></i><i class="pe p3"></i></div>
</div></section>`;

  const out = [hero];
  const sk = soonKind(k);
  if (sk) out.push(`<section class="s soon-s" aria-label="${t.nav.menu} · ${t.nav.find}"><div class="w">${soon(lang, t.soon[sk], { cups: !k.featured })}</div></section>`);

  if (k.featured) {
    out.push(`<section class="s" aria-labelledby="fav-title"><div class="w">
  <h2 id="fav-title">${t.favTitle}</h2>
  <ul class="sig">${featured(d.menu).map((it) => `<li class="dish">${plate(d, it, lang, 76)}${names(it, lang, 'h3')}${priceHtml(it, lang)}</li>`).join('')}</ul>
  <p class="more"><a class="btn o" href="${href('menu', lang)}">${t.seeMenu}</a></p>
</div></section>`);
  }

  if (k.options) out.push(mixSection(d, lang));

  if (k.about) {
    const o = d.menu.options;
    const story = text(d.shop.story, lang);
    const storyLang = lang === 'en' && !filled(d.shop.story?.en) ? ' lang="vi"' : '';
    const paras = story ? story.split(/\n\s*\n/).map((p) => `<p${storyLang}>${esc(p.trim())}</p>`).join('') : '';
    const vals = [];
    if (o.sugar.length || o.ice.length) vals.push(`<li><span class="dot" aria-hidden="true"><i></i><i></i></span><h3>${t.v1[0]}</h3><p>${t.v1[1]}</p></li>`);
    if (k.brewedDaily) vals.push(`<li><span class="dot" aria-hidden="true"><i></i><i></i></span><h3>${t.v2[0]}</h3><p>${t.v2[1]}</p></li>`);
    if (k.seating) vals.push(`<li><span class="dot" aria-hidden="true"><i></i><i></i></span><h3>${t.v3[0]}</h3><p>${t.v3[1]} ${tx(d.shop.seating, lang)}</p></li>`);
    out.push(`<section class="s" aria-labelledby="about-title"><div class="w">
  <h2 id="about-title">${t.aboutTitle}</h2>
  ${paras ? `<div class="story">${paras}</div>` : ''}
  ${vals.length ? `<ul class="vals vals-${vals.length}">${vals.join('')}</ul>` : ''}
</div></section>`);
  }

  if (k.visit) {
    const btns = [directions(d, lang, 'btn p'), ...contactButtons(d.shop, lang).filter((b) => !b.includes('tel:'))].filter(Boolean);
    out.push(`<section class="s visit" aria-labelledby="visit-title"><div class="w"><div class="info${k.maps ? '' : ' solo'}">
  <div class="card"><h2 id="visit-title">${t.visitTitle}</h2>${k.hours ? hoursStatus(lang) : ''}${facts(d, lang)}${btns.length ? `<div class="btns">${btns.join('')}</div>` : ''}</div>
  ${mapLink(d, lang)}
</div></div></section>`);
  }
  return out.join('\n');
}

/** "Pha theo ý bạn": the shop's own sugar, ice and size levels, only the ones it has given. */
function mixSection(d, lang) {
  const t = S[lang];
  const o = d.menu.options;
  const all = o.sugar.length && o.ice.length && o.size.length;
  const group = (title, list) => (list.length ? `<div><h3>${title}</h3><ul class="chips">${list.join('')}</ul></div>` : '');
  const pair = (x) => `<li>${tx(x, lang)}</li>`;
  return `<section class="s mix" aria-labelledby="mix-title"><div class="w mix-in">
  <div><h2 id="mix-title">${t.mixTitle}</h2>${all ? `<p class="sub">${t.mixSub}</p>` : ''}</div>
  <div class="opt">${group(t.sugar, o.sugar.map((x) => `<li>${x}%</li>`))}${group(t.ice, o.ice.map(pair))}${group(t.size, o.size.map(pair))}</div>
</div></section>`;
}

/** The page title block of the inner pages. */
const pageHead = (title, extra = '') => `<div class="w page-h"><h1>${title}</h1>${extra}</div>`;

// ---------- menu ----------
function menu(d, lang) {
  const t = S[lang];
  if (!d.known.menu) return `${pageHead(t.menuTitle)}<div class="w menu-soon">${soon(lang, t.soon.menu)}</div>`;
  const o = d.menu.options;
  const legendParts = [
    o.sugar.length ? `${t.sugar}: ${o.sugar.map((x) => `${x}%`).join(' · ')}` : '',
    o.ice.length ? `${t.ice}: ${o.ice.map((x) => text(x, lang)).map(esc).join(' · ')}` : '',
    o.size.length ? `${t.size}: ${o.size.map((x) => text(x, lang)).map(esc).join(' · ')}` : '',
  ].filter(Boolean);
  const legend = legendParts.length ? `<p class="legend"><b>${t.yourWay}</b> ${legendParts.join('; ')}.</p>` : '';
  const cats = d.menu.categories.filter((c) => c.items.length);
  const side = cats.length > 1 ? `<nav class="side" aria-label="${t.menuGroups}">${cats.map((c) => `<a href="#${esc(c.id)}">${tx({ vi: c.vi, en: c.en }, lang)}</a>`).join('')}</nav>` : '';
  const body = cats
    .map((c) => {
      const id = `${esc(c.id)}-h`;
      const other = lang === 'vi' ? c.en : c.vi;
      const main = text({ vi: c.vi, en: c.en }, lang);
      return `<section class="cat" id="${esc(c.id)}" aria-labelledby="${id}"><h2 id="${id}">${tx({ vi: c.vi, en: c.en }, lang)}${filled(other) && other !== main ? ` <span class="alt-t" lang="${lang === 'vi' ? 'en' : 'vi'}">${esc(other)}</span>` : ''}</h2>
<ul class="rows">${c.items.map((it) => `<li class="row" data-item>${plate(d, it, lang, 40)}<div class="nmw">${names(it, lang)}${tx(it.desc, lang, 'span', 'desc')}</div>${priceHtml(it, lang)}</li>`).join('')}</ul></section>`;
    })
    .join('\n');
  const tops = d.known.toppings
    ? `<section class="tops" aria-labelledby="tops-h"><h2 id="tops-h">${t.toppings}</h2><ul>${d.menu.toppings.map((x) => `<li>${names(x, lang)}${formatPrice(x.price) ? ` <span class="amt">+${formatPrice(x.price)}</span>` : ''}</li>`).join('')}</ul></section>`
    : '';
  return `${pageHead(t.menuTitle, tx(d.menu.note, lang, 'p', 'sub note'))}<div class="w">${legend}<div class="menu-l${side ? '' : ' one'}">${side}<div>${body}${tops}</div></div></div>`;
}

// ---------- find us ----------
function find(d, lang) {
  const t = S[lang];
  const k = d.known;
  const head = pageHead(t.findTitle, `<p class="sub">${t.findLead}</p>`);
  if (!k.find) return `${head}<div class="w find-soon">${soon(lang, t.soon.place)}</div>`;
  const buttons = [directions(d, lang, 'btn p', t.mapsButton), ...contactButtons(d.shop, lang, { facebook: true })].filter(Boolean);
  const pic = k.maps ? mapLink(d, lang) : `<div class="find-art" aria-hidden="true">${art(lang, 'lockup-stacked', 240, 274)}</div>`;
  return `${head}<div class="w find">
  ${pic}
  <div class="card">${k.hours ? hoursStatus(lang) : ''}${facts(d, lang, { more: true })}${buttons.length ? `<div class="btns">${buttons.join('')}</div>` : ''}</div>
</div>`;
}

const RENDER = { home, menu, find };

/** Every page to build: { key, lang, file, title, description, render }. */
export const PAGE_LIST = PAGES.flatMap((p) =>
  ['vi', 'en'].map((lang) => ({
    key: p.key,
    lang,
    file: p[lang],
    title: p.key === 'home' ? `Oola · ${TAGLINE[lang]} · ${KICKER[lang]}` : `${S[lang].nav[p.key]} · Oola`,
    description: S[lang].descriptions[p.key],
    render: (d) => RENDER[p.key](d, lang),
  })),
);

/** 404: Vietnamese with an English line, links that work from any depth thanks to <base>. */
export function notFound() {
  const vi = S.vi;
  const en = S.en;
  return `<div class="w nf">
  <img src="assets/art/mark.svg" width="120" height="120" alt="">
  <h1>${vi.notFoundTitle}</h1>
  <p>${vi.notFoundBody}</p>
  <p class="en" lang="en">${en.notFoundTitle}. ${en.notFoundBody}</p>
  <div class="cta"><a class="btn p" href="index.html">${vi.nav.home}</a><a class="btn o" href="en/index.html" lang="en">English</a></div>
</div>`;
}
