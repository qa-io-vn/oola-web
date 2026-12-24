// Layout. ISTQB: boundary values of the window (320, the breakpoints 359/360, 599/600, 899/900, 1440/1441, and very wide
// screens up to 3840 px, a phone held sideways), the numbers of the mock-ups at 390 and 1440 px, tap targets of 44 px.
import { test, expect, PAGES, REAL, FILLED, EMPTY, isPhone, settled } from './fixtures.js';

/** Things wider than the window, words cut by their box, and words that lie on other words. */
const faults = (page) =>
  page.evaluate(() => {
    const out = [];
    const cw = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > cw) out.push(`the page is ${document.documentElement.scrollWidth} px wide in a window of ${cw}`);
    const texts = [...document.querySelectorAll('h1, h2, h3, p, .ten, .en, .gia, .nut, .nhan-giot, a, small, .nho')].filter((e) => !e.closest('.sr-only, .skip') && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
    for (const e of texts) {
      const r = e.getBoundingClientRect();
      if (r.right > cw + 1 || r.left < -1) out.push(`out of the window: ${e.className || e.tagName} "${e.textContent.trim().slice(0, 30)}"`);
      if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && getComputedStyle(e).display !== 'inline') out.push(`cut: ${e.className || e.tagName} "${e.textContent.trim().slice(0, 30)}" ${e.scrollWidth} in ${e.clientWidth}`);
    }
    // the lines of the leaf texts: no two may overlap (a real overlap, not touching line boxes)
    const leaves = texts.filter((e) => ![...e.children].some((c) => texts.includes(c)) && !e.closest('.day')).map((e) => {
      const rects = [];
      const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        if (walk.currentNode.parentElement.closest('.sr-only')) continue; // words for screen readers only
        const range = document.createRange();
        range.selectNodeContents(walk.currentNode);
        rects.push(...[...range.getClientRects()].filter((r) => r.width > 1));
      }
      return { e, rects };
    });
    for (let i = 0; i < leaves.length; i++) {
      for (let j = i + 1; j < leaves.length; j++) {
        if (leaves[i].e.contains(leaves[j].e) || leaves[j].e.contains(leaves[i].e)) continue;
        for (const a of leaves[i].rects) for (const b of leaves[j].rects) {
          const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (w > 2 && h > Math.min(a.height, b.height) * 0.35) out.push(`overlap: "${leaves[i].e.textContent.trim().slice(0, 24)}" and "${leaves[j].e.textContent.trim().slice(0, 24)}"`);
        }
      }
    }
    return [...new Set(out)].slice(0, 6);
  });

test.describe('nothing runs out of the window, is cut or lies on other words', () => {
  const SIZES = [[320, 640], [359, 700], [360, 740], [390, 844], [430, 932], [599, 900], [600, 900], [667, 375], [768, 1024], [844, 390], [899, 700], [900, 700], [1024, 768], [1280, 720], [1440, 900], [1441, 900], [1920, 1080], [2560, 1440], [3840, 2160]];
  for (const [width, height] of SIZES) {
    test(`${width} x ${height}`, async ({ page }, testInfo) => {
      test.skip(isPhone(testInfo), 'sizes are set here, once is enough');
      await page.setViewportSize({ width, height });
      for (const base of [REAL, FILLED]) {
        for (const p of PAGES) {
          await page.goto(base + p.file);
          await settled(page);
          expect(await faults(page), base + p.file).toEqual([]);
        }
      }
      for (const u of [`${EMPTY}index.html`, `${EMPTY}thuc-don.html`, `${REAL}nope.html`, `${EMPTY}en/menu.html`]) {
        await page.goto(u);
        expect(await faults(page), u).toEqual([]);
      }
    });
  }
});

