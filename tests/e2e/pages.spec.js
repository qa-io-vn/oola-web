// Every page of both renders (the empty fixture and the filled fixture) at 1440 and 390 px (the two projects): loads
// cleanly, right language, one h1, the header and footer; and the 404. ISTQB: smoke and functional tests.
import { test, expect, PAGES, BUILDS, FILLED, BASE_PATH, atPage } from './fixtures.js';

for (const [name, base] of Object.entries(BUILDS)) {
  test.describe(`${name} render`, () => {
    for (const p of PAGES) {
      test(`${p.file} loads cleanly`, async ({ page, problems }) => {
        const res = await page.goto(base + p.file);
        expect(res.status()).toBe(200);
        await page.waitForLoadState('networkidle');
        await expect(page.locator('html')).toHaveAttribute('lang', p.lang);
        await expect(page.locator('h1')).toHaveCount(1);
        await expect(page.locator('h1')).toBeVisible();
        await expect(page.locator('.site-header .logo')).toBeVisible();
        await expect(page.locator('.site-footer')).toBeVisible();
        await expect(page).toHaveTitle(/Oola/);
        // every image has loaded (no broken drawing)
        const broken = await page.evaluate(() => [...document.images].filter((i) => i.loading !== 'lazy' && !(i.complete && i.naturalWidth > 0)).map((i) => i.src));
        expect(broken).toEqual([]);
        expect(problems).toEqual([]);
      });
    }
  });
}

test('the hero shows the tagline in Vietnamese first, English under it', async ({ page }) => {
  for (const f of ['index.html', 'en/index.html']) {
    await page.goto(f);
    await expect(page.locator('.hero h1 .h-vi')).toHaveText('Một ngụm, ô la!');
    await expect(page.locator('.hero h1 .h-en')).toHaveText('One sip, oh-la!');
  }
  await expect(page.locator('.kick')).toHaveText('Tea · Drinks · Ecopark');
});

test.describe('404', () => {
  for (const path of ['khong-co-trang.html', 'en/khong-co/trang.html']) {
    test(`an unknown address (${path}) answers 404 with a page whose links work from any depth`, async ({ page, problems }) => {
      const res = await page.goto(path);
      expect(res.status()).toBe(404);
      await expect(page.locator('h1')).toHaveText('Không có trang này');
      await expect(page.locator('.nf .en')).toHaveAttribute('lang', 'en');
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
      await page.waitForLoadState('networkidle');
      // the browser logs the page's own 404 status; nothing else may go wrong
      expect(problems.filter((x) => !/status of 404/.test(x))).toEqual([]);
      await page.locator('.nf a', { hasText: 'English' }).click();
      await expect(page).toHaveURL(new RegExp(`${BASE_PATH}en/index\\.html$`));
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    });
  }
  test('the filled render 404 too', async ({ page }) => {
    const res = await page.goto(`${FILLED}nope/`);
    expect(res.status()).toBe(404);
    await page.locator('.nf a', { hasText: 'Trang chủ' }).click();
    await expect(page.locator('.hero h1')).toBeVisible();
  });
  // ISTQB error guessing: 404.html carries <base href>, so a plain "#main" would lead to the home page's content.
  // State transition: skip link focused -> Enter -> the focus is in this page's content and the address is unchanged.
  for (const path of ['khong-co-trang.html', 'en/khong-co/trang.html']) {
    test(`the skip link of the 404 page (${path}) stays on the page and moves the focus to its content`, async ({ page }) => {
      await page.goto(path);
      await page.keyboard.press('Tab');
      await expect(page.locator('.skip')).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.locator('#main')).toBeFocused();
      await expect(page).toHaveURL(atPage(path));
      await expect(page.locator('h1')).toHaveText('Không có trang này');
    });
  }
  // ISTQB boundary values: the narrowest phones (360 and 390 px). A two-word label ("Trang chủ") must not break into
  // two lines: a button with one line of text is exactly 48 px high.
  test('the two buttons of the 404 page keep their labels on one line on a narrow phone', async ({ page }) => {
    for (const width of [360, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('khong-co-trang.html');
      const heights = await page.locator('.nf .btn').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
      expect(heights, `${width} px`).toEqual([48, 48]);
    }
  });
});
