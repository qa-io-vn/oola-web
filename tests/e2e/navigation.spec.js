// Navigation: the VI / EN link both ways, the links of the header, the bar and the shelf, the jump buttons of the menu,
// the old find-us addresses, the keyboard. ISTQB: state transitions (VI <-> EN, ring 1 and ring 2) and a decision table
// (the script runs or not).
import { test, expect, PAGES, BUILDS, REAL, EMPTY, FILLED, atPage, isPhone, settled } from './fixtures.js';

for (const [name, base] of Object.entries(BUILDS)) {
  test(`${name}: the language link leads to the same page in the other language and back`, async ({ page }) => {
    for (const p of PAGES) {
      await page.goto(base + p.file);
      await page.locator('.ngu').click();
      await expect(page).toHaveURL(atPage(p.twin));
      await expect(page.locator('html')).toHaveAttribute('lang', p.lang === 'vi' ? 'en' : 'vi');
      await page.locator('.ngu').click();
      await expect(page).toHaveURL(atPage(p.file));
    }
  });
}

test('from any page to the menu, the new drinks, the toppings and the place', async ({ page }, testInfo) => {
  for (const from of ['thuc-don.html', 'en/menu.html']) {
    for (const [id, i] of [['mon-moi', 0], ['topping', 1], ['quan', 2]]) {
      await page.goto(from);
      // the header on a wide screen, the footer on a phone
      await page.locator(isPhone(testInfo) ? `.lk a[href$="#${id}"]` : `.tren nav li:nth-child(${i + 2}) a`).click();
      await expect(page).toHaveURL(atPage(from.startsWith('en') ? 'en/index.html' : 'index.html', `#${id}`));
      await expect(page.locator(`#${id} h2`)).toBeInViewport();
    }
  }
});

test('the bar of a phone: home, menu, new drinks, with the current page marked', async ({ page }, testInfo) => {
  test.skip(!isPhone(testInfo), 'phone only');
  await page.goto('index.html');
  await expect(page.locator('.day a')).toHaveText(['Trang chủ', 'Thực đơn', 'Món mới']);
  await expect(page.locator('.day [aria-current="page"]')).toHaveText('Trang chủ');
  await page.locator('.day a', { hasText: 'Thực đơn' }).click();
  await expect(page).toHaveURL(atPage('thuc-don.html'));
  await expect(page.locator('.day [aria-current="page"]')).toHaveText('Thực đơn');
  await page.locator('.day a', { hasText: 'Món mới' }).click();
  await expect(page).toHaveURL(atPage('index.html', '#mon-moi'));
  await expect(page.locator('#moi-t')).toBeInViewport();
});

test('a cup on the shelf leads to that dish on the menu', async ({ page }) => {
  await page.goto('index.html');
  await page.locator('.hang a', { hasText: 'Matcha Xoài' }).click();
  await expect(page).toHaveURL(atPage('thuc-don.html', '#mon-matcha-xoai'));
  await expect(page.locator('#mon-matcha-xoai')).toBeInViewport({ ratio: 1 });
});

test('the jump buttons: one for every group, each showing its group', async ({ page }) => {
  await page.goto('thuc-don.html');
  await settled(page);
  const chips = page.locator('.chips a');
  await expect(chips).toHaveText(['Trà sữa', 'Trà trái cây', 'Matcha', 'Topping', 'Cà phê phin', 'Cold brew', 'Đá xay', 'Không trà', 'Cacao', 'Đồ ăn kèm']);
  for (let i = 0; i < 10; i++) {
    const id = (await chips.nth(i).getAttribute('href')).slice(1);
    await chips.nth(i).click();
    await expect(page.locator(`#${id} h2`)).toBeInViewport();
  }
});

test.describe('addresses that moved still open', () => {
  for (const [old, file] of [['tim-quan.html', 'index.html'], ['en/find-us.html', 'en/index.html']]) {
    test(`${old} -> ${file}#quan`, async ({ page }) => {
      const res = await page.goto(REAL + old);
      expect(res.status()).toBe(200);
      await expect(page).toHaveURL(atPage(file, '#quan'));
      await expect(page.locator('#quan h2')).toBeInViewport();
    });
  }
  test('without a place to show, to the top of the home page', async ({ page }) => {
    await page.goto(`${EMPTY}tim-quan.html`);
    await expect(page).toHaveURL(atPage('index.html'));
  });
});