// A reader who enlarges the text in the browser (WCAG 1.4.4) raises the root size: everything here is in rem, so the same is
// done below. Equivalence classes: 150% (the usual "large" setting) must be as clean as the normal size at every width,
// the toppings, the new dishes, the pin of the place block and the buttons included; at 200% a phone may be tight, but
// nothing may push the page sideways from 360 px up. Regression: at 150% the toppings ran out of a 390 px window, the new
// dishes out of a 600 px window and the 404 page out of a 600 px window.
test.describe('enlarged text', () => {
  const WIDTHS = [[320, 640], [360, 740], [390, 844], [430, 932], [600, 900], [768, 1024], [844, 390], [1024, 768], [1280, 800], [1440, 900]];
  const enlarge = (page, pct) => page.evaluate((p) => { document.documentElement.style.fontSize = `${p}%`; }, pct);
  const URLS = [...PAGES.map((p) => REAL + p.file), `${FILLED}index.html`, `${FILLED}thuc-don.html`, `${REAL}nope.html`];

  for (const [width, height] of WIDTHS) {
    test(`150% at ${width} px: nothing out of the window, cut or on other words`, async ({ page }, testInfo) => {
      test.skip(isPhone(testInfo), 'sizes are set here, once is enough');
      await page.setViewportSize({ width, height });
      for (const u of URLS) {
        await page.goto(u);
        await settled(page);
        await enlarge(page, 150);
        expect(await faults(page), `${u} at ${width}`).toEqual([]);
      }
    });
    test(`200% at ${width} px: no sideways scroll`, async ({ page }, testInfo) => {
      test.skip(isPhone(testInfo) || width < 360, 'sizes are set here, once is enough; a 320 px phone at 200% is left out');
      await page.setViewportSize({ width, height });
      for (const u of URLS) {
        await page.goto(u);
        await settled(page);
        await enlarge(page, 200);
        const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        expect(sw, `${u} at ${width}`).toBeLessThanOrEqual(cw);
      }
    });
  }
});

test.describe('the numbers of the mock-ups', () => {
  const style = (page, sel, prop) => page.locator(sel).first().evaluate((e, p) => getComputedStyle(e)[p], prop);
  test('home', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await page.goto('index.html');
    await settled(page);
    expect(await style(page, 'h1', 'fontSize')).toBe(phone ? '52px' : '112px');
    expect(await style(page, 'h1', 'fontFamily')).toMatch(/^Philosopher/);
    expect(await style(page, 'h1', 'color')).toBe('rgb(154, 78, 30)');
    expect(await style(page, 'h2', 'fontSize')).toBe(phone ? '28px' : '56px');
    expect(await style(page, '.than', 'fontSize')).toBe(phone ? '16px' : '20px');
    expect(await style(page, '.than', 'fontFamily')).toMatch(/^Lexend/);
    const grounds = await page.evaluate(() => [...document.querySelectorAll('main > section')].map((s) => getComputedStyle(s).backgroundColor));
    expect(grounds).toEqual(['rgb(247, 236, 221)', 'rgb(255, 255, 255)', 'rgb(154, 78, 30)', 'rgb(247, 236, 221)', 'rgb(43, 39, 36)']);
    // the big name runs from margin to margin on a phone and fills the right half of a wide screen
    const box = await page.locator('.oola').boundingBox();
    if (phone) expect(Math.round(box.width)).toBe(350);
    else expect(box.x).toBeGreaterThan(600);
    // the cups: two in a row on a phone (the fifth stays away), five on a wide screen
    const cups = page.locator('.hang li');
    await expect(cups).toHaveCount(5);
    if (phone) await expect(cups.nth(4)).toBeHidden();
    else await expect(cups.nth(4)).toBeVisible();
    expect(await style(page, '.hang img', 'height')).toBe(phone ? '250px' : '420px');
    // the head: links on a wide screen, the bar at the bottom on a phone
    await expect(page.locator('.tren nav')).toBeVisible({ visible: !phone });
    await expect(page.locator('.day')).toBeVisible({ visible: phone });
  });
  test('menu', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await page.goto('thuc-don.html');
    await settled(page);
    expect(await style(page, '.dautd .to', 'width')).toBe(phone ? '206px' : '469.438px');
    expect(await style(page, '.dong .vong', 'width')).toBe(phone ? '46px' : '64px');
    const [a, b] = await Promise.all(['#tra-sua', '#tra-trai-cay'].map((s) => page.locator(s).boundingBox()));
    if (phone) expect(b.y).toBeGreaterThan(a.y + a.height - 1);
    else {
      expect(b.y).toBe(a.y);
      expect(b.x).toBeGreaterThan(a.x + a.width);
      // the two columns end near each other
      const ends = await page.evaluate(() => ['l', 'r'].map((s) => Math.max(...[...document.querySelectorAll(`.n.${s}`)].map((e) => e.getBoundingClientRect().bottom))));
      expect(Math.abs(ends[0] - ends[1])).toBeLessThan(500);
    }
  });
});

