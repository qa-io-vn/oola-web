import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { vietnamDayNumber, dishOfDayIndex, anotherDishIndex } from '../../src/js/mon-cua-ngay.mjs';
import { dishOfDayChoices } from '../../src/templates/lib.mjs';

const at = (vietnamTime) => Date.parse(`${vietnamTime}+07:00`);
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const ruleAsTheOwnerWroteIt = (wholeDaysSince1970InVietnam, dishCount) => (Math.imul(wholeDaysSince1970InVietnam, 2654435761) >>> 0) % dishCount;
const MENU = JSON.parse(readFileSync(new URL('../../data/menu.json', import.meta.url), 'utf8'));
const REAL_CHOICES = dishOfDayChoices(MENU);

describe('the day in Vietnam: whole days since 1970-01-01, counted seven hours ahead of UTC', () => {
  const days = [
    ['1970-01-01T00:00:00', 0],
    ['1970-01-01T23:59:59.999', 0],
    ['1970-01-02T00:00:00', 1],
    ['1969-12-31T23:59:59', -1],
    ['2026-01-01T00:00:00', 20454],
    ['2026-12-29T12:00:00', 20816],
    ['2026-12-29T23:59:59.999', 20816],
    ['2026-12-30T00:00:00', 20817],
  ];
  for (const [vietnamTime, day] of days) test(`${vietnamTime} in Vietnam is day ${day}`, () => assert.equal(vietnamDayNumber(at(vietnamTime)), day));
  test('the day changes at midnight in Vietnam, which is 17:00 UTC, wherever the guest’s own clock stands', () => {
    assert.equal(vietnamDayNumber(Date.parse('2026-12-29T16:59:59.999Z')), 20816);
    assert.equal(vietnamDayNumber(Date.parse('2026-12-29T17:00:00.000Z')), 20817);
  });
});

describe('the dish of the day: index = (Math.imul(day, 2654435761) >>> 0) % the number of dishes', () => {
  const documented = [
    ['2026-01-01T00:00:00', 47, 16],
    ['2026-12-29T12:00:00', 47, 20],
    ['2026-12-30T00:00:00', 47, 7],
    ['2027-01-01T08:30:00', 47, 23],
    ['2026-01-01T00:00:00', 5, 3],
    ['2026-12-29T12:00:00', 5, 2],
    ['1970-01-01T00:00:00', 47, 0],
    ['1969-12-31T23:59:59', 47, 13],
  ];
  for (const [vietnamTime, dishCount, index] of documented) test(`${vietnamTime}, ${dishCount} dishes: dish number ${index}`, () => assert.equal(dishOfDayIndex(at(vietnamTime), dishCount), index));
  test('the menu of the shop has 47 dishes to choose from; on 29 December 2026 the dish is Ô Long Nhiệt Đới', () => {
    assert.equal(REAL_CHOICES.length, 47);
    assert.equal(REAL_CHOICES[dishOfDayIndex(at('2026-12-29T12:00:00'), REAL_CHOICES.length)].vi, 'Ô Long Nhiệt Đới');
  });
  test('the whole day long the same dish; 23:59 and 00:00 in Vietnam show two different dishes', () => {
    const lastMinute = dishOfDayIndex(at('2026-12-29T23:59:00'), 47);
    assert.equal(dishOfDayIndex(at('2026-12-29T00:00:00'), 47), lastMinute);
    assert.equal(dishOfDayIndex(at('2026-12-29T12:34:56'), 47), lastMinute);
    assert.notEqual(dishOfDayIndex(at('2026-12-30T00:00:00'), 47), lastMinute);
  });
  test('the function is the rule, for every day of three years and every size of menu up to 60', () => {
    for (let day = 20454; day < 20454 + 3 * 365; day++) {
      for (let dishCount = 1; dishCount <= 60; dishCount++) {
        const index = dishOfDayIndex(day * ONE_DAY_MS - 7 * 60 * 60 * 1000, dishCount);
        assert.equal(index, ruleAsTheOwnerWroteIt(day, dishCount));
        assert.ok(Number.isInteger(index) && index >= 0 && index < dishCount, `day ${day}, ${dishCount} dishes: ${index}`);
      }
    }
  });
  test('over the year 2026 every one of the 47 dishes has its day, and no dish stays two days running', () => {
    const indexes = Array.from({ length: 365 }, (_, n) => dishOfDayIndex(at('2026-01-01T12:00:00') + n * ONE_DAY_MS, 47));
    assert.equal(new Set(indexes).size, 47);
    assert.equal(indexes.filter((index, n) => n > 0 && index === indexes[n - 1]).length, 0);
  });
  test('one dish alone is the dish of every day', () => {
    for (let n = 0; n < 40; n++) assert.equal(dishOfDayIndex(at('2026-01-01T12:00:00') + n * ONE_DAY_MS, 1), 0);
  });
});

