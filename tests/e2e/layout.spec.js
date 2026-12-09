// Layout and content: no horizontal overflow at 360 and 390 px, Vietnamese text first and English at most 3/4 of its
// size, and what each render shows (empty: hero, drawings, soon lines; filled: every block). ISTQB: boundary values
// (the narrowest phone, 360 px) and an equivalence partition per render.
import { test, expect, PAGES, BUILDS, EMPTY, FILLED, isPhone, openNav } from './fixtures.js';

test.describe('no horizontal overflow on narrow phones', () => {
  for (const width of [360, 390]) {
    test.describe(`${width} px`, () => {
      test.use({ viewport: { width, height: 800 } });
      for (const [name, base] of Object.entries(BUILDS)) {
        test(`${name} render, every page`, async ({ page }, testInfo) => {
          test.skip(!isPhone(testInfo), 'phone project only');
          for (const p of [...PAGES.map((x) => x.file), 'nope.html']) {
            await page.goto(base + p);
            const { sw, cw, wide } = await page.evaluate(() => ({
              sw: document.documentElement.scrollWidth,
              cw: document.documentElement.clientWidth,
              wide: [...document.querySelectorAll('body *')].filter((e) => {
                const r = e.getBoundingClientRect();
                return r.width > 0 && r.right > document.documentElement.clientWidth + 1 && !e.closest('.side, .hero');
              }).map((e) => e.className || e.tagName).slice(0, 5),
            }));
            expect(sw, `${p}: ${wide.join(', ')}`).toBeLessThanOrEqual(cw);
            expect(wide, p).toEqual([]);
          }
        });
      }
    });
  }
});

// ISTQB boundary values: 44 px, the smallest side the kit allows for something a finger has to hit. Every link and
// button of every page, with the phone menu open. A phone number inside the facts list or the legal line is a link in
// a line of text, not a control (WCAG 2.5.8 leaves those out too); the call button beside it is measured.
test.describe('tap targets on a phone', () => {
  for (const [name, base] of Object.entries(BUILDS)) {
    test(`${name} render: every link and button is at least 44 by 44 px`, async ({ page }, testInfo) => {
      test.skip(!isPhone(testInfo), 'phone project only');
      for (const p of [...PAGES.map((x) => x.file), 'nope.html']) {
        await page.goto(base + p);
        await openNav(page);
        const small = await page.evaluate(() =>
          [...document.querySelectorAll('a[href], button')]
            .filter((e) => !e.closest('dd, .legal'))
            .map((e) => ({ text: (e.innerText || e.textContent).trim().slice(0, 30) || e.className, w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height }))
            .filter((x) => x.w > 0 && (x.w < 44 || x.h < 44)),
        );
        expect(small, p).toEqual([]);
      }
    });
  }
});

/** Font size in px of the first element matching the selector. */
const size = (page, sel) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));

test.describe('Vietnamese first, English at most 3/4 of its size', () => {
  test('the hero tagline', async ({ page }) => {
    for (const f of ['index.html', 'en/index.html']) {
      await page.goto(f);
      const vi = await size(page, '.hero h1 .h-vi');
      const en = await size(page, '.hero h1 .h-en');
      expect(en / vi, f).toBeLessThanOrEqual(0.75);
      const [yVi, yEn] = await Promise.all(['.h-vi', '.h-en'].map((s) => page.locator(`.hero h1 ${s}`).evaluate((e) => e.getBoundingClientRect().top)));
      expect(yVi).toBeLessThan(yEn);
    }
  });
  test('drink names on the menu and the favourites (filled render), and the 404', async ({ page }) => {
    for (const [f, row] of [['thuc-don.html', '.row'], ['en/menu.html', '.row'], ['index.html', '.dish']]) {
      await page.goto(FILLED + f);
      const vi = await size(page, `${row} .nm`);
      const en = await size(page, `${row} i[lang="en"]`);
      expect(en / vi, f).toBeLessThanOrEqual(0.75);
    }
    await page.goto('nope.html');
    expect((await size(page, '.nf .en')) / (await size(page, '.nf p'))).toBeLessThanOrEqual(0.75);
  });
});

