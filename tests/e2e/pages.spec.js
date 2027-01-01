// Every page of the three builds at 1440 and 390 px (the two projects): loads cleanly, right language, one h1, head and
// foot; what the filled build shows; the weight of a first visit; the 404. ISTQB: smoke, functional and non-functional.
import { readFileSync } from 'node:fs';
import { test, expect, PAGES, BUILDS, REAL, FILLED, BASE_PATH, atPage, isPhone, settled, shopTime } from './fixtures.js';

const dataIn = (folder) => Object.fromEntries(['shop', 'menu'].map((file) => [file, JSON.parse(readFileSync(new URL(`../../${folder}/${file}.json`, import.meta.url), 'utf8'))]));
const DATA = { real: dataIn('data'), filled: dataIn('tests/fixtures/filled'), empty: dataIn('tests/fixtures/empty') };

for (const [name, base] of Object.entries(BUILDS)) {
  for (const p of PAGES) {
    test(`${name}: ${p.file} loads cleanly`, async ({ page, problems }) => {
      const res = await page.goto(base + p.file);
      expect(res.status()).toBe(200);
      await settled(page);
      await expect(page.locator('html')).toHaveAttribute('lang', p.lang);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toBeVisible();
      for (const sel of ['.tren .logo', '.chantrang .logo']) await expect(page.locator(sel)).toBeVisible();
      await expect(page).toHaveTitle(/Oola/);
      expect(await page.evaluate(() => [...document.images].filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => i.src))).toEqual([]);
      expect(problems).toEqual([]);
    });
  }
}

