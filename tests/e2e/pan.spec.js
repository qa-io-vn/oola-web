// Pan and the map that turns over. ISTQB: state transitions (turning, stopped, a side chosen, off the screen, hidden tab,
// the focus on the card), boundary values of the five seconds and of the window (the layout changes at 352, 768 and 1100 px,
// and with the text at 200% at 800 px), a decision table (script or none, less motion or not) and both languages.
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, FILLED, isPhone, settled, shopTime } from './fixtures.js';

const HOMES = [
  { file: 'index.html', vietnam: 'Việt Nam', stop: 'Dừng lật bản đồ', go: 'Cho bản đồ tự lật', maps: { vn: /^Bản đồ Việt Nam/, ep: /^Bản đồ khu có ba quán trong Ecopark: phía nam công viên hồ Thiên Nga, giữa West Bay và trường Edison$/ }, pan: /^Pan, cô chủ nhỏ/ },
  { file: 'en/index.html', vietnam: 'Vietnam', stop: 'Stop turning the map', go: 'Let the map turn by itself', maps: { vn: /^Map of Vietnam/, ep: /^Map of the part of Ecopark with the three shops: south of Swan Lake park, between West Bay and Edison School$/ }, pan: /^Pan, the little owner/ },
];
const part = (page) => page.locator('#chu-quan');
const sideShown = (page) => part(page).evaluate((e) => (e.classList.contains('is-ep') ? 'ep' : 'vn'));
const isTurning = (page) => part(page).evaluate((e) => e.classList.contains('is-chay'));
const licence = (page) => part(page).getByRole('link', { name: /OpenStreetMap/ });
/** The card in the middle of the window, and the page knows it. */
const toTheCard = async (page) => {
  await page.locator('.pan-the').evaluate((card) => card.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect.poll(() => isTurning(page)).toBe(true);
};
/** Looks after every five seconds, for twenty: after an even number of turns the card would be back on its side. */
const stays = async (page, side, why) => {
  for (let turn = 1; turn <= 4; turn++) {
    await page.clock.runFor(5_000);
    expect(await sideShown(page), `${why}, after ${turn * 5} s`).toBe(side);
  }
};
const awayFromTheCard = async (page) => {
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(() => isTurning(page)).toBe(false);
};

test.describe('the turning, by a clock that stands still until the test moves it', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: shopTime('10:00') });
    await page.clock.pauseAt(shopTime('10:01'));
    await page.goto('index.html');
  });

  test('five seconds a side, and only while the card is on the screen', async ({ page, problems }) => {
    const pressed = page.locator('.pan-nut [aria-pressed="true"]');
    await stays(page, 'vn', 'nobody has seen the card yet');
    await toTheCard(page);
    await page.clock.runFor(4_999);
    expect(await sideShown(page)).toBe('vn');
    await page.clock.runFor(1);
    expect(await sideShown(page)).toBe('ep');
    await expect(pressed).toHaveText('Ecopark');
    await page.clock.runFor(4_999);
    expect(await sideShown(page)).toBe('ep');
    await page.clock.runFor(1);
    expect(await sideShown(page)).toBe('vn');
    await expect(pressed).toHaveText('Việt Nam');
    await page.clock.runFor(3_000);
    await awayFromTheCard(page);
    await stays(page, 'vn', 'off the screen it waits');
    await toTheCard(page);
    await page.clock.runFor(4_999);
    expect(await sideShown(page), 'and comes back to a whole five seconds').toBe('vn');
    await page.clock.runFor(1);
    expect(await sideShown(page)).toBe('ep');
    expect(problems).toEqual([]);
  });

  test('a side that the guest chooses stays, the one that shows too; the button then lets the map turn again, and stops it again', async ({ page }) => {
    const pause = page.locator('.pan-dung');
    await toTheCard(page);
    await expect(pause).toHaveAccessibleName('Dừng lật bản đồ');
    for (const [name, side, other] of [['Ecopark', 'ep', 'vn'], ['Việt Nam', 'vn', 'ep']]) {
      for (const press of ['the side turned away', 'the side that shows']) {
        await part(page).getByRole('button', { name, exact: true }).click();
        expect(await sideShown(page), `${name}, ${press}`).toBe(side);
        await expect(pause).toHaveAccessibleName('Cho bản đồ tự lật');
        await stays(page, side, `${name}, ${press}`);
      }
      await pause.click();
      await expect(pause).toHaveAccessibleName('Dừng lật bản đồ');
      await page.clock.runFor(4_999);
      expect(await sideShown(page), name).toBe(side);
      await page.clock.runFor(1);
      expect(await sideShown(page), name).toBe(other);
      await pause.click();
      await stays(page, other, `${name}, stopped`);
    }
  });

  test('a hidden tab waits; seen again, the map goes on after a whole five seconds', async ({ page }) => {
    const tab = (hidden) => page.evaluate((h) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
    await toTheCard(page);
    await page.clock.runFor(4_000);
    await tab(true);
    await stays(page, 'vn', 'nobody looks at the tab');
    await tab(false);
    await page.clock.runFor(4_999);
    expect(await sideShown(page)).toBe('vn');
    await page.clock.runFor(1);
    expect(await sideShown(page)).toBe('ep');
  });

  test('while the link on the card has the focus the card does not turn from under it', async ({ page }) => {
    await toTheCard(page);
    await page.clock.runFor(5_000);
    await licence(page).focus();
    await stays(page, 'ep', 'the link has the focus');
    await expect(licence(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-mat="vn"]')).toBeFocused();
    await page.clock.runFor(4_999);
    expect(await sideShown(page)).toBe('ep');
    await page.clock.runFor(1);
    expect(await sideShown(page)).toBe('vn');
  });
});