test.describe('empty render', () => {
  test('home: hero, kicker, three cups, the soon line and five drawn cups; nothing else', async ({ page }) => {
    await page.goto(`${EMPTY}index.html`);
    await expect(page.locator('.hero .art img')).toHaveCount(3);
    await expect(page.locator('.soon')).toHaveText('Thực đơn, địa chỉ và giờ mở cửa: Oola sẽ đăng sớm.');
    await expect(page.locator('.cups img')).toHaveCount(5);
    for (const sel of ['.sig', '.mix', '#about-title', '.visit', '.map', '.legal', '.status', '.hero .cta', '.r .btn']) await expect(page.locator(sel), sel).toHaveCount(0);
    await expect(page.locator('main section')).toHaveCount(2);
  });
  test('menu and find pages: a title and the soon line', async ({ page }) => {
    await page.goto(`${EMPTY}en/menu.html`);
    await expect(page.locator('.soon')).toHaveText('The menu and prices will be posted soon.');
    await expect(page.locator('[data-item]')).toHaveCount(0);
    await page.goto(`${EMPTY}tim-quan.html`);
    await expect(page.locator('.soon')).toHaveText('Địa chỉ và giờ mở cửa: Oola sẽ đăng sớm.');
    await expect(page.locator('.page-h .sub')).toHaveText('Oola ở Ecopark.');
    await expect(page.locator('.card, .map')).toHaveCount(0);
  });
});

test.describe('filled render', () => {
  test('home: every block appears, favourites at most four, no soon line', async ({ page }) => {
    await page.goto(`${FILLED}index.html`);
    for (const sel of ['.intro', '.hero .btn.k', '.hero .btn.ok', '.sig', '.mix', '#about-title', '.visit', '.map', '.legal']) await expect(page.locator(sel).first(), sel).toBeVisible();
    await expect(page.locator('.r .btn.p')).toHaveCount(1);
    await expect(page.locator('.sig .dish')).toHaveCount(4);
    await expect(page.locator('.vals li')).toHaveCount(3);
    await expect(page.locator('.soon')).toHaveCount(0);
  });
  test('the open-now line follows the shop clock (Friday 10:00 = open until 22:00)', async ({ page }) => {
    await page.goto(`${FILLED}index.html`);
    await expect(page.locator('.hero .status')).toHaveText('Đang mở · đến 22:00');
    await page.goto(`${FILLED}en/find-us.html`);
    await expect(page.locator('.status')).toHaveText('Open now · until 22:00');
  });
  test('menu: seven drinks in three groups with prices, options legend, toppings', async ({ page }) => {
    await page.goto(`${FILLED}thuc-don.html`);
    await expect(page.locator('[data-item]')).toHaveCount(7);
    await expect(page.locator('.cat')).toHaveCount(3);
    await expect(page.locator('.legend')).toContainText('Đường: 0% · 30% · 50% · 70% · 100%');
    await expect(page.locator('.tops li')).toHaveCount(2);
    await expect(page.locator('.row').first().locator('.price')).toContainText('35.000đ');
  });
  test('find: the facts, the buttons and the drawn map linking to Google Maps', async ({ page }) => {
    await page.goto(`${FILLED}tim-quan.html`);
    await expect(page.locator('.find dt')).toHaveText(['Địa chỉ', 'Giờ mở cửa', 'Điện thoại', 'Gửi xe', 'Chỗ ngồi']);
    await expect(page.locator('.find .btns a')).toHaveText([/Chỉ đường Google Maps/, /Gọi.quán:.0900.000.000/, /Nhắn Zalo/, /Facebook/]);
    await expect(page.locator('a.map')).toHaveAttribute('href', 'https://maps.app.goo.gl/thu123');
  });
});