test('the three fonts are the ones on the page: Philosopher answers, Patrick Hand calls, Lexend says the rest', async ({ page, problems }) => {
  for (const f of ['index.html', 'thuc-don.html']) {
    await page.goto(f);
    await settled(page);
    expect(await page.evaluate(() => [document.fonts.check('700 38px Philosopher', 'Một ngụm, ô la!'), document.fonts.check('600 17px Lexend', 'Ô Long Nhài Sữa 40.000đ'), document.fonts.check('400 32px "Patrick Hand"', '“Khát rồi, uống gì đây?” “Oola ơi, hôm nay uống gì?”')]), f).toEqual([true, true, true]);
    const used = await page.evaluate(() => [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family.replace(/"/g, '')));
    for (const family of ['Philosopher', 'Lexend', 'Patrick Hand']) expect(used.filter((u) => u === family), `${f}: ${family}`).toHaveLength(2);
    expect(await page.evaluate(() => [...document.fonts].filter((font) => !/ cho$/.test(font.family.replace(/"/g, ''))).map((font) => font.family.replace(/"/g, '')).sort())).toEqual(['Lexend', 'Lexend', 'Patrick Hand', 'Patrick Hand', 'Philosopher', 'Philosopher']);
    const faces = await page.evaluate(() => ['h1 .goi', 'h1 .dap', '.nut'].map((sel) => getComputedStyle(document.querySelector(sel)).fontFamily.split(',')[0].replace(/"/g, '')));
    expect(faces, f).toEqual(['Patrick Hand', 'Philosopher', 'Lexend']);
  }
  await page.waitForTimeout(3500);
  expect(problems.filter((x) => /preload/i.test(x))).toEqual([]);
});

test.describe('a first visit on a phone is light', () => {
  for (const [file, limit] of [['index.html', 480], ['thuc-don.html', 500], ['en/index.html', 480]]) {
    test(`${file}: under ${limit} kB with every drawing loaded`, async ({ browser }, testInfo) => {
      test.skip(!isPhone(testInfo), 'phone only');
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); // the real clock: a set one hides the timings
      await page.goto(REAL + file);
      await settled(page);
      await page.waitForLoadState('networkidle');
      const bytes = await page.evaluate(() => [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')].reduce((s, e) => s + e.decodedBodySize, 0));
      testInfo.annotations.push({ type: 'weight', description: `${file}: ${Math.round(bytes / 1024)} kB` });
      expect(bytes / 1024).toBeLessThan(limit);
      expect(bytes / 1024).toBeGreaterThan(100);
      await page.close();
    });
  }
  test('drawings below the first screen wait until they are needed', async ({ page }) => {
    const seen = [];
    page.on('request', (r) => seen.push(r.url()));
    await page.goto('index.html');
    await page.waitForLoadState('load');
    expect(seen.filter((u) => u.includes('mat-tien.svg'))).toHaveLength(1);
    const eager = await page.locator('img:not([loading="lazy"])').evaluateAll((e) => e.map((i) => i.getAttribute('src').split('/').pop()));
    expect(eager.sort()).toEqual(['logo-dem.svg', 'logo.svg', 'mat-tien.svg']);
    const coresAsked = () => new Set(seen.filter((u) => /\/ruot-[a-z-]+\.svg$/.test(u)).map((u) => u.split('/').pop()));
    expect(coresAsked().size).toBeLessThanOrEqual(15);
    expect(await page.evaluate(() => JSON.parse(document.getElementById('dish-data').textContent).length)).toBe(47);
    await page.locator('.oola-lon').scrollIntoViewIfNeeded();
    await expect.poll(() => [...coresAsked()]).toContain('ruot-coc.svg');
    await page.addInitScript(() => { Math.random = () => 0; });
    await page.reload();
    seen.length = 0;
    await page.locator('.doi-mon').click();
    await expect(page.locator('[data-dish-link]')).toHaveText('Ô Long Nhiệt Đới');
    await expect.poll(() => seen.filter((u) => u.includes('ruot-nhiet-doi.svg')).length).toBe(1);
  });
  test('nothing on the page jumps while it loads (layout shift under 0.1)', async ({ browser }, testInfo) => {
    const page = await browser.newPage({ viewport: isPhone(testInfo) ? { width: 390, height: 844 } : { width: 1440, height: 900 } });
    await page.addInitScript(() => {
      window.__cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    for (const f of ['index.html', 'thuc-don.html']) {
      await page.goto(REAL + f);
      await page.waitForLoadState('networkidle');
      expect(await page.evaluate(() => window.__cls), f).toBeLessThan(0.1);
    }
    // the measure itself works: a block pushed in at the top counts
    await page.evaluate(() => { const d = document.createElement('div'); d.textContent = 'x'; d.className = 'goi'; document.body.prepend(d); });
    await expect.poll(() => page.evaluate(() => window.__cls)).toBeGreaterThan(0.001);
    await page.close();
  });
});

test.describe('the filled build shows every part', () => {
  test('home: the dish of the day, shelf, new, sugar levels, toppings with their own prices, tray, Pan and the map, place with its facts', async ({ page }, testInfo) => {
    await page.goto(`${FILLED}index.html`);
    for (const id of ['mon-ngay-t', 'ke-t', 'moi-t', 'ngot-t', 'them-t', 'khay-t', 'chu-quan-t', 'quan-t']) await expect(page.locator(`#${id}`)).toBeVisible();
    await expect(page.locator('main > section .goi')).toHaveText(['“Khát rồi, uống gì đây?”', '“Chưa biết chọn gì?”', '“Trà gì nào?”', '“Có gì mới không?”', '“Ngọt bao nhiêu là vừa?”', '“Thêm gì vào ly?”', '“Hai ly thì cầm sao?”', '“Ai là chủ quán thế?”', '“Quán ở đâu nhỉ?”']);
    await expect(page.locator('main > section .dap')).toHaveText(['Một ngụm, ô la!', 'Món của ngày đây!', 'Kệ nhà Oola đây!', 'Trong vòng có món mới!', 'Có 5 mức, bạn chọn.', 'Thêm topping nhé.', 'Hai ly là vừa một khay.', 'Pan đây!', 'Quán ở Khu Thử.']);
    await expect(page.locator('.nam li')).toHaveCount(5);
    await expect(page.locator('#topping .gia')).toHaveText(['+5.000đ', '+7.000đ']);
    await expect(page.locator('.the-gia')).toHaveCount(0);
    await expect(page.locator('.ke-hang li')).toHaveCount(5);
    await expect(page.locator('.ba li')).toHaveCount(3);
    await expect(page.locator('.ds li')).toHaveText([/Số 1 Đường Thử, Khu Thử/, /Mở cửa 08:00 – 22:00 Thứ Hai – Thứ Sáu/, /Mở cửa 07:30 – 22:30 Thứ Bảy – Chủ Nhật/, /Ngày nghỉ: mùng 1 Tết/, /0900.000.000/, /Nhắn Zalo/, /Facebook của quán/, /Gửi xe máy trước cửa thử/, /Mười hai chỗ ngồi thử/]);
    await expect(page.locator('.ds li svg')).toHaveCount(9);
    await expect(page.locator('.ds a[href="https://www.facebook.com/trang-thu"]')).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(page.locator('#quan .nut')).toHaveAttribute('href', 'https://maps.app.goo.gl/thu123');
    if (isPhone(testInfo)) await expect(page.locator('.day a').nth(2)).toHaveAttribute('href', 'tel:+84900000000');
  });
  // ISTQB boundary values of the opening hours, by the shop's clock (Friday 4 December 2026)
  for (const [time, day, vi] of [['07:59', 0, 'Đang nghỉ · mở lại lúc 08:00'], ['08:00', 0, 'Đang mở · đến 22:00'], ['21:59', 0, 'Đang mở · đến 22:00'], ['22:00', 0, 'Đang nghỉ · mở lại lúc 07:30, Thứ Bảy'], ['22:29', 1, 'Đang mở · đến 22:30'], ['23:00', 2, 'Đang nghỉ · mở lại lúc 08:00, Thứ Hai']]) {
    test(`the "open now" line at ${time}, day ${day}`, async ({ page }, testInfo) => {
      test.skip(isPhone(testInfo), 'runs once');
      await page.clock.setFixedTime(shopTime(time, day));
      await page.goto(`${FILLED}index.html`);
      await expect(page.locator('.status')).toHaveText(vi);
    });
  }
  test('menu: two sizes, the sugar and ice scale, the price note', async ({ page }) => {
    await page.goto(`${FILLED}thuc-don.html`);
    await expect(page.locator('#nhom-mot .dau-gia > *')).toHaveText(['Ly vừa', 'Ly lớn']);
    // each price says its size, for a screen reader (the head of the columns is hidden from it) and for a narrow column
    await expect(page.locator('#mon-ly-thu-mot .gia')).toHaveText(['Ly vừa 35.000đ', 'Ly lớn 42.000đ']);
    await expect(page.locator('.ngotda li')).toHaveCount(2);
    await expect(page.locator('.ghi-chu')).toHaveText('Ghi chú thử về giá.');
  });
});

test.describe('every answer says only what the data holds', () => {
  const inLanguage = (value, lang) => (value && typeof value === 'object' ? value[lang] || value.vi : value) || '';
  const written = (price) => `${price.toLocaleString('de-DE')}đ`;
  for (const [name, base] of Object.entries(BUILDS)) {
    test(`${name}: the count of dishes, the price of the toppings, the area, the shelf, the new dishes and the facts of the place, in both languages`, async ({ page }) => {
      const { shop, menu } = DATA[name];
      const everything = menu.categories.flatMap((group) => group.items);
      const dishes = menu.categories.filter((group) => !group.addOn).flatMap((group) => group.items);
      const toppings = menu.categories.filter((group) => group.addOn).flatMap((group) => group.items);
      const onePrice = toppings.length && toppings.every((topping) => topping.price && topping.price === toppings[0].price) ? toppings[0].price : null;
      const wholeWeek = shop.hours.length === 1 && new Set(shop.hours[0].days).size === 7 ? shop.hours[0] : null;
      for (const [lang, home, menuPage] of [['vi', 'index.html', 'thuc-don.html'], ['en', 'en/index.html', 'en/menu.html']]) {
        const nameOf = (dish) => inLanguage(dish, lang);
        await page.goto(base + home);
        await expect(page.locator('h1 .dap')).toHaveText(lang === 'vi' ? 'Một ngụm, ô la!' : 'One sip, oh la!');
        if (!everything.length) {
          await expect(page.locator('main .dap')).toHaveCount(1);
          await expect(page.locator('main h2, main [data-dish-change], main .ke-hang, main .ba, main .la-o, main .ds, .ke-cuoi')).toHaveCount(0);
          await expect(page.locator('.mo-dau .than, .mo-dau .nut')).toHaveCount(0);
          await page.goto(base + menuPage);
          await expect(page.locator('main .dap, .dong')).toHaveCount(0);
          continue;
        }
        const lead = page.locator('.mo-dau .than');
        await expect(lead).toContainText(inLanguage(shop.line, lang));
        await expect(lead).toContainText(inLanguage(shop.address, lang).split(',')[0]);
        if (wholeWeek) await expect(lead).toContainText(`${wholeWeek.open} – ${wholeWeek.close}`);
        else await expect(lead).not.toContainText('–');

        const withCore = dishes.filter((dish) => dish.core);
        const choices = await page.evaluate(() => JSON.parse(document.getElementById('dish-data').textContent));
        expect(choices.map((dish) => dish.name)).toEqual(withCore.map(nameOf));
        expect(choices.map((dish) => dish.price)).toEqual(withCore.map((dish) => written(dish.price)));
        expect(withCore.map(nameOf)).toContain(await page.locator('[data-dish-link]').textContent());

        const shelf = everything.filter((dish) => dish.shelf).slice(0, 5);
        await expect(page.locator('.ke-hang .ten')).toHaveText(shelf.map(nameOf));
        await expect(page.locator('.ke-hang .gia')).toHaveText(shelf.map((dish) => written(dish.price)));
        await expect(page.locator('.ke .nuts .nut')).toHaveText(new RegExp(`\\b${dishes.length}\\b`));
        const fresh = everything.filter((dish) => dish.new).slice(0, 3);
        await expect(page.locator('.ba h3')).toHaveText(fresh.map(nameOf));
        await expect(page.locator('.ba .gia')).toHaveText(fresh.filter((dish) => dish.price).map((dish) => written(dish.price)));
        await expect(page.locator('.ba .san')).toHaveCount(fresh.length);
        await expect(page.locator('.ba .san > .vong.rong')).toHaveCount(fresh.filter((dish) => !dish.cup && !dish.core).length);
        await expect(page.locator('.ba .nhan-giot')).toHaveText(fresh.map(() => (lang === 'vi' ? 'Mới' : 'New')));

        await expect(page.locator('.o-la .ten')).toHaveText(toppings.map(nameOf));
        if (onePrice) {
          await expect(page.locator('#them-t')).toContainText(written(onePrice));
          await expect(page.locator('.the-gia')).toHaveText(`+${written(onePrice)}`);
          await expect(page.locator('#topping .gia')).toHaveCount(0);
        } else {
          await expect(page.locator('#them-t')).not.toContainText(/\d/);
          await expect(page.locator('.the-gia')).toHaveCount(0);
          await expect(page.locator('#topping .gia')).toHaveText(toppings.map((topping) => `+${written(topping.price)}`));
        }

        await expect(page.locator('#quan-t')).toContainText(inLanguage(shop.area, lang));
        const facts = page.locator('.ds');
        await expect(facts).toContainText(inLanguage(shop.address, lang));
        for (const row of shop.hours) await expect(facts).toContainText(`${row.open} – ${row.close}`);
        await expect(facts.locator('a[href^="tel:"]')).toHaveCount(shop.phone ? 1 : 0);
        await expect(facts.locator('a[href*="zalo.me"]')).toHaveCount(shop.zalo ? 1 : 0);
        await expect(facts.locator('a[href*="facebook.com"]')).toHaveCount(shop.facebook ? 1 : 0);
        for (const fact of [shop.parking, shop.seating]) if (fact) await expect(facts).toContainText(inLanguage(fact, lang));
        await expect(facts.locator('li')).toHaveCount(1 + shop.hours.length + (shop.holidays ? 1 : 0) + [shop.phone, shop.zalo, shop.facebook, shop.parking, shop.seating].filter(Boolean).length);
        await expect(page.locator('#hai-ly')).toHaveCount(shop.tray ? 1 : 0);
        await expect(page.locator('#ngot-t')).toHaveCount(menu.options?.sugar?.length ? 1 : 0);

        await page.goto(base + menuPage);
        await expect(page.locator('h1 .dap')).toHaveText(lang === 'vi' ? `${dishes.length} món, mời bạn chọn.` : `${dishes.length} drinks and snacks. Take your pick.`);
        await expect(page.locator('.dong')).toHaveCount(everything.length);
        expect(await page.locator('.dong .gia').evaluateAll((prices) => prices.filter((price) => price.textContent.trim().startsWith('+')).length)).toBe(toppings.length);
      }
    });
  }
});

test.describe('404', () => {
  for (const path of ['khong-co-trang.html', 'en/khong-co/trang.html']) {
    test(`an unknown address (${path}) answers 404 with a page whose links work from any depth`, async ({ page, problems }) => {
      const res = await page.goto(path);
      expect(res.status()).toBe(404);
      await expect(page.locator('h1')).toHaveText('Vòng này trống.');
      await expect(page.locator('main [lang="en"]')).toContainText('This ring is empty.');
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
      await settled(page);
      // the browser logs the page's own 404 status; nothing else may go wrong
      expect(problems.filter((x) => !/status of 404/.test(x))).toEqual([]);
      await page.locator('main .nut', { hasText: 'Thực đơn' }).click();
      await expect(page).toHaveURL(new RegExp(`${BASE_PATH}thuc-don\\.html$`));
    });
    // ISTQB error guessing: 404.html carries <base href>, so a plain "#main" would lead to the home page's content.
    test(`the skip link of the 404 page (${path}) stays on the page and moves the focus to its content`, async ({ page }) => {
      await page.goto(path);
      await page.keyboard.press('Tab');
      await expect(page.locator('.skip')).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.locator('#main')).toBeFocused();
      await expect(page).toHaveURL(atPage(path));
      await expect(page.locator('h1')).toHaveText('Vòng này trống.');
    });
  }
});

test('the foot stands at the bottom of the window even under a short page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1600 });
  await page.goto('khong-co-trang.html');
  const b = await page.locator('.chantrang').boundingBox();
  expect(Math.round(b.y + b.height)).toBe(1600);
});

test('links: every internal reference of every page answers 200; outside links are https and open safely', async ({ page, request }, testInfo) => {
  test.skip(isPhone(testInfo), 'runs once');
  const seen = new Set();
  for (const base of [REAL, FILLED]) {
    for (const p of [...PAGES.map((x) => x.file), 'nope.html']) {
      await page.goto(base + p);
      const refs = await page.evaluate(() => [
        ...[...document.querySelectorAll('a[href]')].map((a) => ({ url: a.href, ext: a.target === '_blank', rel: a.rel, raw: a.getAttribute('href') })),
        ...[...document.querySelectorAll('img[src], link[href], script[src]')].map((e) => ({ url: e.src || e.href, raw: '', meta: e.tagName === 'LINK' })),
      ]);
      for (const r of refs) {
        const u = new URL(r.url);
        if (u.protocol === 'tel:') continue;
        if (u.hostname !== 'localhost') {
          expect(u.protocol, r.url).toBe('https:');
          if (r.meta) continue; // canonical and hreflang: the public address, never fetched
          expect(r.ext, r.url).toBe(true);
          expect(r.rel, r.url).toBe('noopener noreferrer');
          continue;
        }
        expect(r.raw.startsWith('/'), `${p}: root-absolute ${r.raw}`).toBe(false);
        const key = u.origin + u.pathname;
        if (seen.has(key)) continue;
        seen.add(key);
        expect((await request.get(key)).status(), `${p} -> ${key}`).toBe(200);
      }
    }
  }
  expect(seen.size).toBeGreaterThan(80);
});