test.describe('the rings of the big name', () => {
  test('a tap puts another drink into that ring and says which one; the other ring stays', async ({ page, problems }) => {
    await page.goto('index.html');
    const src = (n) => page.locator(`.ruot.r${n}`).getAttribute('src');
    const line = page.locator('[data-ring-text]');
    await expect(line).toHaveText('Chạm vào vòng, xem trà khác.');
    const [one, two] = [await src(1), await src(2)];
    expect([one, two]).toEqual(['assets/art/ruot-tran-chau.svg', 'assets/art/ruot-mang-cau.svg']);
    await page.locator('.x1').click();
    await expect(line).toHaveText('Gạo Rang Hổ Phách, 55.000đ');
    expect(await src(1)).toBe('assets/art/ruot-gao-rang-dac.svg');
    expect(await src(2)).toBe(two);
    await page.locator('.x2').click();
    await expect(line).toHaveText('Ô Long Lúa Mạch, 55.000đ');
    // boundary: through the whole list and round again, never the same drink in both rings, every drawing loads
    for (let i = 0; i < 32; i++) {
      await page.locator(i % 3 ? '.x1' : '.x2').click();
      expect(await src(1)).not.toBe(await src(2));
    }
    expect(await page.locator('.ruot').evaluateAll((e) => Promise.all(e.map((i) => i.decode().then(() => i.naturalWidth > 0))))).toEqual([true, true]);
    expect(problems).toEqual([]);
  });
  test('by keyboard, with a name for each button', async ({ page }) => {
    await page.goto('en/index.html');
    const b = page.getByRole('button', { name: 'Change the first ring' });
    await b.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-ring-text]')).toHaveText('Amber Roasted Rice Milk Tea, 55.000đ');
    await expect(page.locator('[data-ring-text]')).toHaveAttribute('aria-live', 'polite');
  });
  test('with fewer than three drinks to show there is no button and no hint', async ({ page }) => {
    await page.goto(`${EMPTY}index.html`);
    await expect(page.locator('.xoay, [data-ring-text]')).toHaveCount(0);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every page reads and links; no dead button, no hint about one, no empty "open now"', async ({ page }, testInfo) => {
    await page.goto('index.html');
    await expect(page.locator('button')).toHaveCount(0);
    await expect(page.locator('[data-ring-text]')).toBeHidden();
    await page.locator('.dautien .nut', { hasText: 'Xem thực đơn' }).click();
    await expect(page).toHaveURL(atPage('thuc-don.html'));
    await expect(page.locator('.dong')).toHaveCount(53);
    await page.goto(`${FILLED}index.html`);
    await expect(page.locator('.status')).toBeHidden();
    await expect(page.locator('.ds')).toBeVisible();
    if (isPhone(testInfo)) await expect(page.locator('.day')).toBeVisible();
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
    for (const f of ['index.html', 'thuc-don.html']) {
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
            return { text: (e.textContent || e.className).trim().slice(0, 30), style: cs.outlineStyle, width: parseFloat(cs.outlineWidth), visible: r.width > 0 && r.height > 0, covered: !e.closest('.day, .skip') && innerWidth < 900 && !e.matches('.skip') && r.bottom > document.querySelector('.day').getBoundingClientRect().top + 4 && getComputedStyle(document.querySelector('.day')).position === 'sticky' && document.querySelector('.day').getBoundingClientRect().bottom <= innerHeight + 1 };
          });
          if (!s) break;
          seen.push(s);
          expect(s.visible, JSON.stringify(s)).toBe(true);
          expect(s.style, JSON.stringify(s)).not.toBe('none');
          expect(s.width, JSON.stringify(s)).toBeGreaterThanOrEqual(2);
          expect(s.covered, `${s.text} is behind the bar`).toBe(false); // WCAG 2.4.11, focus not obscured
        }
        expect(seen.length).toBeGreaterThan(3);
      });
    }
  }
});
