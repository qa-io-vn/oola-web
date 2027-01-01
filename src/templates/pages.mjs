// The home page, the menu and the 404 (each page in Vietnamese and English). Every part opens with a guest's call in
// handwriting and the shop's answer in one leaf-shaped tile; drinks stand on a shelf line. A block whose facts are not
// in data/*.json is left out completely, so nothing looks missing. No order button, no cart, no payment code: the shop
// takes no orders on the web.
import { esc, href, filled, text, textLang, tx, formatPrice, phoneDigits, nbsp, addressText, shortAddress, wholeWeekHours, midSentence, allItems, onShelf, newDishes, addOns, samePrice, dishesWithoutToppings, dishOfDayChoices, dishShownWithoutScript, answerRows, columns, dishId, safeJson, asset, PAGES } from './lib.mjs';
import { art, artSize, ring, standing, directions, ext, lineOf, shopName } from './layout.mjs';
import { icon } from './icons.mjs';
import { panAndTheMap } from './pan.mjs';
import { S, TAGLINE } from './strings.mjs';

/** The name in the page's language, the other name under it. */
function names(it, lang, { tag = 'b', other = true } = {}) {
  const main = filled(it[lang]) ? it[lang] : it.vi;
  const mainLang = filled(it[lang]) ? lang : 'vi';
  const o = lang === 'vi' ? 'en' : 'vi';
  const second = other && filled(it[o]) && it[o] !== main ? `<small class="en" lang="${o}">${esc(it[o])}</small>` : '';
  return { main: `<${tag} class="ten"${mainLang !== lang ? ` lang="${mainLang}"` : ''}>${esc(main)}</${tag}>`, second, text: main, lang: mainLang, otherText: second ? it[o] : '' };
}
/** "Mới": a label in the shape of the tag. "Nên thử": the shop's own star. */
const newMark = (lang) => `<span class="nhan-giot">${S[lang].isNew}</span>`;
const starMark = (lang) => `<span class="sao">${icon('star', 'bt-sao')}<span class="sr-only">${S[lang].star}</span></span>`;
/** U+202F, a narrow space that never breaks, keeps the star on the line of the last word. */
const marks = (it, lang) => `${it.star ? ` ${starMark(lang)}` : ''}${it.new ? ` ${newMark(lang)}` : ''}`;

const answerWords = (answer) => answerRows(answer).map((row) => `<span class="dap-hang">${row.map((piece) => `<span class="dap-khuc">${esc(piece)}</span>`).join(' ')}</span>`).join(' ');
const TILE_TONES = ['o-dem', 'o-dong', 'o-den'];
const callAndAnswer = (call, answer, id, { tone = '' } = {}) => `<div class="goi-dap"><p class="goi">${esc(call)}</p><h2 class="dap${tone ? ` ${tone}` : ''}" id="${id}">${answerWords(answer)}</h2></div>`;
const sentencesOf = (words) => String(words).split(/(?<=[.!?…])\s+/);
const callKeptWholeBySentence = (call) => (sentencesOf(call).length > 1 ? sentencesOf(call).map((sentence) => `<span class="cau">${esc(sentence)}</span>`).join(' ') : esc(call));
const firstCallAndAnswer = (call, answer, id) => `<h1 class="goi-dap" id="${id}"><span class="goi">${callKeptWholeBySentence(call)}</span> <span class="dap">${answer}</span></h1>`;
const menuLink = (lang, dish) => `${href('menu', lang)}#${dishId(dish)}`;
const ENOUGH_TO_COUNT = 2;
const seeWholeMenu = (t, dishes) => (dishes >= ENOUGH_TO_COUNT ? t.seeAll(dishes) : t.seeMenu);
const menuAnswer = (t, dishes) => (dishes >= ENOUGH_TO_COUNT ? t.menuAnswer(dishes) : t.menuAnswerUncounted);
const otherNameOnEnglishPage = (lang) => lang === 'en';

