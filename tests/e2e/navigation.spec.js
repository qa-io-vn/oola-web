// Navigation: the VI / EN link both ways, the links of the header, the bar and the shelf, the jump buttons of the menu,
// the old find-us addresses, the dish of the day in the capital O, the keyboard. ISTQB: state transitions (VI <-> EN, the
// dish in the O from day to day and from press to press), boundary values of the day in Vietnam (23:59, 00:00) and a
// decision table (the script runs or not).
import { test, expect, PAGES, BUILDS, REAL, EMPTY, FILLED, atPage, isPhone, settled, shopTime } from './fixtures.js';
import { dishOfDayIndex } from '../../src/js/mon-cua-ngay.mjs';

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

test('the bar of a phone: home, menu, the call, with the current page marked', async ({ page }, testInfo) => {
  test.skip(!isPhone(testInfo), 'phone only');
  await page.goto('index.html');
  await expect(page.locator('.day a')).toHaveText(['Trang chủ', 'Thực đơn', 'Gọi quán']);
  await expect(page.locator('.day [aria-current="page"]')).toHaveText('Trang chủ');
  await page.locator('.day a', { hasText: 'Thực đơn' }).click();
  await expect(page).toHaveURL(atPage('thuc-don.html'));
  await expect(page.locator('.day [aria-current="page"]')).toHaveText('Thực đơn');
  await expect(page.locator('.day a').last()).toHaveAttribute('href', 'tel:+84977287042');
});

test('a cup on the shelf leads to that dish on the menu', async ({ page }) => {
  await page.goto('index.html');
  await page.locator('.ke-hang a', { hasText: 'Matcha Xoài' }).click();
  await expect(page).toHaveURL(atPage('thuc-don.html', '#mon-matcha-xoai'));
  await expect(page.locator('#mon-matcha-xoai')).toBeInViewport({ ratio: 1 });
});

test('a new dish leads to its row on the menu; the quiet button under the shelf leads to the whole menu', async ({ page }) => {
  await page.goto('en/index.html');
  await page.locator('.ba a', { hasText: 'Pineapple Cold Brew' }).click();
  await expect(page).toHaveURL(atPage('en/menu.html', '#mon-cold-brew-dua'));
  await expect(page.locator('#mon-cold-brew-dua')).toBeInViewport({ ratio: 1 });
  await page.goto('index.html');
  await page.getByRole('link', { name: 'Xem cả 47 món' }).click();
  await expect(page).toHaveURL(atPage('thuc-don.html'));
});

for (const [name, base] of [['real', REAL], ['filled', FILLED]]) {
  test(`${name}: every link of the home page to a dish finds its row on the menu, in both languages`, async ({ page }) => {
    for (const [home, menu] of [['index.html', 'thuc-don.html'], ['en/index.html', 'en/menu.html']]) {
      await page.goto(base + home);
      const wanted = await page.evaluate(() => [...new Set([...[...document.querySelectorAll('a[href*=".html#mon-"]')].map((a) => a.getAttribute('href')), ...JSON.parse(document.getElementById('dish-data').textContent).map((dish) => dish.href)])]);
      expect(wanted.length).toBeGreaterThanOrEqual(6);
      for (const href of wanted) expect(href.split('#')[0], href).toBe(menu.split('/').pop());
      await page.goto(base + menu);
      const rows = await page.locator('li.dong').evaluateAll((items) => items.map((row) => row.id));
      for (const href of wanted) expect(rows, `${home} links to ${href}`).toContain(href.split('#')[1]);
      for (const id of ['mon-moi', 'topping', 'quan']) await expect(page.locator(`.tren nav a[href$="#${id}"], .lk a[href$="#${id}"]`).first()).toHaveAttribute('href', new RegExp(`index\\.html#${id}$`));
    }
  });
}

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

