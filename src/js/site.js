// The site's only behaviour: the dish of the day in the capital O of the big logo (the button under it, or a press on the O,
// shows another dish), the "open now" line (only once the shop has given its hours) and the skip link of the 404 page.
// Nothing is asked for but the site's own drawings; no storage, no tracker. Everything still shows without it.
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  var DAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  var DAY_NAMES = {
    vi: ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  };

  /** The shop's clock (Asia/Ho_Chi_Minh, whatever the visitor's time zone): { day: 0..6, min: minutes since midnight }. */
  function vnClock(date) {
    var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
    var p = {};
    for (var i = 0; i < parts.length; i++) p[parts[i].type] = parts[i].value;
    return { day: DAYS[p.weekday], min: (Number(p.hour) % 24) * 60 + Number(p.minute) };
  }
  function toMin(s) {
    var m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(s));
    return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
  }

  /**
   * Open or closed at `date` for rows [{ days, open, close }]; a row whose close is not after its open runs past
   * midnight. Returns { open: true, until } or { open: false, at, day } (day null = later today), or null.
   */
  function openState(rows, date) {
    if (!rows || !rows.length) return null;
    var now = vnClock(date);
    var D = now.day;
    var M = now.min;
    var yesterday = (D + 6) % 7;
    var i, r, o, c;
    for (i = 0; i < rows.length; i++) {
      r = rows[i];
      o = toMin(r.open);
      c = toMin(r.close);
      if (c <= o && r.days.indexOf(yesterday) !== -1 && M < c) return { open: true, until: r.close };
    }
    for (i = 0; i < rows.length; i++) {
      r = rows[i];
      if (r.days.indexOf(D) === -1) continue;
      o = toMin(r.open);
      c = toMin(r.close);
      if (c > o ? M >= o && M < c : M >= o) return { open: true, until: r.close };
    }
    for (var k = 0; k < 8; k++) {
      var day = (D + k) % 7;
      var best = null;
      for (i = 0; i < rows.length; i++) {
        r = rows[i];
        o = toMin(r.open);
        if (r.days.indexOf(day) === -1 || (k === 0 && o <= M)) continue;
        if (best === null || o < toMin(best)) best = r.open;
      }
      if (best !== null) return { open: false, at: best, day: k === 0 ? null : day };
    }
    return null;
  }
  window.OOLA = { vnClock: vnClock, toMin: toMin, openState: openState };

  function json(id) {
    var src = document.getElementById(id);
    try {
      return src ? JSON.parse(src.textContent) : null;
    } catch (e) {
      return null;
    }
  }

  function showStatus() {
    var els = document.querySelectorAll('[data-hours-status]');
    var s = els.length ? openState(json('hours-data'), new Date()) : null;
    if (!s) return;
    var lang = document.documentElement.lang === 'en' ? 'en' : 'vi';
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      el.querySelector('[data-text]').textContent = s.open
        ? el.getAttribute('data-open-until') + ' ' + s.until
        : el.getAttribute('data-closed-opens') + ' ' + s.at + (s.day === null ? '' : ', ' + DAY_NAMES[lang][s.day]);
      el.classList.toggle('is-closed', !s.open);
      el.hidden = false;
    }
  }

  function setWords(el, words, lang) {
    if (!el) return;
    el.textContent = words || '';
    if (lang) el.setAttribute('lang', lang);
    else el.removeAttribute('lang');
  }

  function dishOfDay() {
    var box = document.querySelector('[data-dish-of-day]');
    var words = document.querySelector('[data-dish-words]');
    var change = document.querySelector('[data-dish-change]');
    var dishes = json('dish-data');
    if (!box || !words || !change || !dishes || dishes.length < 2) return;
    var core = box.querySelector('.ruot');
    var link = words.querySelector('[data-dish-link]');
    var said = document.createElement('p');
    said.className = 'sr-only';
    said.setAttribute('aria-live', 'polite');
    words.parentNode.insertBefore(said, words.nextSibling);
    var showing = -1;
    function show(index) {
      var dish = dishes[index];
      showing = index;
      if (core.getAttribute('src') !== dish.core) core.src = dish.core;
      link.href = dish.href;
      setWords(link, dish.name, dish.nameLang);
      setWords(words.querySelector('[data-dish-other]'), dish.other, 'vi');
      setWords(words.querySelector('[data-dish-price]'), dish.price);
      setWords(words.querySelector('[data-dish-made]'), dish.made, dish.madeLang);
      return dish;
    }
    function keepFocusWhereItIs(e) {
      e.preventDefault();
    }
    function showAnother() {
      var dish = show(OOLA_DISH.anotherDishIndex(showing, dishes.length, Math.random()));
      core.classList.remove('moi-vao');
      void core.offsetWidth; // so the small turn starts again
      core.classList.add('moi-vao');
      said.textContent = [dish.name, dish.price].filter(Boolean).join(', ');
    }
    show(OOLA_DISH.dishOfDayIndex(Date.now(), dishes.length));
    change.appendChild(change.querySelector('template').content.cloneNode(true));
    var button = change.querySelector('button');
    button.addEventListener('click', function () {
      button.focus({ preventScroll: true });
      showAnother();
    });
    var letterO = document.createElement('span');
    letterO.className = 'cham-o';
    letterO.setAttribute('aria-hidden', 'true');
    letterO.addEventListener('mousedown', keepFocusWhereItIs);
    letterO.addEventListener('click', showAnother);
    box.appendChild(letterO);
  }

  /**
   * The skip link on 404.html. That page carries <base href> (its links must work from any depth), and with a base
   * "#main" means the home page's content, not this page's. So there the focus moves here instead of following the
   * link. Every other page has no <base> and keeps the plain link.
   */
  function skipLink() {
    var link = document.querySelector('a.skip');
    var main = document.getElementById('main');
    if (!link || !main || !document.querySelector('base')) return;
    link.addEventListener('click', function (e) {
      e.preventDefault();
      main.focus();
      main.scrollIntoView();
    });
  }

  function start() {
    dishOfDay();
    showStatus();
    skipLink();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