test('a low window that never holds 0.4 of the enlarged card: the map turns while the card fills most of it', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await page.goto('index.html');
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  expect(await page.locator('.pan-the').evaluate((card) => innerHeight / card.offsetHeight)).toBeLessThan(0.45);
  await toTheCard(page);
  await awayFromTheCard(page);
  await page.setViewportSize({ width: 667, height: 320 });
  await toTheCard(page);
});

test('one turn, moment by moment: a side of the card always faces the guest, the one turned away goes, the dotted line is drawn anew each time', async ({ page }) => {
  await page.goto('index.html');
  await toTheCard(page); // the browser starts no transition on a part that it has not shown yet
  for (const [turn, side] of ['ep', 'vn', 'ep', 'vn'].entries()) {
    const seen = await part(page).evaluate((section, to) => {
      const shown = (name) => getComputedStyle(section.querySelector(`.pan-mat.${name}`)).visibility === 'visible';
      const lines = [...section.querySelectorAll('.pan-net')].find((layout) => getComputedStyle(layout).display !== 'none').querySelectorAll('mask path');
      const lineLeft = () => [...lines].map((line) => parseFloat(getComputedStyle(line).strokeDashoffset));
      section.querySelector(`[data-mat="${to}"]`).click();
      const lineAtTheStart = lineLeft(); // before the clock of any movement is touched
      const moves = section.getAnimations({ subtree: true });
      moves.forEach((move) => move.pause());
      const out = { faced: new Set(), empty: [], lineTooEarly: lineAtTheStart.some((left) => left < 1) ? ['at once'] : [] };
      for (let ms = 0; ms <= 1300; ms += 10) {
        moves.forEach((move) => { move.currentTime = ms; });
        const towardsTheGuest = new DOMMatrix(getComputedStyle(section.querySelector('.pan-lat')).transform).m11;
        const facing = towardsTheGuest > 0 ? 'vn' : 'ep';
        out.faced.add(facing);
        if (!shown(facing)) out.empty.push(ms);
        out.hidden = ['vn', 'ep'].filter((name) => !shown(name));
        out.lineLeft = lineLeft();
        if (ms <= 650 && out.lineLeft.some((left) => left < 1)) out.lineTooEarly.push(ms);
      }
      moves.forEach((move) => move.finish());
      return { ...out, faced: [...out.faced] };
    }, side);
    const at = `turn ${turn + 1}, to ${side}`;
    expect(seen.faced, at).toEqual(side === 'ep' ? ['vn', 'ep'] : ['ep', 'vn']);
    expect(seen.empty, `${at}: moments (ms) without a side`).toEqual([]);
    expect(seen.hidden, at).toEqual([side === 'ep' ? 'vn' : 'ep']);
    expect(seen.lineTooEarly, `${at}: moments (ms) with the line in the air`).toEqual([]);
    expect(seen.lineLeft, `${at}: the line is drawn to its end`).toEqual([0, 0]);
  }
});