const dishData = (page) => page.evaluate(() => JSON.parse(document.getElementById('dish-data').textContent));
const dishShown = (page) =>
  page.evaluate(() => ({
    core: document.querySelector('.oola-lon .ruot').getAttribute('src'),
    href: document.querySelector('[data-dish-link]').getAttribute('href'),
    name: document.querySelector('[data-dish-link]').textContent,
    other: document.querySelector('[data-dish-other]')?.textContent ?? null,
    price: document.querySelector('[data-dish-price]').textContent,
    made: document.querySelector('[data-dish-made]').textContent,
  }));
const asShown = (dish, english) => ({ core: dish.core, href: dish.href, name: dish.name, other: english ? dish.other ?? '' : null, price: dish.price, made: dish.made });

const placesOfTheBlock = () => {
  const place = (selector) => { const r = document.querySelector(selector).getBoundingClientRect(); return [r.left, r.top + scrollY, r.width, r.height]; };
  return { section: place('.mon-ngay'), logo: place('.oola-lon'), words: place('.mon-chon'), button: place('.doi-mon'), next: place('.ke') };
};

test.describe('the dish of the day in the capital O', () => {
  const DAYS = [
    ['00:00', 0, 'Cóc Xí Muội'],
    ['10:00', 0, 'Cóc Xí Muội'],
    ['23:59', 0, 'Cóc Xí Muội'],
    ['00:00', 1, 'Nhài Dẻ Cười'],
    ['10:00', 1, 'Nhài Dẻ Cười'],
    ['10:00', 2, 'Cold Brew Kem Mặn'],
  ];
  test('the whole day the same dish, the next day the dish that the rule gives: its core in the O, its name, price, ingredients and its link', async ({ page, problems }) => {
    for (const [time, dayOffset, name] of DAYS) {
      await page.clock.setFixedTime(shopTime(time, dayOffset));
      await page.goto('index.html');
      const dishes = await dishData(page);
      expect(dishes).toHaveLength(47);
      const ruled = dishes[dishOfDayIndex(shopTime(time, dayOffset).getTime(), dishes.length)];
      expect(ruled.name, `${time} on day ${dayOffset}`).toBe(name);
      expect(await dishShown(page), `${time} on day ${dayOffset}`).toEqual(asShown(ruled, false));
      await page.waitForLoadState('networkidle');
      await page.reload();
      expect(await dishShown(page), `${time} on day ${dayOffset}, loaded again`).toEqual(asShown(ruled, false));
      await page.waitForLoadState('networkidle');
    }
    await expect(page.locator('[data-dish-link]')).toHaveText('Cold Brew Kem Mặn');
    await expect(page.locator('[data-dish-price]')).toHaveText('45.000đ');
    await expect(page.locator('.oola-lon .ruot')).toHaveAttribute('src', 'assets/art/ruot-cold-brew-kem.svg');
    expect(await page.locator('.oola-lon .ruot').evaluate((img) => img.decode().then(() => img.naturalWidth > 0))).toBe(true);
    await settled(page);
    await page.locator('[data-dish-link]').click();
    await expect(page).toHaveURL(atPage('thuc-don.html', '#mon-cold-brew-kem-man'));
    await expect(page.locator('#mon-cold-brew-kem-man')).toBeInViewport({ ratio: 1 });
    expect(problems).toEqual([]);
  });
  test('English, and the filled build: the same rule over their own dishes', async ({ page }) => {
    await page.goto('en/index.html');
    const english = await dishData(page);
    expect(await dishShown(page)).toEqual(asShown(english[19], true));
    await expect(page.locator('[data-dish-link]')).toHaveText('Ambarella & Salted Plum Tea');
    await expect(page.locator('[data-dish-other]')).toHaveText('Cóc Xí Muội');
    await expect(page.locator('[data-dish-other]')).toHaveAttribute('lang', 'vi');
    await expect(page.locator('[data-dish-link]')).toHaveAttribute('href', 'menu.html#mon-coc-xi-muoi');
    for (const [dayOffset, name] of [[0, 'Ly Thử Hai'], [1, 'Ly Thử Sáu'], [2, 'Ly Thử Bảy']]) {
      await page.clock.setFixedTime(shopTime('10:00', dayOffset));
      await page.goto(`${FILLED}index.html`);
      const dishes = await dishData(page);
      expect(dishes).toHaveLength(6);
      await expect(page.locator('[data-dish-link]')).toHaveText(name);
      expect(await dishShown(page)).toEqual(asShown(dishes[dishOfDayIndex(shopTime('10:00', dayOffset).getTime(), 6)], false));
    }
  });
  for (const [name, place] of [['the button under the ingredients', '.doi-mon'], ['the capital O', '.cham-o']]) {
    test(`a press on ${name}, with the mouse or a finger, shows another dish, never the one that shows: the core, the name, the price, the ingredients and the link change, and it is said politely, once`, async ({ page, problems }, testInfo) => {
      await page.goto('index.html');
      const dishes = await dishData(page);
      await expect(page.locator('.mon-ngay button')).toHaveCount(1);
      const target = page.locator(place);
      const said = page.locator('.mon-ngay [aria-live]');
      await expect(page.locator('[aria-live], [role="status"], [role="alert"]')).toHaveCount(1);
      await expect(said).toHaveAttribute('aria-live', 'polite');
      await expect(said).toHaveText('');
      await said.evaluate((line) => {
        window.announcements = [];
        new MutationObserver((changes) => changes.forEach(() => window.announcements.push(line.textContent))).observe(line, { childList: true, characterData: true, subtree: true });
      });
      let before = await dishShown(page);
      expect(before.name).toBe('Cóc Xí Muội');
      const seen = new Set([before.name]);
      const wanted = [];
      for (let press = 0; press < 40; press++) {
        if (isPhone(testInfo)) await target.tap();
        else await target.click();
        const after = await dishShown(page);
        expect(after.name, `press ${press}`).not.toBe(before.name);
        expect(after.core, `press ${press}`).not.toBe(before.core);
        expect(after.href, `press ${press}`).not.toBe(before.href);
        expect(dishes.map((dish) => asShown(dish, false)), `press ${press}`).toContainEqual(after);
        wanted.push(`${after.name}, ${after.price}`);
        await expect(said).toHaveText(wanted.at(-1));
        expect(await page.locator('.oola-lon .ruot').evaluate((img) => img.decode().then(() => img.naturalWidth > 0)), after.core).toBe(true);
        seen.add(after.name);
        before = after;
      }
      expect(seen.size).toBeGreaterThan(20);
      expect(await page.evaluate(() => window.announcements)).toEqual(wanted);
      await settled(page);
      await page.locator('[data-dish-link]').click();
      await expect(page).toHaveURL(atPage('thuc-don.html', `#${before.href.split('#')[1]}`));
      await expect(page.locator(`#${before.href.split('#')[1]} .ten`)).toHaveText(before.name);
      expect(problems).toEqual([]);
    });
  }
  test('press after press every other dish can come: with the chance fixed at its lowest value the O walks through the whole menu and comes back', async ({ page }) => {
    await page.addInitScript(() => { Math.random = () => 0; });
    await page.goto('en/index.html');
    const dishes = await dishData(page);
    const names = [];
    for (let press = 0; press < dishes.length; press++) {
      names.push((await dishShown(page)).name);
      await page.locator('.doi-mon').click();
    }
    expect(new Set(names).size).toBe(47);
    expect(names).toEqual([...dishes.slice(19), ...dishes.slice(0, 19)].map((dish) => dish.name));
    expect((await dishShown(page)).name).toBe(names[0]);
  });
  test('nothing around the words of the dish moves when the dish changes: the block keeps its height, the O and the button their places through all 47 dishes, in both languages', async ({ page }) => {
    await page.addInitScript(() => { Math.random = () => 0; });
    for (const f of ['index.html', 'en/index.html']) {
      await page.goto(f);
      await settled(page);
      const measure = () => page.evaluate(placesOfTheBlock);
      const first = await measure();
      for (let press = 0; press < 47; press++) {
        await page.locator(press % 2 ? '.cham-o' : '.doi-mon').click();
        expect(await measure(), `${f}: ${await page.locator('[data-dish-link]').textContent()}`).toEqual(first);
      }
    }
  });
  test('nor at any other width of a phone, a tablet or a screen', async ({ page }, testInfo) => {
    await page.addInitScript(() => { Math.random = () => 0; });
    for (const width of isPhone(testInfo) ? [320, 360, 375, 430, 600, 768, 899] : [900, 1024, 1280, 1920, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      for (const f of ['index.html', 'en/index.html']) {
        await page.goto(f);
        await settled(page);
        await page.evaluate(`window.placesOfTheBlock = ${placesOfTheBlock}`);
        const places = await page.evaluate(() => Array.from({ length: 47 }, () => {
          document.querySelector('.doi-mon').click();
          return JSON.stringify(window.placesOfTheBlock());
        }));
        expect(places).toHaveLength(47);
        expect([...new Set(places)], `${f} at ${width}`).toHaveLength(1);
      }
    }
  });
  test('the room of the button is kept before the script puts it there, so nothing jumps however late the script is', async ({ page }) => {
    await page.addInitScript(() => {
      const look = () => ({ buttons: document.querySelectorAll('.mon-ngay button').length, room: document.querySelector('.mon-ngay .nuts').getBoundingClientRect().height, section: document.querySelector('.mon-ngay').getBoundingClientRect().height, nextTop: document.querySelector('.ke').getBoundingClientRect().top + scrollY });
      document.addEventListener('DOMContentLoaded', () => { window.beforeTheScript = look(); });
      window.addEventListener('DOMContentLoaded', () => { window.afterTheScript = look(); });
    });
    for (const f of ['index.html', 'en/index.html', `${FILLED}index.html`]) {
      await page.goto(f);
      const [before, after] = await page.evaluate(() => [window.beforeTheScript, window.afterTheScript]);
      expect([before.buttons, after.buttons], f).toEqual([0, 1]);
      expect(before.room, f).toBeGreaterThanOrEqual(44);
      expect({ ...before, buttons: 1 }, f).toEqual(after);
      expect((await page.locator('.doi-mon').boundingBox()).height, f).toBeCloseTo(before.room, 1);
    }
  });
  test('by keyboard, with its own words on the button in each language: the dish link, then the one button, then the shelf; the focus stays on the button and shows its ring', async ({ page }) => {
    for (const [f, name] of [['en/index.html', 'Show another pick'], ['index.html', 'Đổi món khác']]) {
      await page.goto(f);
      const button = page.locator('.mon-ngay').getByRole('button');
      await expect(button).toHaveCount(1);
      await expect(button).toBeVisible();
      await expect(button).toHaveText(name);
      await expect(button).toHaveAccessibleName(name);
      await expect(button.locator('svg')).toHaveAttribute('aria-hidden', 'true');
      await expect(page.locator('.mon-ngay')).not.toContainText(/Chạm|Tap/);
      const first = await dishShown(page);
      await page.locator('[data-dish-link]').focus();
      await page.keyboard.press('Tab');
      await expect(button).toBeFocused();
      await page.keyboard.press('Enter');
      const second = await dishShown(page);
      expect(second.name).not.toBe(first.name);
      await expect(page.locator('.mon-ngay [aria-live="polite"]')).toHaveText(`${second.name}, ${second.price}`);
      await expect(button).toBeFocused();
      await page.keyboard.press('Space');
      const third = await dishShown(page);
      expect(third.name).not.toBe(second.name);
      await expect(page.locator('.mon-ngay [aria-live="polite"]')).toHaveText(`${third.name}, ${third.price}`);
      await expect(button).toBeFocused();
      const ring = await button.evaluate((e) => ({ style: getComputedStyle(e).outlineStyle, width: parseFloat(getComputedStyle(e).outlineWidth), tag: e.tagName, type: e.type }));
      expect(ring).toEqual({ style: 'solid', width: 3, tag: 'BUTTON', type: 'button' });
      await page.keyboard.press('Tab');
      await expect(page.locator('.ke-hang a').first()).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(button).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(page.locator('[data-dish-link]')).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(atPage(f.replace('index.html', f.startsWith('en') ? 'menu.html' : 'thuc-don.html'), `#${third.href.split('#')[1]}`));
    }
  });
  test('a press leaves the focus on the button in every browser, also in one that gives a pressed button no focus of its own; the page does not scroll for it, and the next press can come from the keyboard', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const f of ['index.html', 'en/index.html']) {
      await page.goto(f);
      await settled(page);
      const button = page.locator('.doi-mon');
      await page.locator('.ve-nha').focus();
      await page.evaluate(() => scrollTo(0, 0));
      await expect(button).not.toBeInViewport();
      const first = await dishShown(page);
      await button.dispatchEvent('click');
      await expect(button).toBeFocused();
      const second = await dishShown(page);
      expect(second.name, f).not.toBe(first.name);
      expect(await page.evaluate(() => scrollY), f).toBe(0);
      await page.keyboard.press('Space');
      expect((await dishShown(page)).name, f).not.toBe(second.name);
    }
  });
  test('the O is a shortcut for the pointer alone: no button, no tab stop, nothing for a screen reader; a press on it leaves the focus where it was and selects no words', async ({ page }) => {
    await page.goto('index.html');
    const letterO = page.locator('.cham-o');
    await expect(letterO).toHaveCount(1);
    expect(await letterO.evaluate((e) => ({ tag: e.tagName, tabIndex: e.tabIndex, attributes: e.getAttributeNames().sort(), hidden: e.getAttribute('aria-hidden'), inside: e.childNodes.length, cursor: getComputedStyle(e).cursor }))).toEqual({ tag: 'SPAN', tabIndex: -1, attributes: ['aria-hidden', 'class'], hidden: 'true', inside: 0, cursor: 'pointer' });
    await expect(page.locator('.oola-lon').getByRole('button')).toHaveCount(0);
    await page.locator('.doi-mon').click();
    await expect(page.locator('.doi-mon')).toBeFocused();
    const before = await dishShown(page);
    await letterO.click();
    expect((await dishShown(page)).name).not.toBe(before.name);
    await expect(page.locator('.doi-mon')).toBeFocused();
    await letterO.dblclick();
    expect(await page.evaluate(() => getSelection().toString())).toBe('');
  });
  test('the new core comes in with a short turn', async ({ page }) => {
    await page.goto('index.html');
    const core = page.locator('.oola-lon .ruot');
    for (const place of ['.doi-mon', '.cham-o']) {
      await page.reload();
      expect(await core.evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
      await page.locator(place).click();
      const turn = await core.evaluate((e) => ({ name: getComputedStyle(e).animationName, seconds: parseFloat(getComputedStyle(e).animationDuration), times: getComputedStyle(e).animationIterationCount }));
      expect(turn.name, place).toBe('vao');
      expect(turn.seconds, place).toBeGreaterThan(0.2);
      expect(turn.seconds, place).toBeLessThanOrEqual(0.5);
      expect(turn.times, place).toBe('1');
    }
  });
  test('on paper there is no button and no empty room for one', async ({ page }) => {
    for (const f of ['index.html', 'en/index.html']) {
      await page.goto(f);
      await expect(page.locator('.doi-mon')).toBeVisible();
      await page.emulateMedia({ media: 'print' });
      await expect(page.locator('.doi-mon')).toBeHidden();
      expect(await page.locator('.mon-ngay .nuts').boundingBox()).toBeNull();
      await expect(page.locator('[data-dish-link]')).toBeVisible();
      await page.emulateMedia({ media: 'screen' });
    }
  });
  test('without a dish to show there is no block; with the script there is one button in it, the one under the ingredients', async ({ page }) => {
    await page.goto(`${EMPTY}index.html`);
    await expect(page.locator('#mon-cua-ngay, .doi-mon, .cham-o, [data-dish-change], template, #dish-data, [aria-live]')).toHaveCount(0);
    await page.goto(`${FILLED}en/index.html`);
    await expect(page.locator('.mon-ngay button')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Show another pick' })).toBeVisible();
  });
});

test.describe('the dish of the day far from Vietnam', () => {
  test.use({ timezoneId: 'America/Los_Angeles', locale: 'en-US' });
  test('the day turns at midnight in Vietnam, not at the guest’s own midnight', async ({ page }) => {
    const lateEvening = new Date('2026-12-04T23:30:00+07:00');
    const afterMidnight = new Date('2026-12-05T00:30:00+07:00');
    await page.clock.setFixedTime(lateEvening);
    await page.goto('index.html');
    expect(await page.evaluate(() => new Date().getDate())).toBe(4);
    await expect(page.locator('[data-dish-link]')).toHaveText('Cóc Xí Muội');
    await page.clock.setFixedTime(afterMidnight);
    await page.goto('index.html');
    expect(await page.evaluate(() => new Date().getDate())).toBe(4);
    await expect(page.locator('[data-dish-link]')).toHaveText('Nhài Dẻ Cười');
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every page reads and links; no dead button, no mention of one, no room kept for one, no empty "open now"; the O holds one fixed dish', async ({ page }, testInfo) => {
    await page.goto('index.html');
    await expect(page.locator('button:visible, .cham-o')).toHaveCount(0);
    expect(await page.locator('.mon-ngay .nuts').boundingBox()).toBeNull();
    expect(await page.locator('.mon-ngay').innerText()).not.toMatch(/Đổi món|Chạm/);
    await expect(page.locator('[aria-live]')).toHaveCount(0);
    await expect(page.locator('#mon-ngay-t')).toHaveText('Món của ngày đây!');
    await expect(page.locator('[data-dish-link]')).toHaveText('Ô Long Lúa Mạch');
    await expect(page.locator('[data-dish-price]')).toHaveText('55.000đ');
    await expect(page.locator('[data-dish-made]')).toHaveText('Ô long, lúa mạch rang, sữa, hạt nổ kiều mạch');
    await expect(page.locator('.oola-lon .ruot')).toHaveAttribute('src', 'assets/art/ruot-lua-mach.svg');
    await page.locator('.oola-lon').scrollIntoViewIfNeeded();
    await expect(page.locator('.oola-lon .ruot')).toBeVisible();
    await expect(page.locator('.oola-lon .net')).toBeVisible();
    await page.locator('[data-dish-link]').click();
    await expect(page).toHaveURL(atPage('thuc-don.html', '#mon-o-long-lua-mach'));
    await page.goto('index.html');
    await expect(page.locator('.mat-tien')).toBeVisible();
    await page.locator('.mo-dau .nut', { hasText: 'Xem thực đơn' }).click();
    await expect(page).toHaveURL(atPage('thuc-don.html'));
    await expect(page.locator('.dong')).toHaveCount(53);
    await page.goto('en/index.html');
    await expect(page.locator('[data-dish-link]')).toHaveText('Roasted Barley Oolong Milk Tea');
    await expect(page.locator('button:visible, .cham-o')).toHaveCount(0);
    expect(await page.locator('.mon-ngay .nuts').boundingBox()).toBeNull();
    expect(await page.locator('.mon-ngay').innerText()).not.toMatch(/Show another|Tap/);
    await page.goto(`${FILLED}index.html`);
    await expect(page.locator('.status')).toBeHidden();
    await expect(page.locator('.ds')).toBeVisible();
    await expect(page.locator('[data-dish-link]')).toHaveText('Ly Thử Một');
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
