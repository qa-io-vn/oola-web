// The site's only behaviour: a tap on a ring of the big name puts another drink into it, the "open now" line (only once
// the shop has given its hours) and the skip link of the 404 page. Nothing is asked for but the site's own drawings; no
// storage, no tracker. Everything still shows without it.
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

  /** The rings of the big name: a button over each; a tap shows the next drink and says its name and price. */
  function rings() {
    var box = document.querySelector('[data-rings]');
    var line = document.querySelector('[data-ring-text]');
    var list = json('ring-data');
    if (!box || !line || !list || list.length < 3) return;
    var labels = box.getAttribute('data-labels').split('|');
    var cores = box.querySelectorAll('.ruot');
    var at = [0, 1];
    var next = 2;
    function add(n) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'xoay x' + (n + 1);
      b.setAttribute('aria-label', labels[n]);
      b.addEventListener('click', function () {
        if (next === at[1 - n]) next = (next + 1) % list.length;
        at[n] = next;
        next = (next + 1) % list.length;
        var img = cores[n];
        img.src = list[at[n]].src;
        img.classList.remove('moi-vao');
        void img.offsetWidth; // so the small turn starts again
        img.classList.add('moi-vao');
        line.textContent = list[at[n]].text;
      });
      box.appendChild(b);
    }
    add(0);
    add(1);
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
    rings();
    showStatus();
    skipLink();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