test.describe('a device that asks for less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('the map stands still until the guest asks; nothing is animated', async ({ page }) => {
    await page.clock.install({ time: shopTime('10:00') });
    await page.clock.pauseAt(shopTime('10:01'));
    await page.goto('index.html');
    await page.locator('.pan-the').evaluate((card) => card.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(page.locator('.pan-dung')).toHaveAccessibleName('Cho bản đồ tự lật');
    await stays(page, 'vn', 'nobody asked for a turn');
    await page.locator('[data-mat="ep"]').click();
    expect(await sideShown(page)).toBe('ep');
    expect(await part(page).evaluate((e) => e.getAnimations({ subtree: true }).length)).toBe(0);
    expect(await page.locator('.pan-lat').evaluate((e) => parseFloat(getComputedStyle(e).transitionDuration))).toBe(0);
    await page.locator('.pan-dung').click();
    await page.clock.runFor(5_000);
    expect(await sideShown(page), 'asked for, it turns').toBe('vn');
    expect(await part(page).evaluate((e) => e.getAnimations({ subtree: true }).length)).toBe(0);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the map of Việt Nam shows; no buttons and no room kept for them', async ({ page }) => {
    for (const home of HOMES) {
      await page.goto(home.file);
      await expect(part(page).getByRole('img', { name: home.maps.vn })).toBeVisible();
      for (const name of ['Hoàng Sa', 'Trường Sa']) await expect(part(page).getByText(name)).toBeVisible();
      await expect(page.locator('.pan-mat.ep')).toBeHidden();
      expect(await page.locator('.pan-nut').boundingBox()).toBeNull();
    }
  });
});

test('the side turned away is out of reach for a screen reader and for the keyboard; the licence of the map opens safely from its own side; axe finds nothing on either side', async ({ page, problems }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const home of HOMES) {
    await page.goto(home.file);
    await settled(page);
    const [vietnam, ecopark] = [home.vietnam, 'Ecopark'].map((name) => part(page).getByRole('button', { name, exact: true }));
    const map = (side) => part(page).getByRole('img', { name: home.maps[side] });
    for (const [button, seen, away, links] of [[vietnam, 'vn', 'ep', 0], [ecopark, 'ep', 'vn', 1]]) {
      await button.click();
      await expect(map(seen)).toHaveCount(1);
      await expect(map(away)).toHaveCount(0);
      await expect(licence(page)).toHaveCount(links);
      await expect(part(page).getByRole('img', { name: home.pan }), 'one Pan, whatever her pose').toHaveCount(1);
      await page.locator('.pan-nut [data-mat="vn"]').focus();
      await page.keyboard.press('Shift+Tab');
      expect(await page.evaluate(() => document.activeElement.matches('.pan-nguon')), `${home.file}, ${seen}: the stop before the buttons`).toBe(links === 1);
      const { violations } = await new AxeBuilder({ page }).include('#chu-quan').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), `${home.file}, ${seen}`).toEqual([]);
    }
    await licence(page).focus();
    expect(await licence(page).evaluate((link) => getComputedStyle(link, '::before').outlineStyle), 'the ring of the focus runs around its ground').toBe('solid');
    await expect(licence(page)).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright');
    await expect(licence(page)).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(licence(page)).toHaveAttribute('target', '_blank');
    expect(await licence(page).evaluate((link) => { link.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = link.getBoundingClientRect(); return link.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }), 'a tap reaches it').toBe(true);
  }
  expect(problems).toEqual([]);
});

