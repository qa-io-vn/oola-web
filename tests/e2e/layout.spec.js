// Layout. ISTQB: boundary values of the window (320, the breakpoints 359/360, 599/600, 759/760, 899/900, 1440/1441, the
// shape 6:5 at which the banner turns, and very wide screens up to 3840 px, a phone held sideways), the numbers of the
// layout at 390 and 1440 px, the banner in its first screen, tap targets of 44 px.
import { test, expect, PAGES, REAL, FILLED, EMPTY, isPhone, settled } from './fixtures.js';

/** Things wider than the window, words cut by their box, and words that lie on other words. */
const faults = (page) =>
  page.evaluate(() => {
    const out = [];
    const cw = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > cw) out.push(`the page is ${document.documentElement.scrollWidth} px wide in a window of ${cw}`);
    const texts = [...document.querySelectorAll('h1, h2, h3, p, .ten, .en, .gia, .the-gia, .nut, .nhan-giot, a, small, .nho')].filter((e) => !e.closest('.sr-only, .skip') && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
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
  const SIZES = [[320, 640], [359, 700], [360, 640], [360, 740], [390, 844], [430, 932], [599, 900], [600, 900], [667, 375], [759, 600], [760, 600], [760, 633], [768, 1024], [844, 390], [899, 700], [900, 700], [900, 750], [900, 751], [1024, 768], [1200, 1000], [1280, 720], [1440, 900], [1441, 900], [1920, 1080], [2560, 1440], [3840, 1080], [3840, 2160]];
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
// the same holds and nothing pushes the page sideways. Regression: at 150% the toppings ran out of a 390 px window, the new
// dishes out of a 600 px window and the 404 page out of a 600 px window.
test.describe('enlarged text', () => {
  const WIDTHS = [[320, 640], [360, 740], [390, 844], [430, 932], [600, 900], [768, 1024], [844, 390], [900, 700], [960, 700], [1024, 768], [1280, 800], [1440, 900]];
  const enlarge = (page, pct) => page.evaluate((p) => { document.documentElement.style.fontSize = `${p}%`; }, pct);
  const URLS = [...PAGES.map((p) => REAL + p.file), `${FILLED}index.html`, `${FILLED}thuc-don.html`, `${FILLED}en/index.html`, `${REAL}nope.html`];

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
    test(`200% at ${width} px: no sideways scroll, nothing out of the window, cut or on other words, the logo and the big lines whole`, async ({ page }, testInfo) => {
      test.skip(isPhone(testInfo), 'sizes are set here, once is enough');
      await page.setViewportSize({ width, height });
      for (const u of URLS) {
        await page.goto(u);
        await settled(page);
        await enlarge(page, 200);
        const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        expect(sw, `${u} at ${width}`).toBeLessThanOrEqual(cw);
        expect(await faults(page), `${u} at ${width}`).toEqual([]);
        // the links of the head once squeezed it to nothing
        expect(await page.locator('.tren .logo').first().evaluate((e) => e.getBoundingClientRect().width), `the logo of ${u} at ${width}`).toBeGreaterThan(80);
        // in a low wide window the big lines once shrank to nothing beside the shop front
        const bigLines = await page.locator('.goi, .dap').evaluateAll((l) => l.filter((e) => e.checkVisibility()).map((e) => parseFloat(getComputedStyle(e).fontSize)));
        expect(Math.min(...bigLines, 99), `the smallest big line of ${u} at ${width}`).toBeGreaterThan(20);
      }
    });
  }
});

test.describe('text spacing set by the reader (WCAG 1.4.12): with wider letters, words and lines nothing is lost', () => {
  const WIDTHS = [[320, 640], [390, 844], [768, 1024], [900, 700], [1024, 768], [1440, 900]];
  const spaceOut = (page) => page.evaluate(() => {
    const sheet = document.styleSheets[0];
    sheet.insertRule('* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }', sheet.cssRules.length);
    sheet.insertRule('p { margin-bottom: 2em !important; }', sheet.cssRules.length);
  });
  for (const [width, height] of WIDTHS) {
    test(`at ${width} px: nothing out of the window, cut or on other words`, async ({ page }, testInfo) => {
      test.skip(isPhone(testInfo), 'sizes are set here, once is enough');
      await page.setViewportSize({ width, height });
      for (const u of [...PAGES.map((p) => REAL + p.file), `${FILLED}index.html`, `${FILLED}thuc-don.html`, `${FILLED}en/index.html`, `${REAL}nope.html`]) {
        await page.goto(u);
        await settled(page);
        await spaceOut(page);
        expect(await page.evaluate(() => getComputedStyle(document.querySelector('h1')).letterSpacing), u).not.toBe('normal');
        expect(await faults(page), `${u} at ${width}`).toEqual([]);
      }
    });
  }
});

const CREAM = 'rgb(247, 236, 221)';
const WHITE = 'rgb(255, 255, 255)';
const SAND = 'rgb(235, 216, 192)';
const COPPER = 'rgb(154, 78, 30)';
const CHARCOAL = 'rgb(43, 39, 36)';
const LAMP_AMBER = 'rgb(237, 178, 107)';
const CUP_INK_FOOT_FROM_BOTTOM = (520 - 502.94) / 520;
const SHOP_FRONT_SHARE_OF_HEIGHT = 730 / 900;
const TERRACE_STARTS_AT = 0.655;

test.describe('the numbers of the layout', () => {
  const style = (page, sel, prop) => page.locator(sel).first().evaluate((e, p) => getComputedStyle(e)[p], prop);
  const size = async (page, sel, prop) => parseFloat(await style(page, sel, prop));
  const leafCorners = (page, sel) => page.locator(sel).first().evaluate((e) => { const cs = getComputedStyle(e); return ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'].map((corner) => parseFloat(cs[corner])); });
  const expectLeaf = async (page, sel) => {
    const [topLeft, topRight, bottomRight, bottomLeft] = await leafCorners(page, sel);
    expect(topLeft, sel).toBe(bottomRight);
    expect(topRight, sel).toBe(bottomLeft);
    expect(topLeft, sel).toBeGreaterThan(topRight * 4);
  };
  test('home', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await page.goto('index.html');
    await settled(page);
    expect(await size(page, 'h1 .dap', 'fontSize')).toBeCloseTo(phone ? 44.87 : 80, 1);
    expect(await style(page, 'h1 .dap', 'fontFamily')).toMatch(/^Philosopher/);
    expect(await style(page, 'h1 .dap', 'fontWeight')).toBe('700');
    expect([await style(page, 'h1 .dap', 'color'), await style(page, 'h1 .dap', 'backgroundColor')]).toEqual([CREAM, COPPER]);
    expect(await size(page, 'h1 .goi', 'fontSize')).toBeCloseTo(phone ? 35.9 : 64, 1);
    expect(await style(page, 'h1 .goi', 'fontFamily')).toMatch(/^"Patrick Hand"/);
    expect(await style(page, 'h1 .goi', 'color')).toBe(CHARCOAL);
    expect(await size(page, 'h2.dap', 'fontSize')).toBeCloseTo(phone ? 35.88 : 66, 1);
    expect(await style(page, 'h2.dap', 'fontFamily')).toMatch(/^Philosopher/);
    expect(await size(page, 'p.goi', 'fontSize')).toBeCloseTo(phone ? 31.98 : 54, 1);
    expect(await style(page, 'p.goi', 'fontFamily')).toMatch(/^"Patrick Hand"/);
    expect(await style(page, '.than', 'fontSize')).toBe(phone ? '16px' : '20px');
    expect(await style(page, '.than', 'fontFamily')).toMatch(/^Lexend/);
    await expectLeaf(page, 'h1 .dap');
    await expectLeaf(page, 'h2.dap');
    await expectLeaf(page, '.nut');
    await expectLeaf(page, '.o-la');

    const parts = await page.evaluate(() => [...document.querySelectorAll('main > section')].map((section) => {
      const [call, answer] = [section.querySelector('.goi'), section.querySelector('.dap')];
      return { ground: getComputedStyle(section).backgroundColor, call: call.textContent, answerStandsUnderTheCall: answer.getBoundingClientRect().top >= call.getBoundingClientRect().bottom - 1, tile: getComputedStyle(answer).backgroundColor, answerLeft: Math.round(answer.getBoundingClientRect().left - call.getBoundingClientRect().left) };
    }));
    expect(parts.map((part) => part.ground)).toEqual([CREAM, WHITE, CREAM, SAND, CREAM, CREAM, SAND]);
    expect(parts.map((part) => part.tile)).toEqual([COPPER, COPPER, COPPER, CHARCOAL, COPPER, COPPER, COPPER]);
    for (const part of parts) {
      expect(part.call).toMatch(/^“[^“”]+”$/);
      expect(part.answerStandsUnderTheCall, part.call).toBe(true);
    }
    expect(await style(page, '.ke-cuoi', 'backgroundColor')).toBe(CREAM);
    expect(await style(page, '.chan-nen', 'backgroundColor')).toBe(CHARCOAL);

    const box = (sel) => page.locator(sel).first().boundingBox();
    const [day, answer, content, logo, core, letterO, words, button] = await Promise.all(['.mon-ngay', '.mon-ngay .dap', '.mon-ngay .hop', '.oola-lon', '.oola-lon .ruot', '.cham-o', '.mon-chon', '.doi-mon'].map(box));
    expect(logo.width).toBeCloseTo(phone ? 301 : 760, 0);
    expect(logo.x + logo.width / 2).toBeCloseTo(phone ? 195 : 720, 0);
    expect(logo.width / logo.height).toBeCloseTo(1134 / 412, 1);
    expect(core.width / logo.width).toBeCloseTo(0.194, 2);
    expect(core.height).toBeCloseTo(core.width, 0);
    expect((core.x - logo.x) / logo.width).toBeCloseTo(0.0675, 2);
    expect((core.y - logo.y) / logo.height).toBeCloseTo(0.36, 2);
    expect(letterO.x).toBeLessThanOrEqual(core.x);
    expect(letterO.y).toBeLessThanOrEqual(core.y);
    expect(letterO.x + letterO.width).toBeGreaterThanOrEqual(core.x + core.width);
    expect(letterO.y + letterO.height).toBeGreaterThanOrEqual(core.y + core.height);
    expect(Math.min(letterO.width, letterO.height)).toBeGreaterThanOrEqual(44);
    expect(letterO.x).toBeCloseTo(logo.x, 0);
    expect(letterO.y).toBeCloseTo(logo.y, 0);
    expect(letterO.height).toBeCloseTo(logo.height, 0);
    expect(letterO.width / logo.width).toBeCloseTo(0.332, 2);
    await expectLeaf(page, '.doi-mon');
    expect([await style(page, '.doi-mon', 'color'), await style(page, '.doi-mon', 'backgroundColor')]).toEqual([WHITE, COPPER]);
    expect(await style(page, '.doi-mon', 'fontSize')).toBe(await style(page, '.mo-dau .nut', 'fontSize'));
    expect(button.height).toBeCloseTo(phone ? 48 : 60, 0);
    expect(button.x + button.width / 2).toBeCloseTo(phone ? 195 : 720, 0);
    expect(button.y - words.y - words.height).toBeCloseTo(phone ? 12 : 16, 0);
    expect(answer.width).toBeGreaterThan(button.width);
    expect(answer.height).toBeGreaterThan(button.height);
    const turnArrow = await box('.doi-mon svg');
    expect(turnArrow.width).toBeCloseTo(phone ? 22.4 : 28, 0);
    expect(turnArrow.y + turnArrow.height / 2).toBeCloseTo(button.y + button.height / 2, 0);
    if (!phone) {
      expect(day.height).toBe(900);
      expect(Math.abs(content.y - day.y - (day.y + day.height - content.y - content.height))).toBeLessThan(2);
    }
    expect(await style(page, '.mon-ngay', 'textAlign')).toBe('center');

    const cups = page.locator('.ke-hang li');
    await expect(cups).toHaveCount(5);
    for (let i = 0; i < 5; i++) await expect(cups.nth(i)).toBeVisible();
    const places = await cups.evaluateAll((items) => items.map((item) => { const r = item.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top + scrollY)]; }));
    if (phone) {
      expect(places.map(([left]) => left)).toEqual([20, 203, 20, 203, 20]);
      expect(places[0][1]).toBe(places[1][1]);
      expect(places[2][1]).toBe(places[3][1]);
      expect(places[2][1]).toBeGreaterThan(places[0][1] + 200);
      expect(places[4][1]).toBeGreaterThan(places[2][1] + 200);
    } else {
      expect(new Set(places.map(([, top]) => top)).size).toBe(1);
      expect(places.map(([left]) => left)).toEqual([80, 342, 605, 867, 1129]);
    }
    expect(await size(page, '.ke-hang .ly', 'height')).toBeCloseTo(phone ? 187.03 : 248, 0);
    expect(await size(page, '.ba .ly', 'height')).toBeCloseTo(phone ? 150.5 : 260, 0);
    expect(await size(page, '.hai-ly .ly', 'height')).toBeCloseTo(phone ? 220 : 416, 0);

    const standing = await page.evaluate((inkFoot) => [...document.querySelectorAll('.ke-hang .mon-dung, .ba .mon-dung')].map((dish) => {
      const shelf = dish.querySelector('.san');
      const line = getComputedStyle(shelf, '::after');
      const [cup, core, words, price] = [shelf.querySelector('.ly').getBoundingClientRect(), shelf.querySelector('.ruot').getBoundingClientRect(), dish.querySelector('.ten').getBoundingClientRect(), dish.querySelector('.gia').getBoundingClientRect()];
      const lineTop = shelf.getBoundingClientRect().bottom - parseFloat(line.height);
      return { name: dish.querySelector('.ten').textContent, lineColour: line.backgroundColor, lineThickness: parseFloat(line.height), lineWidth: parseFloat(line.width), shelfWidth: shelf.getBoundingClientRect().width, cupInkAboveLine: lineTop - (cup.bottom - cup.height * inkFoot), coreAboveLine: lineTop - core.bottom, coreBesideCup: core.left - cup.right, coreShare: core.width / cup.height, wordsUnderLine: words.top - shelf.getBoundingClientRect().bottom, wordsBesideShelf: words.left - shelf.getBoundingClientRect().right, nameTop: Math.round(words.top + scrollY), priceTop: Math.round(price.top + scrollY), priceUnderName: price.top - words.bottom, priceEndsAboveLineEnd: shelf.getBoundingClientRect().bottom - price.bottom };
    }), CUP_INK_FOOT_FROM_BOTTOM);
    expect(standing).toHaveLength(8);
    for (const dish of standing) {
      expect(dish.lineColour, dish.name).toBe(CHARCOAL);
      expect(dish.lineThickness, dish.name).toBe(phone ? 5 : 6);
      expect(dish.lineWidth, dish.name).toBeCloseTo(dish.shelfWidth, 0);
      expect(dish.cupInkAboveLine, dish.name).toBeGreaterThan(-1.5);
      expect(dish.cupInkAboveLine, dish.name).toBeLessThan(0.5);
      expect(Math.abs(dish.coreAboveLine), dish.name).toBeLessThan(0.5);
      expect(dish.coreBesideCup, dish.name).toBeGreaterThan(-12);
      expect(dish.coreShare, dish.name).toBeCloseTo(0.26, 2);
    }
    const [onTheShelf, fresh] = [standing.slice(0, 5), standing.slice(5)];
    for (const dish of onTheShelf.slice(0, 4)) expect(dish.wordsUnderLine, dish.name).toBeGreaterThan(5);
    for (const dish of fresh) expect(phone ? dish.wordsBesideShelf : dish.wordsUnderLine, dish.name).toBeGreaterThan(5);
    for (const dish of standing) expect(dish.priceUnderName, dish.name).toBeGreaterThanOrEqual(0);
    const lastOnTheShelf = onTheShelf[4];
    if (phone) {
      expect(lastOnTheShelf.wordsBesideShelf, 'the fifth cup stands alone in its row: its name and price beside it, not under an empty half').toBeCloseTo(16, 0);
      expect(lastOnTheShelf.priceEndsAboveLineEnd).toBeGreaterThanOrEqual(0);
      expect(lastOnTheShelf.priceEndsAboveLineEnd).toBeLessThan(8);
      expect(new Set(onTheShelf.slice(0, 2).map((dish) => dish.priceTop)).size).toBe(1);
      expect(new Set(onTheShelf.slice(2, 4).map((dish) => dish.priceTop)).size).toBe(1);
      for (const dish of fresh) {
        expect(dish.priceEndsAboveLineEnd, dish.name).toBeGreaterThanOrEqual(0);
        expect(dish.priceEndsAboveLineEnd, dish.name).toBeLessThan(8);
      }
    } else {
      expect(lastOnTheShelf.wordsUnderLine).toBeGreaterThan(5);
      for (const row of [onTheShelf, fresh]) {
        expect(new Set(row.map((dish) => dish.nameTop)).size, 'the names of a row start on one level').toBe(1);
        expect(new Set(row.map((dish) => dish.priceTop)).size, 'the prices of a row stand on one level').toBe(1);
      }
    }

    const tiles = await page.locator('.o-la').evaluateAll((items) => items.map((tile) => [getComputedStyle(tile).backgroundColor, getComputedStyle(tile.querySelector('.ten')).color, tile.querySelector('.vong img').complete]));
    expect(tiles).toEqual([[CHARCOAL, CREAM, true], [LAMP_AMBER, CHARCOAL, true], [COPPER, WHITE, true], [LAMP_AMBER, CHARCOAL, true], [COPPER, WHITE, true], [CHARCOAL, CREAM, true]]);
    const tileHeights = await page.locator('.la-o > li').evaluateAll((items) => items.map((tile) => Math.round(tile.getBoundingClientRect().height * 10) / 10));
    expect(new Set(tileHeights).size, `the six tiles are one height: ${tileHeights}`).toBe(1);
    const tag = page.locator('.the-gia');
    await expect(tag).toHaveText('+10.000đ');
    expect([await style(page, '.the-gia', 'backgroundColor'), await style(page, '.the-gia', 'color')]).toEqual([LAMP_AMBER, CHARCOAL]);
    expect(await style(page, '.the-gia', 'transform')).toMatch(/^matrix\(0\.99\d+, 0\.12\d+/);
    const [grid, twoCups, pin, facts] = await Promise.all(['.la-o', '.hai-ly', '.ban-do', '.ds'].map(box));
    if (phone) {
      expect(twoCups.y).toBeGreaterThan(grid.y + grid.height);
      expect(pin.y).toBeGreaterThan(facts.y + facts.height);
    } else {
      expect(twoCups.x).toBeGreaterThan(grid.x + grid.width);
      expect(pin.x).toBeGreaterThan(facts.x + facts.width);
    }
    await expect(page.locator('.hai-ly')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.ban-do')).toHaveAttribute('alt', '');
    await expect(page.locator('.ds li svg')).toHaveCount(3);

    const closing = await page.evaluate((inkFoot) => {
      const band = document.querySelector('.ke-cuoi').getBoundingClientRect();
      const footTop = document.querySelector('.chan-nen').getBoundingClientRect().top;
      const line = parseFloat(getComputedStyle(document.querySelector('.ke-cuoi')).borderBottomWidth);
      return { shown: [...document.querySelectorAll('.ke-cuoi li')].filter((item) => item.getClientRects().length).length, lineEndsOnFoot: Math.abs(band.bottom - footTop), cupInkAboveLine: [...document.querySelectorAll('.ke-cuoi .ly')].filter((cup) => cup.getClientRects().length).map((cup) => band.bottom - line - (cup.getBoundingClientRect().bottom - cup.getBoundingClientRect().height * inkFoot)) };
    }, CUP_INK_FOOT_FROM_BOTTOM);
    expect(closing.shown).toBe(phone ? 2 : 3);
    expect(closing.lineEndsOnFoot).toBeLessThan(0.5);
    for (const gap of closing.cupInkAboveLine) {
      expect(gap).toBeGreaterThan(-1.5);
      expect(gap).toBeLessThan(0.5);
    }

    await expect(page.locator('.tren nav')).toBeVisible({ visible: !phone });
    await expect(page.locator('.day')).toBeVisible({ visible: phone });
    await expect(page.locator('header button, header [aria-expanded], header details')).toHaveCount(0);
  });
  test('menu', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await page.goto('thuc-don.html');
    await settled(page);
    expect(await size(page, 'h1 .dap', 'fontSize')).toBeCloseTo(phone ? 35.88 : 66, 1);
    expect(await size(page, 'h1 .goi', 'fontSize')).toBeCloseTo(phone ? 31.98 : 54, 1);
    expect(await style(page, 'h1 .goi', 'fontFamily')).toMatch(/^"Patrick Hand"/);
    expect([await style(page, 'h1 .dap', 'color'), await style(page, 'h1 .dap', 'backgroundColor')]).toEqual([CREAM, COPPER]);
    await expectLeaf(page, 'h1 .dap');
    await expectLeaf(page, '.chips .nut');
    await expectLeaf(page, '.n .nhom');
    const chips = await page.locator('.chips a').evaluateAll((items) => items.map((chip) => { const r = chip.getBoundingClientRect(); return { top: Math.round(r.top), left: r.left, right: r.right }; }));
    expect(chips).toHaveLength(10);
    expect(new Set(chips.map((chip) => chip.top)).size).toBe(phone ? 4 : 2);
    for (const chip of chips) {
      expect(chip.left).toBeGreaterThanOrEqual(phone ? 20 : 80);
      expect(chip.right).toBeLessThanOrEqual(phone ? 370 : 1360);
    }
    const tiles = await page.locator('.n .nhom').evaluateAll((items) => items.map((tile) => [getComputedStyle(tile).backgroundColor, getComputedStyle(tile).color]));
    expect(tiles).toEqual([[CHARCOAL, CREAM], [COPPER, WHITE], [LAMP_AMBER, CHARCOAL], [CHARCOAL, CREAM], [COPPER, WHITE], [LAMP_AMBER, CHARCOAL], [CHARCOAL, CREAM], [COPPER, WHITE], [LAMP_AMBER, CHARCOAL], [CHARCOAL, CREAM]]);
    expect(await style(page, '.n .nhom', 'fontSize')).toBe(phone ? '28px' : '38px');
    expect(await style(page, '.n .nhom', 'fontFamily')).toMatch(/^Philosopher/);
    const heads = await page.locator('.dau-nhom').evaluateAll((items) => items.filter((head) => head.querySelector('.en')).map((head) => { const [tile, other] = [head.querySelector('.nhom').getBoundingClientRect(), head.querySelector('.en').getBoundingClientRect()]; return { beside: other.left >= tile.right, onItsLine: other.bottom <= tile.bottom + 1 && other.top >= tile.top, smaller: parseFloat(getComputedStyle(head.querySelector('.en')).fontSize) < parseFloat(getComputedStyle(head.querySelector('.nhom')).fontSize) * 0.6 }; }));
    expect(heads.length).toBeGreaterThanOrEqual(8);
    for (const head of heads) expect(head).toEqual({ beside: true, onItsLine: true, smaller: true });

    expect(await style(page, '.dong .vong', 'width')).toBe(phone ? '52px' : '64px');
    const rows = await page.locator('.dong').evaluateAll((items) => items.map((row) => {
      const [box, ring, words, price] = [row.getBoundingClientRect(), row.querySelector('.vong').getBoundingClientRect(), row.querySelector('.chu').getBoundingClientRect(), row.querySelector('.gia').getBoundingClientRect()];
      const cs = getComputedStyle(row);
      return { name: row.querySelector('.ten').textContent, baseLine: `${cs.borderBottomWidth} ${cs.borderBottomStyle}`, ringAboveBaseLine: box.bottom - parseFloat(cs.borderBottomWidth) - ring.bottom, ringLeft: ring.left - box.left, wordsAfterRing: words.left - ring.right, priceRight: box.right - price.right, priceAfterWords: price.left - words.right, price: row.querySelector('.gia').textContent, coreLoaded: row.querySelector('.vong img').naturalWidth > 0 };
    }));
    expect(rows).toHaveLength(53);
    for (const row of rows) {
      expect(row.baseLine, row.name).toBe('2px dotted');
      expect(Math.abs(row.ringAboveBaseLine), row.name).toBeLessThan(0.5);
      expect(Math.abs(row.ringLeft), row.name).toBeLessThan(0.5);
      expect(row.wordsAfterRing, row.name).toBeGreaterThan(8);
      expect(Math.abs(row.priceRight), row.name).toBeLessThan(0.5);
      expect(row.priceAfterWords, row.name).toBeGreaterThanOrEqual(0);
      expect(row.coreLoaded, row.name).toBe(true);
    }
    expect(rows.filter((row) => row.price.startsWith('+')).map((row) => row.price)).toEqual(Array(6).fill('+10.000đ'));
    const [a, b, c, d] = await Promise.all(['#tra-sua', '#tra-trai-cay', '#matcha', '#topping'].map((s) => page.locator(s).boundingBox()));
    const groupsInReadingOrder = await page.locator('.cot .n').evaluateAll((groups) => groups.map((group) => group.id));
    expect(groupsInReadingOrder).toEqual(['tra-sua', 'tra-trai-cay', 'matcha', 'topping', 'ca-phe-phin', 'cold-brew', 'da-xay', 'khong-tra', 'cacao', 'do-an-kem']);
    expect(b.x).toBe(a.x);
    expect(b.y).toBeGreaterThan(a.y + a.height - 1);
    expect(c.y).toBeGreaterThan(b.y + b.height - 1);
    if (phone) {
      expect(d.x).toBe(a.x);
      expect(d.y).toBeGreaterThan(c.y + c.height - 1);
    } else {
      expect(d.y, 'the fourth group opens the second side, level with the first').toBe(a.y);
      expect(d.x).toBeCloseTo(a.x + a.width + 90, 0);
      expect(d.width).toBeCloseTo(a.width, 0);
      expect(b.y - (a.y + a.height)).toBeCloseTo(60, 0);
      const sides = await page.locator('.cot > .ben').evaluateAll((items) => items.map((side) => ({ groups: side.querySelectorAll('.n').length, end: side.lastElementChild.getBoundingClientRect().bottom + scrollY })));
      expect(sides.map((side) => side.groups)).toEqual([3, 7]);
      expect(Math.abs(sides[0].end - sides[1].end), 'the two sides end near each other').toBeLessThan(200);
    }
    const legend = await page.locator('.chu-giai > li').evaluateAll((items) => items.map((item) => { const r = item.getBoundingClientRect(); return { words: item.textContent.trim(), middle: r.top + r.height / 2, left: r.left, right: r.right }; }));
    expect(legend.map((entry) => entry.words)).toEqual(['Nên thử', 'Mới Món mới']);
    expect(Math.abs(legend[0].middle - legend[1].middle)).toBeLessThan(1.5);
    expect(legend[1].left).toBeGreaterThan(legend[0].right + 8);
    await expect(page.locator('.chu-giai .nhan-giot')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.ke-cuoi li:visible')).toHaveCount(phone ? 2 : 3);
  });
});

const bannerOf = (page) =>
  page.evaluate(() => {
    const rect = (e) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
    const seenWords = [...document.querySelectorAll('.mo-dau .goi, .mo-dau .dap, .mo-dau .cau, .mo-dau .nut')].map(rect);
    const picture = document.querySelector('.mat-tien');
    const bar = document.querySelector('.day');
    const linesOf = (element) => {
      const tops = new Set();
      const walk = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(walk.currentNode);
        for (const r of range.getClientRects()) if (r.width > 1) tops.add(Math.round(r.top));
      }
      return tops.size;
    };
    const sizeOf = (element) => parseFloat(getComputedStyle(element).fontSize);
    return {
      window: { width: document.documentElement.clientWidth, height: innerHeight },
      head: rect(document.querySelector('.tren')),
      banner: rect(document.querySelector('.mo-dau')),
      scene: rect(document.querySelector('.canh')),
      picture: rect(picture),
      pictureShape: Number(picture.getAttribute('width')) / Number(picture.getAttribute('height')),
      words: { left: Math.min(...seenWords.map((r) => r.left)), right: Math.max(...seenWords.map((r) => r.right)), top: Math.min(...seenWords.map((r) => r.top)), bottom: Math.max(...seenWords.map((r) => r.bottom)) },
      answerLines: new Set([...document.querySelector('.mo-dau .dap').getClientRects()].map((r) => Math.round(r.top))).size,
      callLines: linesOf(document.querySelector('.mo-dau .goi')),
      answerSize: sizeOf(document.querySelector('.mo-dau .dap')),
      answerSizesBelow: [...document.querySelectorAll('h2.dap')].map(sizeOf),
      buttonRows: new Set([...document.querySelectorAll('.mo-dau .nut')].map((button) => Math.round(button.getBoundingClientRect().top))).size,
      barTop: bar && getComputedStyle(bar).display !== 'none' && getComputedStyle(bar).position === 'sticky' ? bar.getBoundingClientRect().top : innerHeight,
      rem: parseFloat(getComputedStyle(document.documentElement).fontSize),
      contentCut: document.querySelector('.mo-dau .loi').scrollHeight > document.querySelector('.mo-dau .loi').clientHeight + 1,
    };
  });

/** The three tests of the banner open more than fifty pages each: about 23 s, and more while the computer is busy. */
const MANY_PAGES_MS = 90_000;
const SIDE_BY_SIDE_FROM = { width: 760, widthToHeight: 6 / 5 };
const LEAST_SCENE_UNDER_THE_WORDS_REM = 9;
const SHOP_FRONT_LEAST_HEIGHT_REM = 28;

test('the banner of a window at least 6:5 and 760 px wide: with the header it is the first screen, down to the bar where a bar sticks; the shop front fills its height at the right and its picture spans the window, so the lawn reaches the left edge; the words stand top left, each of the call and the answer on one line, and touch neither the shop nor the terrace', async ({ page }, testInfo) => {
  test.setTimeout(MANY_PAGES_MS);
  test.skip(isPhone(testInfo), 'sizes are set here, once is enough');
  for (const [width, height] of [[1280, 720], [1440, 900], [1920, 1080], [2560, 1440], [1024, 768], [900, 700], [900, 750], [1200, 675], [1200, 1000], [1440, 1080], [1600, 1000], [3840, 1080], [3840, 2160], [899, 700], [800, 640]]) {
    expect(width >= SIDE_BY_SIDE_FROM.width && width / height >= SIDE_BY_SIDE_FROM.widthToHeight, `${width} x ${height}`).toBe(true);
    await page.setViewportSize({ width, height });
    for (const f of ['index.html', 'en/index.html', `${FILLED}index.html`, `${EMPTY}en/index.html`]) {
      await page.goto(f);
      await settled(page);
      const b = await bannerOf(page);
      const at = `${f} at ${width} x ${height}`;
      expect(b.head.top, at).toBe(0);
      expect(b.banner.top, at).toBeCloseTo(b.head.bottom, 0);
      expect(Math.abs(b.barTop - (width >= 900 ? height : height - 4.5 * b.rem)), at).toBeLessThanOrEqual(0.5);
      expect(b.banner.bottom, at).toBeLessThanOrEqual(b.barTop + 0.5);
      expect(b.barTop - b.banner.bottom, at).toBeLessThanOrEqual(1);
      expect(b.banner.left, at).toBe(0);
      expect(b.banner.width, at).toBe(width);
      expect(b.scene, at).toEqual(b.banner);
      expect(b.picture.height, at).toBeCloseTo(b.banner.height, 0);
      expect(b.picture.bottom, at).toBeCloseTo(b.banner.bottom, 0);
      expect(b.picture.right, at).toBeCloseTo(width, 0);
      expect(b.picture.width, at).toBeCloseTo(Math.max(width, b.picture.height * b.pictureShape), 0);
      expect(b.picture.left, at).toBeLessThanOrEqual(0.5);
      const shopFrontLeft = width - b.banner.height * SHOP_FRONT_SHARE_OF_HEIGHT;
      const terraceTop = b.banner.top + b.banner.height * TERRACE_STARTS_AT;
      expect(b.words.right, at).toBeLessThan(shopFrontLeft - 16);
      expect(b.words.bottom, at).toBeLessThan(terraceTop);
      expect(b.words.top, at).toBeGreaterThan(b.head.bottom);
      expect(b.words.top, at).toBeLessThan(b.banner.top + b.banner.height * 0.12);
      const pageMargin = width >= 900 ? Math.min(Math.max(3 * b.rem, width * 0.05556), 5 * b.rem) : 2.5 * b.rem;
      expect(b.words.left, at).toBeCloseTo(Math.max(pageMargin, width / 2 - 40 * b.rem), 0);
      expect(b.answerLines, at).toBe(1);
      expect(b.callLines, at).toBe(1);
      expect(b.contentCut, at).toBe(false);
    }
  }
});

test('a window wider than the shop-front drawing: the shop holds to the right edge and the lawn runs on to the left edge of the banner, so no empty band stands beside the drawing', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'wide screens');
  const LAWN_GREEN = '#A3C77A';
  const PAVING_STONE = '#D8CFC0';
  const MIDDLE_OF_THE_LAWN = 847 / 900;
  const PLAIN_PAVING_BY_THE_RIGHT_EDGE = { fromRight: (1600 - 1570) / 900, fromTop: 866 / 900 };
  const pixelAt = (spot) => page.screenshot({ clip: { ...spot, width: 1, height: 1 } });
  const coverWindowWith = (colour) =>
    page.evaluate((paint) => {
      const sheet = document.createElement('div');
      Object.assign(sheet.style, { position: 'fixed', left: '0', top: '0', width: '100%', height: '100%', zIndex: '99', background: paint });
      document.body.append(sheet);
    }, colour);
  for (const [width, height] of [[1280, 720], [1366, 768], [1920, 940], [1920, 1080], [3440, 1440]]) {
    await page.setViewportSize({ width, height });
    await page.goto('index.html');
    await settled(page);
    const b = await bannerOf(page);
    const at = `${width} x ${height}`;
    expect(b.picture.height * b.pictureShape, at).toBeLessThan(width - 100);
    expect(b.picture.left, at).toBe(0);
    expect(b.picture.width, at).toBe(width);
    const onTheLawnAtTheLeftEdge = { x: 1, y: Math.round(b.picture.top + b.picture.height * MIDDLE_OF_THE_LAWN) };
    const onThePavingAtTheRightEdge = { x: Math.round(width - b.picture.height * PLAIN_PAVING_BY_THE_RIGHT_EDGE.fromRight), y: Math.round(b.picture.top + b.picture.height * PLAIN_PAVING_BY_THE_RIGHT_EDGE.fromTop) };
    const seenAtTheLeft = await pixelAt(onTheLawnAtTheLeftEdge);
    const seenAtTheRight = await pixelAt(onThePavingAtTheRightEdge);
    await coverWindowWith(LAWN_GREEN);
    expect(seenAtTheLeft.equals(await pixelAt(onTheLawnAtTheLeftEdge)), `the left edge of the banner at ${at} is lawn green`).toBe(true);
    await coverWindowWith(PAVING_STONE);
    expect(seenAtTheRight.equals(await pixelAt(onThePavingAtTheRightEdge)), `the paving of the shop front stands by the right edge at ${at}`).toBe(true);
  }
});

