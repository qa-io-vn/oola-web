// Pan and the map that turns over: Việt Nam and Ecopark, five seconds each, while the card is on the screen. The guest can
// choose a side (the map then stays on it) or stop the turning. A device that asks for less motion gets a still map.
// Without this script the side with Việt Nam shows and there are no buttons.
(function () {
  'use strict';
  var block = document.querySelector('[data-pan]');
  if (!block) return;
  var EACH_SIDE = 5000; // the line that runs in the pressed button (pan.css) takes as long
  var card = block.querySelector('.pan-the');
  var row = block.querySelector('.pan-nut');
  var sides = Array.prototype.slice.call(row.querySelectorAll('[data-mat]'));
  var pause = row.querySelector('.pan-dung');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var stopped = calm.matches;
  var onScreen = !('IntersectionObserver' in window);
  var turning = false;
  var timer = 0;

  function show(side) {
    block.classList.toggle('is-ep', side === 'ep');
    sides.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-mat') === side));
    });
  }
  function turn() {
    block.classList.add('is-lat');
    show(block.classList.contains('is-ep') ? 'vn' : 'ep');
    timer = window.setTimeout(turn, EACH_SIDE);
  }
  function update() {
    // a link on the card that has the focus must not turn away from under it
    var go = !stopped && onScreen && !document.hidden && !card.contains(document.activeElement);
    if (go === turning) return;
    turning = go;
    window.clearTimeout(timer);
    if (go) timer = window.setTimeout(turn, EACH_SIDE);
    block.classList.toggle('is-chay', go);
  }
  function stop(yes) {
    stopped = yes;
    block.classList.toggle('is-dung', yes);
    pause.setAttribute('aria-label', pause.getAttribute(yes ? 'data-chay' : 'data-dung'));
    update();
  }

  sides.forEach(function (b) {
    b.addEventListener('click', function () {
      var side = b.getAttribute('data-mat');
      if ((side === 'ep') !== block.classList.contains('is-ep')) block.classList.add('is-lat');
      stop(true);
      show(side);
    });
  });
  pause.addEventListener('click', function () {
    stop(!stopped);
  });
  card.addEventListener('focusin', update);
  card.addEventListener('focusout', function () {
    window.setTimeout(update, 0); // the focus has not arrived at its new place yet
  });
  document.addEventListener('visibilitychange', update);
  calm.addEventListener('change', function () {
    if (calm.matches) stop(true);
  });
  if (!onScreen) {
    new IntersectionObserver(function (entries) {
      var seen = entries[entries.length - 1];
      // a card taller than a low window never shows 0.4 of itself: there it is enough that it fills most of the window
      onScreen = seen.intersectionRatio >= 0.4 || seen.intersectionRect.height >= 0.6 * window.innerHeight;
      update();
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4] }).observe(card);
  }
  stop(stopped);
  row.hidden = false;
})();
