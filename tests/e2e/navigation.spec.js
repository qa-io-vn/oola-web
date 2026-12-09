// Navigation: the VI / EN switch both ways on every page, the nav links, the phone menu, the keyboard (skip link,
// a visible focus ring on every focusable element). ISTQB: state transitions (VI <-> EN, menu open <-> closed).
import { test, expect, PAGES, BUILDS, FILLED, atPage, openNav, isPhone } from './fixtures.js';

for (const [name, base] of Object.entries(BUILDS)) {
  test.describe(`${name} render: VI / EN switch`, () => {
    for (const p of PAGES) {
      test(`${p.file} -> ${p.twin} -> back`, async ({ page }) => {
        await page.goto(base + p.file);
        await openNav(page);
        const other = p.lang === 'vi' ? 'en' : 'vi';
        await expect(page.locator(`.lang a[hreflang="${p.lang}"]`)).toHaveAttribute('aria-current', 'true');
        await page.locator(`.lang a[hreflang="${other}"]`).click();
        await expect(page).toHaveURL(atPage(p.twin));
        await expect(page.locator('html')).toHaveAttribute('lang', other);
        await openNav(page);
        await page.locator(`.lang a[hreflang="${p.lang}"]`).click();
        await expect(page).toHaveURL(atPage(p.file));
      });
    }
  });
}

test('the nav links reach every page and mark the current one', async ({ page }) => {
  await page.goto('index.html');
  for (const p of PAGES.filter((x) => x.lang === 'vi')) {
    await openNav(page);
    await page.locator('.nav-panel nav a', { hasText: p.nav }).click();
    await expect(page).toHaveURL(atPage(p.file));
    await expect(page.locator('.nav-panel nav a[aria-current="page"]')).toHaveText(p.nav);
  }
});

test('the phone menu opens, closes with Escape and gives the focus back', async ({ page }, testInfo) => {
  test.skip(!isPhone(testInfo), 'phone only');
  await page.goto('index.html');
  const btn = page.locator('.menu-btn');
  await expect(page.locator('#site-nav')).toBeHidden();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await btn.click();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#site-nav')).toBeVisible();
  await expect(btn.locator('.sr-only')).toHaveText('Đóng danh mục');
  await page.keyboard.press('Escape');
  await expect(page.locator('#site-nav')).toBeHidden();
  await expect(btn).toBeFocused();
});

// ISTQB decision table: the script runs or not, on a phone. With it the button opens the panel (the test above);
// without it the panel is simply open, and no button shows that would do nothing.
test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('on a phone every page is still one tap away and there is no dead button', async ({ page }, testInfo) => {
    test.skip(!isPhone(testInfo), 'phone only');
    await page.goto('index.html');
    await expect(page.locator('.menu-btn')).toBeHidden();
    await expect(page.locator('#site-nav')).toBeVisible();
    await expect(page.locator('.lang a[hreflang="en"]')).toBeVisible();
    await page.locator('.nav-panel nav a', { hasText: 'Thực đơn' }).click();
    await expect(page).toHaveURL(atPage('thuc-don.html'));
  });
});

test.describe('keyboard', () => {
  test('the first Tab shows the skip link, which moves to the content', async ({ page }) => {
    await page.goto('index.html');
    await page.keyboard.press('Tab');
    const skip = page.locator('.skip');
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
  });
  for (const [name, base] of Object.entries(BUILDS)) {
    for (const f of ['index.html', 'thuc-don.html', 'tim-quan.html', 'en/index.html']) {
      test(`${name} ${f}: every Tab stop shows a focus ring of at least 2 px`, async ({ page }) => {
        await page.goto(base + f);
        const count = await page.evaluate(() => document.querySelectorAll('a[href], button').length);
        const seen = [];
        for (let i = 0; i < count + 2; i++) {
          await page.keyboard.press('Tab');
          const s = await page.evaluate(() => {
            const e = document.activeElement;
            if (!e || e === document.body) return null;
            const cs = getComputedStyle(e);
            const r = e.getBoundingClientRect();
            return { tag: e.tagName, text: (e.textContent || '').trim().slice(0, 30), style: cs.outlineStyle, width: parseFloat(cs.outlineWidth), visible: r.width > 0 && r.height > 0 };
          });
          if (!s) break;
          seen.push(s);
          expect(s.visible, JSON.stringify(s)).toBe(true);
          expect(s.style, JSON.stringify(s)).not.toBe('none');
          expect(s.width, JSON.stringify(s)).toBeGreaterThanOrEqual(2);
        }
        expect(seen.length).toBeGreaterThan(3);
      });
    }
  }
});

test('the menu page group links jump to their group (filled render)', async ({ page }) => {
  await page.goto(`${FILLED}thuc-don.html`);
  const links = page.locator('.side a');
  await expect(links).toHaveCount(3);
  await links.nth(2).click();
  await expect(page).toHaveURL(/#nhom-ba$/);
  await expect(page.locator('#nhom-ba')).toBeInViewport();
});