test('a phone never asks for the second pose of Pan; a wide window does', async ({ page }, testInfo) => {
  const asked = [];
  page.on('request', (r) => asked.push(r.url().split('/').pop()));
  await page.goto('index.html');
  await page.waitForLoadState('load');
  expect(asked.filter((f) => /^(pan-(len|phai)|ban-do|logo-[a-z]+\.webp)/.test(f)), 'nothing of the part before it is near').toEqual([]);
  await toTheCard(page);
  await page.locator('[data-mat="ep"]').click();
  await expect.poll(() => asked.filter((f) => f === 'ban-do-ecopark.svg').length).toBe(1);
  await expect.poll(() => asked.filter((f) => f.startsWith('pan-len-'))).toEqual(['pan-len-380.webp']);
  await page.waitForLoadState('networkidle');
  expect(asked.filter((f) => f.startsWith('pan-phai-'))).toEqual(isPhone(testInfo) ? [] : ['pan-phai-380.webp']);
});

/** Words of the part that leave the window or their card, are cut, lie on other words or under a picture; pins, legends and the ground
    of the licence line that are covered, if only by a corner; a dotted line that does not lead from the finger to the pin of this shop. */
const faults = (section) => {
  const out = [];
  const wide = document.documentElement.clientWidth;
  const card = section.querySelector('.pan-the').getBoundingClientRect();
  // Pan lets every press through; here she counts as a thing that covers, where she is drawn and not where her picture is empty
  section.querySelector('.pan-nguoi').style.pointerEvents = 'auto';
  const pan = [...section.querySelectorAll('.pan-nguoi img')].find((img) => img.getClientRects().length && getComputedStyle(img).opacity !== '0');
  const panAt = pan.getBoundingClientRect();
  const paper = new OffscreenCanvas(Math.ceil(panAt.width), Math.ceil(panAt.height)).getContext('2d', { willReadFrequently: true });
  paper.drawImage(pan, 0, 0, panAt.width, panAt.height);
  const coversAt = (x, y) => document.elementsFromPoint(x, y).find((e) => (e.closest('.pan-nguoi') ? e === pan && paper.getImageData(x - panAt.left, y - panAt.top, 1, 1).data[3] > 0 : e.tagName !== 'svg')); // nor does the empty corner of an svg box
  const lines = [];
  const walk = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode;
    const holder = node.parentElement;
    if (!node.textContent.trim() || holder.closest('.sr-only') || getComputedStyle(holder).visibility === 'hidden') continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) lines.push({ r, holder, words: node.textContent.trim().slice(0, 24) });
  }
  for (const { r, holder, words } of lines) {
    if (r.left < 0 || r.right > wide) out.push(`out of the window: ${words}`);
    if (holder.closest('.pan-mat') && (r.left < card.left + 3 || r.right > card.right - 3 || r.top < card.top + 3 || r.bottom > card.bottom - 3)) out.push(`out of the card: ${words}`);
    const box = holder.closest('.pan-cg, .pan-loi, button, em')?.getBoundingClientRect();
    if (box && (r.left < box.left + 2 || r.right > box.right - 2 || r.top < box.top - 1 || r.bottom > box.bottom + 1)) out.push(`out of its box: ${words}`);
    for (let x = r.left + 1; x < r.right; x += 6) {
      const top = coversAt(x, r.top + r.height / 2);
      if (!top || !(holder.contains(top) || top.contains(holder))) out.push(`"${words}" under ${top?.className || top?.tagName}`);
    }
  }
  for (const a of lines) for (const b of lines) {
    if (a === b || a.holder === b.holder) continue;
    if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > Math.min(a.r.height, b.r.height) * 0.35) out.push(`"${a.words}" on "${b.words}"`);
  }
  const hidden = (e) => getComputedStyle(e).visibility === 'hidden';
  const legend = [...section.querySelectorAll('.pan-cg')].find((e) => !hidden(e));
  const pins = [...section.querySelectorAll('.pan-ghim')].filter((e) => !hidden(e));
  const STEPS = 16;
  for (const [piece, whole, name] of [[legend, legend, 'the legend'], ...pins.map((pin) => [pin.querySelector('path'), pin, `the pin ${pin.className}`])]) {
    const r = piece.getBoundingClientRect();
    if (r.left < card.left || r.right > card.right || r.top < card.top || r.bottom > card.bottom) out.push(`${name} leaves the card`);
    for (let i = 0; i < STEPS; i++) for (let j = 0; j < STEPS; j++) {
      const [x, y] = [r.left + (r.width * (i + 0.5)) / STEPS, r.top + (r.height * (j + 0.5)) / STEPS];
      const top = document.elementsFromPoint(x, y).includes(piece) && coversAt(x, y);
      if (top && !whole.contains(top)) out.push(`${name} is under ${top.closest('[class]').getAttribute('class')}`);
    }
  }
  for (const pin of pins) {
    const r = pin.querySelector('img').getBoundingClientRect();
    if (!document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).includes(pin.querySelector('path'))) out.push(`the logo is not in the pin ${pin.className}`);
  }
  const licence = section.querySelector('.pan-nguon');
  if (!hidden(licence)) {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const press = licence.getBoundingClientRect();
    const style = getComputedStyle(licence, '::before');
    const [x, y, w, h] = ['left', 'top', 'width', 'height'].map((side) => parseFloat(style[side]));
    const ground = { left: press.left + x, right: press.left + x + w, top: press.top + y, bottom: press.top + y + h };
    const words = lines.find((line) => line.holder === licence).r;
    if (style.backgroundColor !== getComputedStyle(legend).backgroundColor || style.backgroundColor === getComputedStyle(licence).backgroundColor) out.push('the licence line has no small ground in the colour of the paper');
    const around = { left: words.left - ground.left, right: ground.right - words.right, top: words.top - ground.top, bottom: ground.bottom - words.bottom };
    for (const side in around) if (around[side] < 0.15 * rem || around[side] > 0.5 * rem) out.push(`${(around[side] / rem).toFixed(2)} rem of ground at the ${side} of the licence line`);
    if (press.height < 2.74 * rem || press.width < words.width + 1.5 * rem) out.push('the licence line is hard to press');
    // the line around the card is 3.5 px wide, and its corners are round
    for (const px of [ground.left - 4, ground.right + 4]) for (const py of [ground.top - 4, ground.bottom + 4]) if (!document.elementsFromPoint(px, py).includes(licence.closest('.pan-mat'))) out.push('the ground of the licence line touches the edge of the card');
    for (let i = 0; i < 40; i++) for (let j = 0; j < 8; j++) {
      const top = coversAt(ground.left + (w * (i + 0.5)) / 40, ground.top + (h * (j + 0.5)) / 8);
      if (top !== licence && !(i % 39 === 0 && j % 7 === 0)) out.push(`the ground of the licence line is under ${top?.closest('[class]').getAttribute('class')}`); // but for its round corners
    }
  }
  const drawn = [...section.querySelectorAll('.pan-net g path')].filter((line) => line.getClientRects().length); // for a path in a hidden g checkVisibility says true
  if (drawn.length !== 1) out.push(`${drawn.length} dotted lines`);
  for (const line of drawn) {
    const along = (part) => line.getPointAtLength(part * line.getTotalLength()).matrixTransform(line.getScreenCTM());
    for (let part = 0; part <= 1; part += 0.02) {
      const under = document.elementsFromPoint(along(part).x, along(part).y);
      for (const [thing, name] of [[legend, 'the legend'], [licence, 'the licence line'], ...pins.map((pin) => [pin.querySelector('path'), `the pin ${pin.className}`])]) if (under.includes(thing)) out.push(`the dotted line lies on ${name}`);
    }
    const unit = parseFloat(getComputedStyle(section.querySelector('.pan-san')).fontSize) / 10; // of the card
    const tip = section.querySelector('.pan-mat:is(.pan:not(.is-ep) .vn, .is-ep .ep) .minh svg').getBoundingClientRect();
    const toTheTip = Math.hypot(along(1).x - tip.left - tip.width / 2, along(1).y - tip.top - tip.height / 2) / unit;
    if (toTheTip < 6 || toTheTip > 16) out.push(`the dotted line ends ${Math.round(toTheTip)} units from the pin of this shop`);
    // her pointing hand is the right quarter of her picture
    let toTheHand = Infinity;
    const { data, width } = paper.getImageData(0, 0, paper.canvas.width, paper.canvas.height);
    for (let i = 3; i < data.length; i += 4) {
      const px = ((i - 3) / 4) % width;
      if (data[i] > 128 && px > width * 0.75) toTheHand = Math.min(toTheHand, Math.hypot(panAt.left + px - along(0).x, panAt.top + Math.floor((i - 3) / 4 / width) - along(0).y) / unit);
    }
    if (toTheHand < 10 || toTheHand > 25) out.push(`the dotted line begins ${Math.round(toTheHand)} units from the hand of Pan`);
  }
  section.querySelector('.pan-nguoi').style.pointerEvents = '';
  return [...new Set(out)];
};