test('the hero of a wide screen: the words stand left, the big name right, nothing touches, all in the first screen', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'wide screens');
  for (const width of [900, 1024, 1200, 1440, 1920, 3840]) {
    await page.setViewportSize({ width, height: Math.round(Math.max(700, width * 0.5625)) });
    for (const f of ['index.html', 'en/index.html']) {
      await page.goto(f);
      await settled(page);
      const r = await page.evaluate(() => {
        const box = (s) => { const range = document.createRange(); range.selectNodeContents(document.querySelector(s)); const b = range.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
        // what the eye sees: the hidden words for screen readers do not count
        const seen = (s) => { const all = [box(`${s} .than`), ...[...document.querySelectorAll(`${s} .nut`)].map((e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; })]; return { l: Math.min(...all.map((x) => x.l)), r: Math.max(...all.map((x) => x.r)), t: Math.min(...all.map((x) => x.t)), b: Math.max(...all.map((x) => x.b)) }; };
        const o = document.querySelector('.oola').getBoundingClientRect();
        return { name: { l: o.left, r: o.right, t: o.top, b: o.bottom }, head: document.querySelector('.tren').getBoundingClientRect().bottom, h1: box('h1'), moi: seen('.moi'), W: innerWidth, H: innerHeight };
      });
      const at = `${f} at ${width}`;
      expect(r.h1.r, at).toBeLessThan(r.name.l);
      expect(r.moi.r, at).toBeLessThan(r.name.l);
      expect(r.moi.t, at).toBeGreaterThan(r.h1.b - 4);
      expect(r.h1.t, at).toBeGreaterThan(r.head - 20);
      expect(r.name.t, at).toBeGreaterThan(r.head);
      expect(r.name.r, at).toBeLessThan(r.W);
      expect(Math.max(r.name.b, r.moi.b), at).toBeLessThan(r.H);
    }
  }
});

// Regression: the picture of the big name once lay over the two buttons of a wide screen.
test('nothing lies over a link or a button: a tap at its middle reaches it', async ({ page }, testInfo) => {
  const widths = isPhone(testInfo) ? [320, 390, 600, 844] : [900, 1024, 1440, 1920];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const u of [`${REAL}index.html`, `${REAL}thuc-don.html`, `${FILLED}index.html`]) {
      await page.goto(u);
      const covered = await page.evaluate(() => {
        const out = [];
        for (const e of document.querySelectorAll('a[href], button')) {
          if (e.matches('.skip') || !e.getClientRects().length) continue;
          e.scrollIntoView({ block: 'center', behavior: 'instant' });
          const r = e.getClientRects()[0];
          const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (!top || !(e.contains(top) || top.contains(e))) out.push(`${e.textContent.trim().slice(0, 30) || e.className} under ${top?.className?.baseVal ?? top?.className ?? top?.tagName}`);
        }
        return out;
      });
      expect(covered, `${u} at ${width}`).toEqual([]);
    }
  }
});

test('very wide screens: the whole page grows with the window', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'wide screens');
  const seen = [];
  for (const width of [1440, 1920, 2560, 3840]) {
    await page.setViewportSize({ width, height: 1080 });
    await page.goto('index.html');
    seen.push(await page.evaluate(() => ({ root: parseFloat(getComputedStyle(document.documentElement).fontSize), share: document.querySelector('.oola').getBoundingClientRect().width / innerWidth })));
  }
  expect(seen[0].root).toBe(16);
  for (let i = 1; i < seen.length; i++) expect(seen[i].root).toBeGreaterThan(seen[i - 1].root + 2);
  for (const s of seen) expect(s.share).toBeGreaterThan(0.3); // two columns: the name fills the right one
});

// A phone number in a line of text is a link in a sentence (WCAG 2.5.8 leaves those out); everything else is measured.
test('tap targets on a phone: every link and button is at least 44 by 44 px', async ({ page }, testInfo) => {
  test.skip(!isPhone(testInfo), 'phone project only');
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const base of [REAL, FILLED, EMPTY]) {
      for (const p of [...PAGES.map((x) => x.file), 'nope.html']) {
        await page.goto(base + p);
        const small = await page.evaluate(() =>
          [...document.querySelectorAll('a[href], button')]
            .filter((e) => !e.closest('.phap-ly, .skip') && !e.matches('.skip'))
            .map((e) => ({ text: (e.innerText || e.getAttribute('aria-label') || e.className).trim().slice(0, 30), w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height }))
            .filter((x) => x.w > 0 && (x.w < 44 || x.h < 43.9)),
        );
        expect(small, `${base}${p} at ${width}`).toEqual([]);
      }
    }
  }
});

test('the bar at the bottom of a phone sticks, covers nothing at the end, and stays out of the way sideways', async ({ page }, testInfo) => {
  test.skip(!isPhone(testInfo), 'phone project only');
  await page.goto('thuc-don.html');
  const bar = page.locator('.day');
  await expect(bar).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  const [f, b] = await Promise.all([page.locator('.chantrang').boundingBox(), bar.boundingBox()]);
  expect(f.y + f.height).toBeLessThanOrEqual(b.y + 1);
  await page.setViewportSize({ width: 844, height: 390 });
  expect(await bar.evaluate((e) => getComputedStyle(e).position)).toBe('static');
});