describe('another dish at a press: any of the others, never the one that shows', () => {
  const randomValues = [0, 0.0001, 0.2, 0.3333, 0.5, 0.75, 0.9, 0.999999];
  for (const dishCount of [2, 3, 5, 47]) {
    test(`${dishCount} dishes: never the dish that shows, always a dish of the list`, () => {
      for (let showing = 0; showing < dishCount; showing++) {
        for (const random of randomValues) {
          const next = anotherDishIndex(showing, dishCount, random);
          assert.notEqual(next, showing);
          assert.ok(Number.isInteger(next) && next >= 0 && next < dishCount, `${showing} -> ${next}`);
        }
      }
    });
    test(`${dishCount} dishes: every other dish can come, each as likely as the next`, () => {
      for (let showing = 0; showing < dishCount; showing++) {
        const evenSteps = Array.from({ length: dishCount - 1 }, (_, n) => (n + 0.5) / (dishCount - 1));
        const reached = evenSteps.map((random) => anotherDishIndex(showing, dishCount, random));
        assert.deepEqual([...new Set(reached)].sort((a, b) => a - b), Array.from({ length: dishCount }, (_, n) => n).filter((n) => n !== showing));
        assert.equal(reached.length, new Set(reached).size);
      }
    });
  }
  test('two dishes: a press always shows the other one', () => {
    for (const random of randomValues) {
      assert.equal(anotherDishIndex(0, 2, random), 1);
      assert.equal(anotherDishIndex(1, 2, random), 0);
    }
  });
});

describe('the script that the site serves holds these very functions', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  test('the module takes the time and the chance as numbers: it reads no clock, no dice and no page', () => {
    const source = readFileSync(new URL('../../src/js/mon-cua-ngay.mjs', import.meta.url), 'utf8');
    assert.doesNotMatch(source, /\bimport\b|\bDate\b|Math\.random|document|window/);
    assert.deepEqual([...source.matchAll(/^export function (\w+)/gm)].map((m) => m[1]), ['vietnamDayNumber', 'dishOfDayIndex', 'anotherDishIndex']);
  });
  test('the build puts them, without a module, in front of the site’s one script, and they answer there as they do here', () => {
    const dist = mkdtempSync(path.join(tmpdir(), 'oola-dish-'));
    try {
      execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root, env: { ...process.env, SITE_URL: '', DATA_DIR: '', DIST_DIR: dist }, stdio: 'pipe' });
      const served = readFileSync(path.join(dist, 'assets', 'site.js'), 'utf8');
      const pageScript = readFileSync(path.join(root, 'src', 'js', 'site.js'), 'utf8');
      assert.ok(served.startsWith("var OOLA_DISH = (function () {\n'use strict';\n"), served.slice(0, 60));
      assert.ok(served.endsWith(pageScript), 'the page script follows unchanged');
      const choosing = served.slice(0, served.length - pageScript.length);
      assert.match(choosing, /\n\}\)\(\);\n$/);
      assert.doesNotMatch(choosing, /\bexport\b|\bimport\b/);
      const inTheBrowser = new Function(`${choosing}return OOLA_DISH;`)();
      assert.deepEqual(Object.keys(inTheBrowser).sort(), ['anotherDishIndex', 'dishOfDayIndex', 'vietnamDayNumber']);
      for (const instant of [at('1969-12-31T23:59:59'), at('2026-12-29T12:00:00'), at('2026-12-29T23:59:59.999'), at('2026-12-30T00:00:00'), at('2031-07-04T08:15:00')]) {
        assert.equal(inTheBrowser.vietnamDayNumber(instant), vietnamDayNumber(instant));
        for (const dishCount of [1, 2, 7, REAL_CHOICES.length]) assert.equal(inTheBrowser.dishOfDayIndex(instant, dishCount), dishOfDayIndex(instant, dishCount));
      }
      for (const random of [0, 0.25, 0.5, 0.999]) for (const showing of [0, 3, REAL_CHOICES.length - 1]) assert.equal(inTheBrowser.anotherDishIndex(showing, REAL_CHOICES.length, random), anotherDishIndex(showing, REAL_CHOICES.length, random));
      assert.match(pageScript, /OOLA_DISH\.dishOfDayIndex\(Date\.now\(\), dishes\.length\)/);
      assert.match(pageScript, /OOLA_DISH\.anotherDishIndex\(showing, dishes\.length, Math\.random\(\)\)/);
    } finally {
      rmSync(dist, { recursive: true, force: true });
    }
  });
});