// Where things stand on the two maps, in the units of their drawings (a thousandth of a side), and the colours of the pins.
const [COPPER, GOLD, PAPER] = ['rgb(154, 78, 30)', 'rgb(247, 221, 174)', 'rgb(255, 251, 243)'];
const PINS = { vn: { oola: [446, 183, COPPER] }, ep: { xoday: [801, 624, PAPER], banhmi: [362, 674, PAPER], oola: [389, 838, GOLD] } };
const [VIETNAM, ECOPARK] = ['viet-nam', 'ecopark'].map((map) => readFileSync(new URL(`../../src/pan/ban-do-${map}.svg`, import.meta.url), 'utf8'));
const FRAMES = Object.fromEntries([['vn', VIETNAM], ['ep', ECOPARK]].map(([side, map]) => [side, map.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number)]));
const ISLANDS = [...VIETNAM.matchAll(/<circle cx="(\d+)" cy="(\d+)" r="7"/g)].map(([, x, y]) => [Number(x), Number(y)]);
const group = (islands) => ({ left: Math.min(...islands.map(([x]) => x)) - 7, right: Math.max(...islands.map(([x]) => x)) + 7, bottom: Math.max(...islands.map(([, y]) => y)) + 7 });
const GROUPS = { 'Hoàng Sa': group(ISLANDS.filter(([, y]) => y < 600)), 'Trường Sa': group(ISLANDS.filter(([, y]) => y > 600)) };
/** The east coast of the drawing: for each 5 units from the north down how far the mainland reaches. */
const eastCoast = async (page) => {
  await page.setContent(VIETNAM);
  return page.evaluate(() => {
    const land = [...document.querySelectorAll('.mang path')];
    const coast = [];
    for (let y = 0; y <= 1000; y += 5) {
      let east = 0;
      for (let x = 0; x <= 1000; x += 2) if (land.some((piece) => piece.isPointInFill(new DOMPoint(x, y)))) east = x;
      coast.push([y, east]);
    }
    return coast;
  });
};
/** The tip and the colour of each pin under the name of its logo and the box of each name, in the units of the map that shows; how far the legend stands from the edges of the card, in px. */
const placesOnTheMap = (section, [side, [left, top, across]]) => {
  const map = section.querySelector(`.pan-mat.${side} .pan-bd`).getBoundingClientRect();
  const unit = map.width / across;
  const [x, y] = [(px) => (px - map.left) / unit + left, (px) => (px - map.top) / unit + top];
  const [card, legend] = ['.pan-the', `.pan-mat.${side} .pan-cg`].map((sel) => section.querySelector(sel).getBoundingClientRect());
  return {
    legend: { top: legend.top - card.top, right: card.right - legend.right, bottom: card.bottom - legend.bottom },
    pins: [...section.querySelectorAll(`.pan-mat.${side} .pan-ghim`)].map((pin) => { const r = pin.querySelector('svg').getBoundingClientRect(); return [pin.querySelector('img').src.match(/logo-([a-z]+)/)[1], [x(r.left + r.width / 2), y(r.top + r.height / 2), getComputedStyle(pin.querySelector('path')).fill]]; }),
    names: [...section.querySelectorAll(`.pan-mat.${side} .pan-dao b`)].map((b) => { const r = b.getBoundingClientRect(); return { name: b.textContent, left: x(r.left), right: x(r.right), top: y(r.top), bottom: y(r.bottom) }; }),
  };
};
/** What is wrong with the place of a name: it stands straight under its own group of islands, and east of the coast. */
const misplaced = ({ name, left, right, top, bottom }, coast) => {
  const islands = GROUPS[name];
  const out = [];
  const shared = Math.min(right, islands.right) - Math.max(left, islands.left);
  if (shared < Math.min(right - left, islands.right - islands.left) / 2) out.push('beside its islands');
  if (top < islands.bottom || top > islands.bottom + 80) out.push('not straight under its islands');
  const shore = Math.max(...coast.filter(([y]) => y >= top && y <= bottom).map(([, x]) => x));
  if (left < shore) out.push(`on the mainland by ${Math.round(shore - left)} units`);
  return out;
};
test('the drawing of Việt Nam has both groups of islands, east of the mainland', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'a drawing, once is enough');
  const coast = await eastCoast(page);
  const farEast = Math.max(...coast.map(([, x]) => x));
  expect(farEast).toBeGreaterThan(500);
  for (const [name, { left }] of Object.entries(GROUPS)) expect(left, name).toBeGreaterThan(farEast);
  expect(GROUPS['Trường Sa'].bottom).toBeGreaterThan(GROUPS['Hoàng Sa'].bottom + 200);
});