test('the banner is never taller than about 1100 px; in a low window that shows the words beside the shop front, the drawing keeps 28 rem of height and the banner runs below the first screen, so its words are never cut and never touch the drawing', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'sizes are set here, once is enough');
  await page.setViewportSize({ width: 1440, height: 1400 });
  await page.goto('index.html');
  await settled(page);
  const tallAndNearlySquare = await bannerOf(page);
  expect(tallAndNearlySquare.banner.height).toBe(1100);
  expect(tallAndNearlySquare.scene.bottom).toBe(tallAndNearlySquare.banner.bottom);
  expect(tallAndNearlySquare.scene.top).toBeGreaterThanOrEqual(tallAndNearlySquare.words.bottom);
  await page.setViewportSize({ width: 1700, height: 1400 });
  await page.goto('index.html');
  await settled(page);
  const tallAndWide = await bannerOf(page);
  expect(tallAndWide.rem).toBeCloseTo(17.445, 2);
  expect(tallAndWide.banner.height).toBeCloseTo(68.75 * tallAndWide.rem, 0);
  expect(tallAndWide.banner.bottom).toBeLessThan(1400 - 80);
  expect(tallAndWide.picture.height).toBeCloseTo(tallAndWide.banner.height, 0);
  expect(tallAndWide.picture.right).toBeCloseTo(1700, 0);
  expect(tallAndWide.words.right).toBeLessThan(1700 - tallAndWide.banner.height * SHOP_FRONT_SHARE_OF_HEIGHT);
  for (const [width, height] of [[1280, 420], [900, 360], [932, 430], [1920, 500], [844, 390], [760, 400]]) {
    await page.setViewportSize({ width, height });
    for (const f of ['index.html', 'en/index.html']) {
      await page.goto(f);
      await settled(page);
      const low = await bannerOf(page);
      const at = `${f} at ${width} x ${height}`;
      expect(low.contentCut, at).toBe(false);
      expect(low.banner.bottom, at).toBeGreaterThan(height);
      expect(low.scene, at).toEqual(low.banner);
      expect(low.picture.height, at).toBeCloseTo(SHOP_FRONT_LEAST_HEIGHT_REM * low.rem, 0);
      expect(low.banner.height, at).toBeGreaterThanOrEqual(low.picture.height - 0.5);
      expect(low.banner.height, at).toBeLessThan(low.picture.height + 60);
      expect(low.picture.bottom, at).toBeCloseTo(low.banner.bottom, 0);
      expect(low.picture.right, at).toBeCloseTo(width, 0);
      expect(low.answerLines, at).toBe(1);
      expect(low.callLines, at).toBe(1);
      expect(low.words.right, at).toBeLessThan(width - low.picture.height * SHOP_FRONT_SHARE_OF_HEIGHT - 16);
      expect(low.words.bottom, at).toBeLessThan(low.picture.top + low.picture.height * TERRACE_STARTS_AT + 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), at).toBe(true);
    }
  }
});