// ---------- home ----------
function hero(d, lang) {
  const t = S[lang];
  const k = d.known;
  const { shop } = d;
  const wholeWeek = wholeWeekHours(shop);
  const sentence = (words, source) => (words ? `<span class="cau"${source && textLang(source, lang) !== lang ? ` lang="${textLang(source, lang)}"` : ''}>${esc(words)}</span>` : '');
  const lead = [
    sentence(lineOf(d, lang), shop.line),
    k.address ? sentence(`${shortAddress(shop, lang)}.`, shop.address) : '',
    wholeWeek ? sentence(t.heroOpenWholeWeek(wholeWeek.open, wholeWeek.close, midSentence(wholeWeek[lang], lang))) : '',
  ].filter(Boolean);
  const buttons = [
    k.menu ? `<a class="nut" href="${href('menu', lang)}">${t.seeMenu}</a>` : '',
    k.maps ? directions(d, lang, 'nut phu') : k.fresh ? `<a class="nut phu" href="#mon-moi">${t.fresh}</a>` : '',
  ].filter(Boolean);
  const scene = artSize('mat-tien');
  return `<section class="mo-dau nen-sua" aria-labelledby="reo">
  <div class="loi">${firstCallAndAnswer(t.heroCall, esc(TAGLINE[lang].join(' ')), 'reo')}
  ${lead.length ? `<p class="than">${lead.join(' ')}</p>` : ''}${buttons.length ? `<p class="nuts">${buttons.join('')}</p>` : ''}</div>
  <div class="canh">${art(lang, 'mat-tien', scene.w, scene.h, { cls: 'mat-tien', alt: t.heroAlt(shopName(d, lang)), lazy: false, largestPaint: true })}</div>
</section>`;
}

function dishToShow(dish, lang) {
  const n = names(dish, lang, { other: otherNameOnEnglishPage(lang) });
  const made = text(dish.desc, lang);
  return {
    core: asset(lang, `art/ruot-${dish.core}.svg`),
    href: menuLink(lang, dish),
    name: n.text,
    ...(n.lang !== lang ? { nameLang: n.lang } : {}),
    ...(n.otherText ? { other: n.otherText } : {}),
    price: formatPrice(dish.price),
    made,
    ...(made && textLang(dish.desc, lang) !== lang ? { madeLang: textLang(dish.desc, lang) } : {}),
  };
}

function dishOfDay(d, lang) {
  const t = S[lang];
  const choices = dishOfDayChoices(d.menu);
  const chosen = dishShownWithoutScript(choices);
  const shown = dishToShow(chosen, lang);
  const canChange = choices.length > 1;
  const langOf = (code) => (code ? ` lang="${code}"` : '');
  return `<section class="mon-ngay nen-trang" id="mon-cua-ngay" aria-labelledby="mon-ngay-t"><div class="hop">
  ${callAndAnswer(t.dishCall, t.dishAnswer, 'mon-ngay-t')}
  <div class="oola-lon"${canChange ? ' data-dish-of-day' : ''}>${art(lang, `ruot-${chosen.core}`, 100, 100, { cls: 'ruot' })}${art(lang, 'ten-oola', 1134, 412, { cls: 'net', alt: t.bigNameAlt })}</div>
  <div class="mon-chon" data-dish-words><p class="ten-mon"><a href="${shown.href}" data-dish-link${langOf(shown.nameLang)}>${esc(shown.name)}</a></p>${otherNameOnEnglishPage(lang) ? `<p class="en" lang="vi" data-dish-other>${esc(shown.other ?? '')}</p>` : ''}<p class="gia" data-dish-price>${shown.price}</p><p class="nho" data-dish-made${langOf(shown.madeLang)}>${esc(shown.made)}</p></div>
  ${canChange ? `<p class="nuts" data-dish-change><template><button class="nut doi-mon" type="button">${icon('again')}${t.dishButton}</button></template></p><script type="application/json" id="dish-data">${safeJson(choices.map((dish) => dishToShow(dish, lang)))}</script>` : ''}
</div></section>`;
}

/** The shelf: up to five drawn cups, each standing on its line beside its ring core and leading to its place on the menu. */
function shelf(d, lang) {
  const t = S[lang];
  return `<section class="ke nen-sua" aria-labelledby="ke-t"><div class="hop">${callAndAnswer(t.shelfCall, t.shelfAnswer, 'ke-t')}
  <ul class="ke-hang">${onShelf(d.menu).map((it) => {
    const n = names(it, lang, { tag: 'span' });
    return `<li><a class="mon-dung" href="${menuLink(lang, it)}">${standing(lang, it)}${n.main}${formatPrice(it.price) ? `<b class="gia">${formatPrice(it.price)}</b>` : ''}</a></li>`;
  }).join('')}</ul>
  <p class="nuts"><a class="nut phu" href="${href('menu', lang)}">${seeWholeMenu(t, dishesWithoutToppings(d.menu))}</a></p>
</div></section>`;
}

