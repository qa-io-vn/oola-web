import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';
import { PORT, FILLED_PORT, EMPTY_PORT } from '../../playwright.config.js';

const site = JSON.parse(readFileSync(new URL('../../data/site.json', import.meta.url), 'utf8'));
export const SITE_URL = (process.env.SITE_URL || site.url).replace(/\/?$/, '/');
export const BASE_PATH = new URL(SITE_URL).pathname;
/** The site built from the committed data. */
export const REAL = `http://localhost:${PORT}${BASE_PATH}`;
/** The build of tests/fixtures/filled (invented facts, test only), served beside the real one. */
export const FILLED = `http://localhost:${FILLED_PORT}${BASE_PATH}`;
/** The build of tests/fixtures/empty (no menu, no fact), served beside the real one. */
export const EMPTY = `http://localhost:${EMPTY_PORT}${BASE_PATH}`;
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A URL that ends at this page of the site, wherever the site is served from. */
export const atPage = (file, hash = '') => new RegExp(`${escapeRe(BASE_PATH + file + hash)}$`);

export const PAGES = [
  { file: 'index.html', key: 'home', lang: 'vi', twin: 'en/index.html' },
  { file: 'thuc-don.html', key: 'menu', lang: 'vi', twin: 'en/menu.html' },
  { file: 'en/index.html', key: 'home', lang: 'en', twin: 'index.html' },
  { file: 'en/menu.html', key: 'menu', lang: 'en', twin: 'thuc-don.html' },
];
/** The builds the tests look at, by name. */
export const BUILDS = { real: REAL, empty: EMPTY, filled: FILLED };

/** Shop times (Asia/Ho_Chi_Minh is UTC+7). Friday 2026-12-04. */
export const shopTime = (hhmm, dayOffset = 0) => new Date(Date.parse(`2026-12-04T${hhmm}:00+07:00`) + dayOffset * 86_400_000);

/** True on the 390 px project. */
export const isPhone = (testInfo) => testInfo.project.name.startsWith('phone');

/** All fonts and drawings loaded, also the lazy ones. */
export const settled = (page) =>
  page.evaluate(async () => {
    document.querySelectorAll('img[loading="lazy"]').forEach((i) => i.removeAttribute('loading'));
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode()));
  });

/** problems: console errors and warnings, page errors, failed requests, HTTP >= 400 and any request off localhost. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.clock.setFixedTime(shopTime('10:00'));
    await use(page);
  },
  problems: async ({ page }, use) => {
    const problems = [];
    page.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') problems.push(`console.${m.type()}: ${m.text()}`);
    });
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
    page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
    page.on('response', (r) => {
      if (r.status() >= 400 && !r.request().isNavigationRequest()) problems.push(`http ${r.status()}: ${r.url()}`);
    });
    page.on('request', (r) => {
      const u = new URL(r.url());
      if (u.hostname !== 'localhost' && u.protocol !== 'data:') problems.push(`unexpected host: ${r.url()}`);
    });
    await use(problems);
  },
});

export { expect };