test('the banner of a phone, an upright tablet or a nearly square window: the words first, then the shop front in the rest of the first screen, never smaller than 9 rem and its ground never behind the bar; only a low window held sideways, where the words fill the screen, gives the drawing a screen of its own below them', async ({ page }) => {
  test.setTimeout(MANY_PAGES_MS);
  const FIRST_SCREEN_HOLDS_IT = true;
  const DRAWING_ON_ITS_OWN_SCREEN = false;
  const windows = [
    [390, 844, FIRST_SCREEN_HOLDS_IT], [430, 932, FIRST_SCREEN_HOLDS_IT], [390, 664, FIRST_SCREEN_HOLDS_IT], [375, 667, FIRST_SCREEN_HOLDS_IT], [360, 640, FIRST_SCREEN_HOLDS_IT], [320, 640, FIRST_SCREEN_HOLDS_IT], [320, 568, FIRST_SCREEN_HOLDS_IT],
    [600, 900, FIRST_SCREEN_HOLDS_IT], [768, 1024, FIRST_SCREEN_HOLDS_IT], [700, 700, FIRST_SCREEN_HOLDS_IT], [899, 750, FIRST_SCREEN_HOLDS_IT], [1000, 900, FIRST_SCREEN_HOLDS_IT], [1440, 1201, FIRST_SCREEN_HOLDS_IT],
    [667, 375, DRAWING_ON_ITS_OWN_SCREEN], [740, 360, DRAWING_ON_ITS_OWN_SCREEN], [720, 540, DRAWING_ON_ITS_OWN_SCREEN],
  ];
  for (const [width, height, firstScreenHoldsIt] of windows) {
    expect(width < SIDE_BY_SIDE_FROM.width || width / height < SIDE_BY_SIDE_FROM.widthToHeight, `${width} x ${height}`).toBe(true);
    await page.setViewportSize({ width, height });
    for (const f of ['index.html', 'en/index.html', `${FILLED}index.html`, `${EMPTY}index.html`]) {
      await page.goto(f);
      await settled(page);
      const b = await bannerOf(page);
      const at = `${f} at ${width} x ${height}`;
      const px = b.rem / 16;
      expect(b.banner.top, at).toBeCloseTo(b.head.bottom, 0);
      expect(b.words.top, at).toBeGreaterThanOrEqual(b.head.bottom);
      expect(b.scene.top, at).toBeGreaterThanOrEqual(b.words.bottom);
      expect(b.scene.bottom, at).toBeCloseTo(b.banner.bottom, 0);
      expect(b.scene.left, at).toBe(0);
      expect(b.scene.width, at).toBe(width);
      expect(b.picture.height, at).toBeCloseTo(b.scene.height, 0);
      expect(b.picture.bottom, at).toBeCloseTo(b.scene.bottom, 0);
      expect(b.picture.right, at).toBeCloseTo(width, 0);
      expect(b.picture.width, at).toBeCloseTo(Math.max(width, b.picture.height * b.pictureShape), 0);
      expect(b.picture.left, at).toBeLessThanOrEqual(0.5);
      const lowAndSideways = height < 600 && width >= height;
      const leastScene = lowAndSideways ? Math.max(300 * px, Math.min(width * 0.5625, Math.round(b.barTop), 480 * px)) : LEAST_SCENE_UNDER_THE_WORDS_REM * b.rem;
      expect(b.scene.height, at).toBeGreaterThanOrEqual(leastScene - 0.5);
      expect(b.scene.top + leastScene <= b.barTop, at).toBe(firstScreenHoldsIt);
      if (firstScreenHoldsIt) {
        expect(b.banner.bottom, at).toBeLessThanOrEqual(b.barTop + 0.5);
        expect(b.barTop - b.banner.bottom, at).toBeLessThanOrEqual(1);
      } else {
        expect(b.scene.height, at).toBeCloseTo(leastScene, 0);
        expect(b.banner.bottom, at).toBeGreaterThan(height);
      }
      expect(b.words.left, at).toBeGreaterThanOrEqual(16);
      expect(b.words.right, at).toBeLessThanOrEqual(width - 16);
      expect(b.answerLines, at).toBe(1);
      expect(b.callLines, at).toBe(1);
      expect(b.contentCut, at).toBe(false);
    }
  }
});