/** The new dishes on the sand band: the cup (or the core alone) on a shelf line, the tag, the name, what is in it, the price. */
function fresh(d, lang) {
  const t = S[lang];
  return `<section class="moira nen-cat" id="mon-moi" aria-labelledby="moi-t"><div class="hop">${callAndAnswer(t.freshCall, t.freshAnswer, 'moi-t', { tone: 'o-dem' })}
  <ul class="ba">${newDishes(d.menu).map((it) => {
    const n = names(it, lang, { tag: 'h3', other: otherNameOnEnglishPage(lang) });
    return `<li><a class="mon-dung" href="${menuLink(lang, it)}">${standing(lang, it)}<div class="chu">${newMark(lang)}${n.main}${n.second}${tx(it.desc, lang, 'p', 'nho')}${formatPrice(it.price) ? `<b class="gia">${formatPrice(it.price)}</b>` : ''}</div></a></li>`;
  }).join('')}</ul>
</div></section>`;
}

/** The sugar levels: only once the shop has given them. A pearl core marks the middle one. */
function sweet(d, lang) {
  const t = S[lang];
  const levels = d.menu.options.sugar;
  const mid = levels[Math.floor(levels.length / 2)];
  return `<section class="ngot nen-trang" aria-labelledby="ngot-t"><div class="hop">${callAndAnswer(t.sweetCall, t.sweetAnswer(levels.length), 'ngot-t')}
  <ul class="nam">${levels.map((x) => `<li><span class="tron">${x === mid && levels.length > 2 ? art(lang, 'ruot-tran-chau', 100, 100, { alt: String(x) }) : x}</span>${t.sweetWords[x] ? `<p>${t.sweetWords[x]}</p>` : ''}</li>`).join('')}</ul>
</div></section>`;
}

const TOPPING_TONES = ['o-dem', 'o-den', 'o-dong', 'o-den', 'o-dong', 'o-dem'];
const PEARL_CUP = 'tran-chau';
const FAVOURITE_SECOND_CUP = 'o-long-sen-vang';
function secondCupBesideToppings(menu) {
  const shelfCups = onShelf(menu).map((it) => it.cup).filter((cup) => cup !== PEARL_CUP);
  return shelfCups.includes(FAVOURITE_SECOND_CUP) ? FAVOURITE_SECOND_CUP : shelfCups[0] ?? FAVOURITE_SECOND_CUP;
}

function toppings(d, lang) {
  const t = S[lang];
  const { items } = addOns(d.menu);
  const same = samePrice(items);
  return `<section class="them nen-sua" id="topping" aria-labelledby="them-t"><div class="hop hai-cot">
  <div>${callAndAnswer(t.toppingCall, same ? t.toppingSame(formatPrice(same)) : t.toppingAnswer, 'them-t')}
  <ul class="la-o">${items.map((it, i) => { const n = names(it, lang, { tag: 'span', other: otherNameOnEnglishPage(lang) }); return `<li class="o-la ${TOPPING_TONES[i % TOPPING_TONES.length]}">${ring(lang, it.core)}<span class="chu">${n.main}${n.second}${!same && it.price ? `<b class="gia">+${formatPrice(it.price)}</b>` : ''}</span></li>`; }).join('')}</ul></div>
  <div class="hai-ly" aria-hidden="true">${art(lang, `ly-${PEARL_CUP}`, 300, 520, { cls: 'ly' })}${art(lang, `ly-${secondCupBesideToppings(d.menu)}`, 300, 520, { cls: 'ly' })}${same ? `<span class="the-gia">+${formatPrice(same)}</span>` : ''}</div>
</div></section>`;
}

function tray(lang) {
  const t = S[lang];
  return `<section class="khay nen-trang" id="hai-ly" aria-labelledby="khay-t"><div class="hop hai-cot"><div>${callAndAnswer(t.trayCall, t.trayAnswer, 'khay-t')}<p class="than">${t.trayText}</p></div><div class="tranh">${art(lang, 'khay-quai', 464, 508, { alt: t.trayAlt })}</div></div></section>`;
}

/** Pan, who owns the shop, and the map that turns over: only while data/shop.json says "pan": true. */
function owner(lang) {
  const t = S[lang];
  return panAndTheMap(lang, { heading: callAndAnswer(t.panCall, t.panAnswer, 'chu-quan-t'), headingId: 'chu-quan-t' });
}

