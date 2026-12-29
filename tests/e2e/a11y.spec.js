// Accessibility with axe-core (WCAG 2.2 AA + best practice, no violation of any impact) on every page of the three
// builds, at 1440 px and 390 px (the two projects). The site has one look (the shop's own colours), also on a device
// that asks for a dark theme.
import AxeBuilder from '@axe-core/playwright';
import { test, expect, PAGES, BUILDS, settled } from './fixtures.js';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

for (const [name, base] of Object.entries(BUILDS)) {
  for (const file of [...PAGES.map((p) => p.file), 'khong-co-trang.html']) {
    test(`axe, ${name}: ${file}`, async ({ page }) => {
      await page.goto(base + file);
      await settled(page);
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      const report = violations.map((v) => `${v.id} [${v.impact}]: ${v.help}\n   ${v.nodes.slice(0, 4).map((n) => `${n.target.join(' ')}  ${n.any[0]?.message || n.failureSummary || ''}`).join('\n   ')}`).join('\n');
      expect(violations, report).toEqual([]);
    });
  }
}

test('headings go down one level at a time, and there is one h1', async ({ page }) => {
  for (const p of PAGES) {
    await page.goto(p.file);
    const levels = await page.locator('h1, h2, h3, h4').evaluateAll((e) => e.map((h) => Number(h.tagName[1])));
    expect(levels[0], p.file).toBe(1);
    expect(levels.filter((l) => l === 1), p.file).toHaveLength(1);
    for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1], `${p.file}: heading ${i}`).toBeLessThanOrEqual(1);
  }
});

test('words in the other language carry their lang', async ({ page }) => {
  await page.goto('thuc-don.html');
  await expect(page.locator('#mon-o-long-nhai-sua .en')).toHaveAttribute('lang', 'en');
  await page.goto('en/menu.html');
  await expect(page.locator('#mon-o-long-nhai-sua .en')).toHaveAttribute('lang', 'vi');
});

test.describe('a device that asks for a dark theme', () => {
  test.use({ colorScheme: 'dark' });
  test('gets the same cream page', async ({ page }) => {
    await page.goto('index.html');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(247, 236, 221)');
  });
});

test.describe('a device that asks for less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('no animation, no transition, no smooth scroll', async ({ page }) => {
    await page.goto('index.html');
    const before = await page.locator('[data-dish-link]').textContent();
    await page.locator('.doi-mon').click();
    await expect(page.locator('[data-dish-link]')).not.toHaveText(before);
    await expect(page.locator('.oola-lon .ruot')).toHaveClass(/moi-vao/);
    const s = await page.evaluate(() => ({ a: getComputedStyle(document.querySelector('.oola-lon .ruot')).animationName, turned: getComputedStyle(document.querySelector('.oola-lon .ruot')).transform, t: getComputedStyle(document.querySelector('.nut')).transitionDuration, cup: getComputedStyle(document.querySelector('.san .ly')).transitionDuration, s: getComputedStyle(document.documentElement).scrollBehavior }));
    expect(s.a).toBe('none');
    expect(s.turned).toBe('none');
    expect(parseFloat(s.t)).toBe(0);
    expect(parseFloat(s.cup)).toBe(0);
    expect(s.s).toBe('auto');
  });
});