test('the answer of the banner leads the page: in every window it is one line and at least as large as each answer below it, in both languages', async ({ page }, testInfo) => {
  test.setTimeout(MANY_PAGES_MS);
  test.skip(isPhone(testInfo), 'sizes are set here, once is enough');
  for (const [width, height] of [[320, 640], [390, 844], [600, 900], [768, 1024], [760, 633], [900, 700], [900, 750], [900, 751], [1024, 768], [1200, 1000], [1200, 1001], [1280, 665], [1280, 1100], [1440, 900], [1440, 1201], [1920, 1080], [2560, 1440], [3840, 1080]]) {
    await page.setViewportSize({ width, height });
    for (const f of ['index.html', 'en/index.html', `${FILLED}index.html`]) {
      await page.goto(f);
      await settled(page);
      const b = await bannerOf(page);
      const at = `${f} at ${width} x ${height}`;
      expect(b.answerLines, at).toBe(1);
      expect(b.callLines, at).toBe(1);
      expect(b.answerSizesBelow.length, at).toBeGreaterThanOrEqual(5);
      expect(Math.max(...b.answerSizesBelow), at).toBeLessThanOrEqual(b.answerSize + 0.01);
    }
  }
});

test('the first screen of the two project windows: a phone shows the ground of the shop front just above its bar, a wide window down to its last pixel', async ({ page }, testInfo) => {
  await page.goto('index.html');
  await settled(page);
  const b = await bannerOf(page);
  if (isPhone(testInfo)) {
    expect(Math.abs(b.barTop - 772)).toBeLessThanOrEqual(0.5);
    expect(b.banner.bottom).toBe(772);
    expect(b.banner.bottom).toBeLessThanOrEqual(b.barTop);
    expect(b.scene.height).toBeGreaterThan(380);
  } else {
    expect(b.barTop).toBe(900);
    expect(b.banner.bottom).toBe(900);
    expect(b.scene.height).toBe(796);
  }
  expect(b.buttonRows).toBe(1);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('the shop front is asked for at once, with its box known before it arrives: not lazy, its size from the drawing itself, a name in both languages', async ({ page }) => {
  for (const [f, name] of [['index.html', 'Hình vẽ mặt tiền quán Oola Ecopark, bên cạnh là khoảng sân vườn'], ['en/index.html', 'Drawing of the front of Oola Ecopark, with its garden terrace beside it']]) {
    await page.goto(f);
    const picture = page.getByRole('img', { name });
    await expect(picture).toHaveCount(1);
    await expect(picture).toHaveClass('mat-tien');
    await expect(picture).not.toHaveAttribute('loading', /.*/);
    await expect(picture).toHaveAttribute('fetchpriority', 'high');
    const shape = await picture.evaluate(async (img) => { await img.decode(); return { attributes: [Number(img.getAttribute('width')), Number(img.getAttribute('height'))], natural: [img.naturalWidth, img.naturalHeight] }; });
    expect(shape.attributes).toEqual([1600, 900]);
    expect(shape.natural[0] / shape.natural[1]).toBeCloseTo(shape.attributes[0] / shape.attributes[1], 2);
  }
});

test('the dish of the day is one screen, its button included, in both languages: a wide window from 700 px high holds the whole block, a lower one and a phone still show the whole button; the button covers less than two thirds of the ground of the answer above it', async ({ page }, testInfo) => {
  for (const [width, height] of isPhone(testInfo) ? [[390, 844], [430, 932], [390, 664], [375, 667], [360, 640], [320, 640]] : [[1440, 900], [1440, 789], [1366, 768], [1366, 650], [1280, 800], [1280, 720], [1280, 633], [1536, 864], [1536, 730], [900, 700], [1024, 768], [1920, 1080], [1920, 950], [2560, 1440], [2560, 1300]]) {
    await page.setViewportSize({ width, height });
    for (const f of ['index.html', 'en/index.html']) {
      await page.goto(f);
      await settled(page);
      await page.locator('.mon-ngay').evaluate((section) => section.scrollIntoView({ block: 'start', behavior: 'instant' }));
      const at = `${f} at ${width} x ${height}`;
      const seen = await page.evaluate(() => {
        const rect = (selector) => { const r = document.querySelector(selector).getBoundingClientRect(); return { top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
        return { section: rect('.mon-ngay'), answer: rect('.mon-ngay .dap'), button: rect('.doi-mon'), barTop: rect('.day').height ? rect('.day').top : innerHeight };
      });
      expect(Math.abs(seen.section.top), at).toBeLessThanOrEqual(1);
      expect(seen.button.height, at).toBeGreaterThanOrEqual(44);
      expect(seen.button.bottom, at).toBeLessThanOrEqual(seen.barTop - 8);
      expect(seen.answer.height, at).toBeGreaterThan(seen.button.height);
      expect((seen.button.width * seen.button.height) / (seen.answer.width * seen.answer.height), at).toBeLessThan(2 / 3);
      if (width >= 900 && height >= 700) expect(seen.section.height, at).toBeLessThanOrEqual(height + 0.5);
    }
  }
});

// Regression: a picture once lay over the two buttons of a wide screen.
test('nothing lies over a link or a button: a tap at its middle reaches it', async ({ page }, testInfo) => {
  const widths = isPhone(testInfo) ? [320, 390, 600, 844] : [900, 1024, 1440, 1920];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const u of [`${REAL}index.html`, `${REAL}thuc-don.html`, `${FILLED}index.html`]) {
      await page.goto(u);
      const covered = await page.evaluate(() => {
        const out = [];
        for (const e of document.querySelectorAll('a[href], button')) {
          if (e.matches('.skip') || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') continue;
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
  const seenAt = async (width, height) => {
    await page.setViewportSize({ width, height });
    await page.goto('index.html');
    return page.evaluate(() => ({ root: parseFloat(getComputedStyle(document.documentElement).fontSize), share: document.querySelector('.oola-lon').getBoundingClientRect().width / innerWidth, answer: parseFloat(getComputedStyle(document.querySelector('h2.dap')).fontSize), head: document.querySelector('.tren').getBoundingClientRect().height }));
  };
  const sameHeight = [];
  for (const width of [1440, 1920, 2560, 3840]) sameHeight.push(await seenAt(width, 1080));
  expect(sameHeight[0].root).toBe(16);
  for (let i = 1; i < sameHeight.length; i++) {
    expect(sameHeight[i].root).toBeGreaterThan(sameHeight[i - 1].root + 2);
    expect(sameHeight[i].head / sameHeight[i].root).toBeCloseTo(6.5, 1);
  }
  for (const s of sameHeight) expect(s.share).toBeGreaterThan(0.3);
  const sameShape = [];
  for (const [width, height] of [[1440, 810], [1920, 1080], [2560, 1440], [3840, 2160]]) sameShape.push(await seenAt(width, height));
  expect(sameShape[0].answer).toBe(66);
  for (let i = 1; i < sameShape.length; i++) expect(sameShape[i].answer, 'a larger screen of the same shape shows larger answers').toBeGreaterThan(sameShape[i - 1].answer + 8);
  for (const s of sameShape) expect(s.answer / s.root).toBeCloseTo(4.125, 2);
});

test('the toppings stand on tiles of one height, whatever the length of a name, the language or the width', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'sizes are set here, once is enough');
  for (const width of [320, 390, 600, 768, 900, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const f of ['index.html', 'en/index.html', `${FILLED}index.html`, `${FILLED}en/index.html`]) {
      await page.goto(f);
      await settled(page);
      const tiles = await page.locator('.la-o > li').evaluateAll((items) => items.map((tile) => { const r = tile.getBoundingClientRect(); return { height: Math.round(r.height * 10) / 10, wordsInside: tile.querySelector('.chu').getBoundingClientRect().bottom <= r.bottom + 0.5, ringInside: tile.querySelector('.vong').getBoundingClientRect().top >= r.top - 0.5 }; }));
      expect(tiles.length, `${f} at ${width}`).toBeGreaterThanOrEqual(2);
      expect(new Set(tiles.map((tile) => tile.height)).size, `${f} at ${width}: ${tiles.map((tile) => tile.height)}`).toBe(1);
      for (const tile of tiles) expect(tile, `${f} at ${width}`).toMatchObject({ wordsInside: true, ringInside: true });
    }
  }
});

test('a new dish that nobody has drawn yet stands on its line as an empty ring, and its name starts level with the names beside it', async ({ page }, testInfo) => {
  await page.goto(`${FILLED}index.html`);
  await settled(page);
  const fresh = await page.locator('.ba .mon-dung').evaluateAll((dishes) => dishes.map((dish) => {
    const shelf = dish.querySelector('.san');
    const ring = shelf.querySelector('.vong.rong');
    const line = parseFloat(getComputedStyle(shelf, '::after').height);
    return { name: dish.querySelector('.ten').textContent, drawn: [...shelf.children].map((child) => child.className), nameTop: Math.round(dish.querySelector('.ten').getBoundingClientRect().top + scrollY), shelfBottom: Math.round(shelf.getBoundingClientRect().bottom + scrollY), shelfHeight: Math.round(shelf.getBoundingClientRect().height), ringOnTheLine: ring ? Math.abs(shelf.getBoundingClientRect().bottom - line - ring.getBoundingClientRect().bottom) : null, ringWidth: ring ? ring.getBoundingClientRect().width : null, ringIsRound: ring ? Math.abs(ring.getBoundingClientRect().width - ring.getBoundingClientRect().height) < 0.5 : null, price: dish.querySelector('.gia')?.textContent ?? null };
  }));
  expect(fresh.map((dish) => dish.name)).toEqual(['Ly Thử Một', 'Ly Thử Hai', 'Ly Thử Ba']);
  expect(fresh.map((dish) => dish.drawn)).toEqual([['ly', 'ruot'], ['ly', 'ruot'], ['vong rong']]);
  expect(fresh.map((dish) => dish.price)).toEqual(['35.000đ', '38.000đ', null]);
  const undrawn = fresh[2];
  expect(undrawn.ringOnTheLine).toBeLessThan(0.75);
  expect(undrawn.ringIsRound).toBe(true);
  expect(undrawn.ringWidth).toBeGreaterThanOrEqual(isPhone(testInfo) ? 70 : 125);
  if (!isPhone(testInfo)) {
    expect(new Set(fresh.map((dish) => dish.nameTop)).size).toBe(1);
    expect(new Set(fresh.map((dish) => dish.shelfBottom)).size).toBe(1);
    expect(new Set(fresh.map((dish) => dish.shelfHeight)).size).toBe(1);
  }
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