// One point in each place that a legend names, between the small drawings that stand on it, in the units of the map.
const PLACES = {
  vn: { 'Miền Bắc': [430, 150], 'Miền Trung': [520, 420], 'Miền Nam': [450, 760] },
  ep: { 'Khu có ba quán': [600, 720], 'Hồ Thiên Nga': [520, 330], 'West Bay': [290, 600], 'Aqua Bay': [700, 340], 'Sân bóng Edison': [911, 600], 'Trường Edison': [850, 800] },
};
test('each row of a legend has the colour that its place has on the map', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'colours are the same at every size');
  const onTheMap = {};
  for (const [side, map] of [['vn', VIETNAM], ['ep', ECOPARK]]) {
    await page.setContent(map);
    onTheMap[side] = await page.evaluate((places) => places.map(([name, [x, y]]) => {
      const at = new DOMPoint(x, y).matrixTransform(document.querySelector('svg').getScreenCTM());
      return [name, getComputedStyle(document.elementFromPoint(at.x, at.y)).fill];
    }), Object.entries(PLACES[side]));
  }
  await page.goto('index.html');
  for (const side of ['vn', 'ep']) {
    const rows = await page.locator(`.pan-mat.${side} .pan-cg li:not(:has(.m-ghim))`).evaluateAll((all) => all.map((row) => [row.textContent, getComputedStyle(row.querySelector('i')).backgroundColor]));
    expect(rows, side).toEqual(onTheMap[side]);
  }
});

