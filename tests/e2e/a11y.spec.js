// Accessibility with axe-core (WCAG 2.2 AA + best practice, no violation of any impact) on every page of both renders,
// in the light and the dark theme, at 1440 px and 390 px (the two projects).
import AxeBuilder from '@axe-core/playwright';
import { test, expect, PAGES, BUILDS, openNav, isPhone } from './fixtures.js';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
async function scan(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const report = violations.map((v) => `${v.id} [${v.impact}]: ${v.help}\n   ${v.nodes.slice(0, 4).map((n) => `${n.target.join(' ')}  ${n.any[0]?.message || n.failureSummary || ''}`).join('\n   ')}`).join('\n');
  return { violations, report };
}

for (const scheme of ['light', 'dark']) {
  test.describe(`axe, ${scheme} theme`, () => {
    test.use({ colorScheme: scheme });
    for (const [name, base] of Object.entries(BUILDS)) {
      for (const p of [...PAGES, { file: 'khong-co-trang.html' }]) {
        test(`${name}: ${p.file}`, async ({ page }) => {
          await page.goto(base + p.file);
          const { violations, report } = await scan(page);
          expect(violations, report).toEqual([]);
        });
      }
    }
  });
}

test('the open phone menu passes axe', async ({ page }, testInfo) => {
  test.skip(!isPhone(testInfo), 'phone only');
  await page.goto(`${BUILDS.filled}index.html`);
  await openNav(page);
  const { violations, report } = await scan(page);
  expect(violations, report).toEqual([]);
});

test.describe('dark theme', () => {
  test.use({ colorScheme: 'dark' });
  test('follows the device: the evening palette and the dark lettering of the logo', async ({ page }) => {
    await page.goto('index.html');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(34, 18, 26)');
    expect(await page.locator('.hero').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(142, 15, 67)');
    expect(await page.locator('.logo picture img').evaluate((e) => e.currentSrc)).toMatch(/wordmark-gon-toi\.svg$/);
  });
});
test('light theme: milk cream, dragon-fruit pink hero, day lettering', async ({ page }) => {
  await page.goto('index.html');
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 248, 240)');
  expect(await page.locator('.hero').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(192, 24, 92)');
  expect(await page.locator('.logo picture img').evaluate((e) => e.currentSrc)).toMatch(/wordmark-gon\.svg$/);
});