/** Where the shop is: the answer names the area once it is known; each further fact brings its own line. */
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
    k.facebook ? row('rings', ext(shop.facebook, t.facebook, '', lang)) : '',
    k.parking ? row('ride', tx(shop.parking, lang)) : '',
    k.seating ? row('seat', tx(shop.seating, lang)) : '',
  ].filter(Boolean);
  const answer = k.area ? t.areaTitle(text(shop.area, lang)) : t.placeAnswer;
  const status = k.hours ? `<p class="status" data-hours-status data-open-until="${t.openUntil}" data-closed-opens="${t.closedOpens}" hidden><span class="dot" aria-hidden="true"></span><span data-text></span></p>` : '';
  const button = k.maps ? directions(d, lang, 'nut') : k.menu ? `<a class="nut" href="${href('menu', lang)}">${t.seeMenu}</a>` : '';
  const pin = artSize('dia-diem');
  return `<section class="quan nen-cat" id="quan" aria-labelledby="quan-t"><div class="hop hai-cot">
  <div>${callAndAnswer(t.placeCall, answer, 'quan-t')}${status}
  ${rows.length ? `<ul class="ds">${rows.join('')}</ul>` : k.line ? `<p class="than">${esc(lineOf(d, lang))}</p>` : ''}
  ${button ? `<p class="nuts">${button}</p>` : ''}</div>
  ${art(lang, 'dia-diem', pin.w, pin.h, { cls: 'ban-do' })}
</div></section>`;
}

function home(d, lang) {
  const k = d.known;
  return [
    hero(d, lang),
    k.dishOfDay ? dishOfDay(d, lang) : '',
    k.shelf ? shelf(d, lang) : '',
    k.fresh ? fresh(d, lang) : '',
    k.sugar ? sweet(d, lang) : '',
    k.toppings ? toppings(d, lang) : '',
    k.tray ? tray(lang) : '',
    k.pan ? owner(lang) : '',
    k.visit ? place(d, lang) : '',
  ].filter(Boolean).join('\n');
}

// ---------- menu ----------
/** Five rings in a row, the filled ones up to the level: the sugar and ice scale of the brand book. */
const levels = (label, list) => `<li><span class="nhan">${label}</span><span class="muc">${list.map((x) => `<span>${x}%</span>`).join('')}</span></li>`;

function group(d, c, tone, lang) {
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
  return `<section class="n${sizes ? ' hai-co' : ''}" id="${esc(c.id)}" aria-labelledby="${esc(c.id)}-t"><div class="dau-nhom"><h2 class="nhom ${tone}" id="${esc(c.id)}-t"${lang === 'en' && !filled(c.en) ? ' lang="vi"' : ''}>${esc(title)}</h2>${sub ? `<p class="en">${sub}</p>` : other && title.toLowerCase() !== String(lang === 'vi' ? c.en : c.vi).toLowerCase() ? `<p class="en" lang="${lang === 'vi' ? 'en' : 'vi'}">${esc(lang === 'vi' ? c.en : c.vi)}</p>` : ''}</div>
${sizes ? `<p class="dau-gia" aria-hidden="true">${sizes.map((s) => tx(s, lang)).join('')}</p>` : ''}<ul>${rows.join('\n')}</ul></section>`;
}

function menu(d, lang) {
  const t = S[lang];
  const k = d.known;
  if (!k.menu) return `<section class="dautd nen-sua"><div class="hop"><h1 class="goi">${esc(t.menuCall)}</h1><p class="than">${t.soonMenu}</p></div></section>`;
  const cats = d.menu.categories.filter((c) => c.items.length);
  const sides = columns(cats);
  const o = d.menu.options;
  const legend = [k.star ? `<li>${icon('star', 'bt-sao')} ${t.star}</li>` : '', allItems(d.menu).some((i) => i.new) ? `<li><span class="nhan-giot" aria-hidden="true">${t.isNew}</span> ${t.fresh}</li>` : ''].filter(Boolean).join('');
  const side = (name) => { const groups = cats.map((c, i) => (sides[i] === name ? group(d, c, TILE_TONES[i % TILE_TONES.length], lang) : '')).filter(Boolean); return groups.length ? `<div class="ben">\n${groups.join('\n')}\n</div>` : ''; };
  const chips = cats.length > 1 ? `<nav class="chips" aria-label="${t.menuGroups}">${cats.map((c) => `<a class="nut phu" href="#${esc(c.id)}">${tx(c, lang)}</a>`).join('')}</nav>` : '';
  return `<section class="dautd nen-sua"><div class="hop">${firstCallAndAnswer(t.menuCall, answerWords(menuAnswer(t, dishesWithoutToppings(d.menu))), 'thuc-don-t')}${legend ? `<ul class="chu-giai">${legend}</ul>` : ''}${chips}</div></section>
<div class="td nen-trang"><div class="hop cot">
${['l', 'r'].map(side).filter(Boolean).join('\n')}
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