test.describe('no word, no pin and no legend is cut or covered, each pin stands on its place, Hoàng Sa and Trường Sa stand on the card, on both sides, in both languages, also with the text at 200%', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  for (const width of [320, 351, 352, 360, 390, 616, 704, 744, 767, 768, 800, 1099, 1100, 1152, 1153, 1280, 1920]) {
    test(`${width} px`, async ({ page }, testInfo) => {
      test.skip(isPhone(testInfo), 'sizes are set here, once is enough');
      const coast = await eastCoast(page);
      await page.setViewportSize({ width, height: 3000 }); // the whole part in one window, whatever the size of its text
      for (const { file } of HOMES) {
        await page.goto(file);
        await settled(page);
        for (const percent of [100, 200]) {
          await page.evaluate((p) => { document.documentElement.style.fontSize = p === 100 ? '' : `${p}%`; }, percent);
          const legends = {};
          for (const side of ['vn', 'ep']) {
            await page.locator(`[data-mat="${side}"]`).click();
            await part(page).evaluate((e) => e.scrollIntoView({ block: 'start', behavior: 'instant' }));
            const at = `${file} at ${width} px, ${percent}%, ${side}`;
            expect(await part(page).evaluate(faults), at).toEqual([]);
            // under 360 px other parts of the page are a little too wide at 200% (see layout.spec.js)
            if (width >= 360 || percent === 100) expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), at).toBeLessThanOrEqual(0);
            const { pins, names: places, legend } = await part(page).evaluate(placesOnTheMap, [side, FRAMES[side]]);
            legends[side] = legend;
            expect(pins.map(([shop, [, , colour]]) => [shop, colour]).sort(), at).toEqual(Object.entries(PINS[side]).map(([shop, [, , colour]]) => [shop, colour]).sort());
            for (const [shop, tip] of pins) for (const i of [0, 1]) expect(Math.abs(tip[i] - PINS[side][shop][i]), `${at}: the pin of ${shop} stands at ${tip.slice(0, 2).map(Math.round)}`).toBeLessThan(3);
            if (side === 'vn') {
              expect(places.map((place) => [place.name, misplaced(place, coast)]), at).toEqual([['Hoàng Sa', []], ['Trường Sa', []]]);
              const names = await page.locator('.pan-dao b').evaluateAll((e) => e.map((b) => ({ name: b.textContent, size: parseFloat(getComputedStyle(b).fontSize), seen: b.checkVisibility({ visibilityProperty: true, opacityProperty: true }) })));
              expect(names.map((n) => [n.name, n.seen]), at).toEqual([['Hoàng Sa', true], ['Trường Sa', true]]);
              for (const n of names) expect(n.size, `${at}: ${n.name}`).toBeGreaterThanOrEqual((11 * percent) / 100);
            }
          }
          const apart = Object.fromEntries(Object.keys(legends.vn).map((edge) => [edge, Math.abs(legends.vn[edge] - legends.ep[edge])]));
          expect(Math.max(apart.right, Math.min(apart.top, apart.bottom)), `${file} at ${width} px, ${percent}%: both legends in the same corner`).toBeLessThan(1);
        }
      }
    });
  }
});

