// Pan and the map that turns over. ISTQB: state transitions (turning, stopped, a side chosen, off the screen, hidden tab,
// the focus on the card), boundary values of the five seconds and of the window (the three layouts change at 352, 768 and
// 1100 px), a decision table (script or none, less motion or not) and both languages.
import AxeBuilder from '@axe-core/playwright';
import { test, expect, FILLED, isPhone, settled, shopTime } from './fixtures.js';

const HOMES = [
  { file: 'index.html', vietnam: 'Việt Nam', stop: 'Dừng lật bản đồ', go: 'Cho bản đồ tự lật', maps: { vn: /^Bản đồ Việt Nam/, ep: /^Bản đồ Ecopark/ }, pan: /^Pan, cô chủ nhỏ/ },
  { file: 'en/index.html', vietnam: 'Vietnam', stop: 'Stop turning the map', go: 'Let the map turn by itself', maps: { vn: /^Map of Vietnam/, ep: /^Map of Ecopark/ }, pan: /^Pan, the little owner/ },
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
    await page.clock.runFor(20_000);
    expect(await sideShown(page), 'nobody has seen the card yet').toBe('vn');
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
    await page.clock.runFor(20_000);
    expect(await sideShown(page), 'off the screen it waits').toBe('vn');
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
        await page.clock.runFor(20_000);
        expect(await sideShown(page), `${name}, ${press}`).toBe(side);
      }
      await pause.click();
      await expect(pause).toHaveAccessibleName('Dừng lật bản đồ');
      await page.clock.runFor(4_999);
      expect(await sideShown(page), name).toBe(side);
      await page.clock.runFor(1);
      expect(await sideShown(page), name).toBe(other);
      await pause.click();
      await page.clock.runFor(20_000);
      expect(await sideShown(page), `${name}, stopped`).toBe(other);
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
    await page.clock.runFor(20_000);
    expect(await sideShown(page)).toBe('vn');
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
    await page.clock.runFor(20_000);
    expect(await sideShown(page)).toBe('ep');
    await expect(licence(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-mat="vn"]')).toBeFocused();
    await page.clock.runFor(4_999);
    expect(await sideShown(page)).toBe('ep');
    await page.clock.runFor(1);
    expect(await sideShown(page)).toBe('vn');
  });
});

test.describe('a device that asks for less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('the map stands still until the guest asks; nothing is animated', async ({ page }) => {
    await page.clock.install({ time: shopTime('10:00') });
    await page.clock.pauseAt(shopTime('10:01'));
    await page.goto('index.html');
    await page.locator('.pan-the').evaluate((card) => card.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(page.locator('.pan-dung')).toHaveAccessibleName('Cho bản đồ tự lật');
    await page.clock.runFor(20_000);
    expect(await sideShown(page)).toBe('vn');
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

/** Words of the part that leave the window or their card, are cut, lie on other words or under a picture; pins that are covered. */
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
  for (const logo of section.querySelectorAll('.pan-ghim img')) {
    const r = logo.getBoundingClientRect();
    const top = coversAt(r.left + r.width / 2, r.top + r.height / 2);
    if (getComputedStyle(logo).visibility !== 'hidden' && top !== logo) out.push(`the pin ${logo.className} is under ${top?.className}`);
  }
  section.querySelector('.pan-nguoi').style.pointerEvents = '';
  return [...new Set(out)];
};

test.describe('no word and no pin is cut or covered, Hoàng Sa and Trường Sa stand on the card, on both sides, in both languages, also with the text at 200%', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  for (const width of [320, 351, 352, 360, 390, 767, 768, 1099, 1100, 1280, 1920]) {
    test(`${width} px`, async ({ page }, testInfo) => {
      test.skip(isPhone(testInfo), 'sizes are set here, once is enough');
      await page.setViewportSize({ width, height: 3000 }); // the whole part in one window, whatever the size of its text
      for (const { file } of HOMES) {
        await page.goto(file);
        await settled(page);
        for (const percent of [100, 200]) {
          await page.evaluate((p) => { document.documentElement.style.fontSize = p === 100 ? '' : `${p}%`; }, percent);
          for (const side of ['vn', 'ep']) {
            await page.locator(`[data-mat="${side}"]`).click();
            await part(page).evaluate((e) => e.scrollIntoView({ block: 'start', behavior: 'instant' }));
            const at = `${file} at ${width} px, ${percent}%, ${side}`;
            expect(await part(page).evaluate(faults), at).toEqual([]);
            // under 360 px other parts of the page are a little too wide at 200% (see layout.spec.js)
            if (width >= 360 || percent === 100) expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), at).toBeLessThanOrEqual(0);
            if (side === 'vn') {
              const names = await page.locator('.pan-dao b').evaluateAll((e) => e.map((b) => ({ name: b.textContent, size: parseFloat(getComputedStyle(b).fontSize), seen: b.checkVisibility({ visibilityProperty: true, opacityProperty: true }) })));
              expect(names.map((n) => [n.name, n.seen]), at).toEqual([['Hoàng Sa', true], ['Trường Sa', true]]);
              for (const n of names) expect(n.size, `${at}: ${n.name}`).toBeGreaterThanOrEqual((11 * percent) / 100);
            }
          }
        }
      }
    });
  }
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