test('a browser that knows neither containers nor "overflow: clip" gets the upright card, whole and inside the window', async ({ page }) => {
  // what such a browser reads of the stylesheets: no container rule, no line with a unit of a container
  const asReadByIt = (css) => {
    let out = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (let from = out.indexOf('@container'); from >= 0; from = out.indexOf('@container')) {
      let to = out.indexOf('{', from) + 1;
      for (let open = 1; open; to++) open += { '{': 1, '}': -1 }[out[to]] ?? 0;
      out = out.slice(0, from) + out.slice(to);
    }
    return out.replace(/(?<=[;{])[^;{}]*\dcq[a-z]+[^;{}]*;/g, '').replace(/overflow(-[xy])?: clip;/g, '').replace(/container(-[a-z]+)?: [^;}]*;/g, '');
  };
  await page.route(/\.css$/, async (route) => {
    const answer = await route.fetch();
    const css = asReadByIt(await answer.text());
    expect(css).not.toMatch(/@container|\dcq|: clip;/);
    await route.fulfill({ response: answer, body: css });
  });
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('index.html');
    await settled(page);
    const { card, room, sideways } = await page.evaluate(() => ({ card: document.querySelector('.pan-the').getBoundingClientRect(), room: document.querySelector('.quan .hop').getBoundingClientRect(), sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    expect(card.width, `${width} px`).toBeCloseTo(Math.min(room.width, 420), 0);
    expect(card.left, `${width} px`).toBeGreaterThanOrEqual(room.left - 0.5);
    expect(card.right, `${width} px`).toBeLessThanOrEqual(room.right + 0.5);
    expect(sideways, `${width} px`).toBeLessThanOrEqual(0);
  }
});

test('on paper there are no buttons, and the boxes of the legend keep the colours they explain', async ({ page }) => {
  await page.goto('index.html');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.pan-nut')).toBeHidden();
  const boxes = await page.locator('.pan-cg i').evaluateAll((all) => all.map((box) => getComputedStyle(box)).map((c) => [c.printColorAdjust, c.backgroundColor === 'rgba(0, 0, 0, 0)']));
  expect(boxes).toEqual(Array(10).fill(['exact', false]));
});

test('the card stands on the page’s own margins, in every layout and also in a build with every other part', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'sizes are set here, once is enough');
  for (const width of [320, 390, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const f of ['index.html', `${FILLED}en/index.html`]) {
      await page.goto(f);
      const edges = await page.evaluate(() => Object.fromEntries([['words', '.pan-chu'], ['card', '.pan-the'], ['next', '.quan .hop']].map(([name, sel]) => { const r = document.querySelector(sel).getBoundingClientRect(); return [name, [r.left, r.right]]; })));
      expect(edges.words[0], `${f} at ${width}`).toBeCloseTo(edges.next[0], 0);
      expect(edges.card[1], `${f} at ${width}`).toBeLessThanOrEqual(edges.next[1] + 0.5);
      if (width < 768 || width >= 1100) expect(edges.card[1], `${f} at ${width}`).toBeCloseTo(edges.next[1], 0);
    }
  }
});
