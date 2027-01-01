import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../src/css/main.css', import.meta.url), 'utf8');
const colour = (name) => css.match(new RegExp(`--${name}: (#[0-9A-F]{6});`))[1];
const channels = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const asHex = (rgb) => `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
const mixed = (parts) => asHex([0, 1, 2].map((channel) => parts.reduce((sum, [hex, share]) => sum + channels(hex)[channel] * share, 0)));
const luminance = (hex) => {
  const [r, g, b] = channels(hex).map((channel) => (channel / 255 <= 0.04045 ? channel / 255 / 12.92 : ((channel / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (one, other) => {
  const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
};

const COPPER = colour('dong');
const CREAM = colour('sua');
const CHARCOAL = colour('nau');
const LAMP_AMBER = colour('den');
const WHITE = colour('trang');
const SAND = colour('cat');
const AA_TEXT = 4.5;
const AA_SHAPE = 3;

describe('the palette of the shop, and the sand band mixed from it', () => {
  test('the four colours of the identity stay as the shop has them', () => {
    assert.deepEqual([COPPER, CREAM, CHARCOAL, LAMP_AMBER, WHITE], ['#9A4E1E', '#F7ECDD', '#2B2724', '#EDB26B', '#FFFFFF']);
  });
  test('the sand is 77.5 % cream, 17.5 % lamp amber and 5 % charcoal: no colour from outside the palette', () => {
    assert.equal(mixed([[CREAM, 0.775], [LAMP_AMBER, 0.175], [CHARCOAL, 0.05]]), SAND);
    assert.equal(SAND, '#EBD8C0');
  });
  test('the sand is told from the cream beside it, and is no darker than a ground for small text allows', () => {
    assert.ok(contrast(SAND, CREAM) > 1.15, `sand against cream: ${contrast(SAND, CREAM).toFixed(2)}`);
    assert.ok(contrast(CHARCOAL, SAND) > 10, `charcoal on sand: ${contrast(CHARCOAL, SAND).toFixed(2)}`);
  });
});

describe('every pair of text and ground reaches WCAG 2.2 AA (4.5 to 1)', () => {
  const pairs = [
    ['charcoal on cream', CHARCOAL, CREAM],
    ['charcoal on white', CHARCOAL, WHITE],
    ['charcoal on sand', CHARCOAL, SAND],
    ['charcoal on lamp amber (a tile, the price tag)', CHARCOAL, LAMP_AMBER],
    ['cream on charcoal (a tile, the footer)', CREAM, CHARCOAL],
    ['cream on copper (the answer)', CREAM, COPPER],
    ['white on copper (a button, a tile)', WHITE, COPPER],
    ['lamp amber on charcoal', LAMP_AMBER, CHARCOAL],
    ['copper on cream (a price, a link)', COPPER, CREAM],
    ['copper on white (a price)', COPPER, WHITE],
    ['the darker copper on sand (a price)', colour('dong-tren-cat'), SAND],
    ['the second text colour on cream', colour('nau-nhat'), CREAM],
    ['the second text colour on white', colour('nau-nhat'), WHITE],
    ['the second text colour of the sand, on sand', colour('nau-nhat-tren-cat'), SAND],
  ];
  for (const [name, words, ground] of pairs) test(`${name}: ${contrast(words, ground).toFixed(2)} to 1`, () => assert.ok(contrast(words, ground) >= AA_TEXT));
  test('the copper answer tile and the copper button stand out from the sand as shapes (3 to 1)', () => assert.ok(contrast(COPPER, SAND) >= AA_SHAPE, contrast(COPPER, SAND).toFixed(2)));
  test('the grounds name only these pairs: sand takes its own price and second colour', () => {
    assert.match(css, /\.nen-cat \{ --nen: var\(--cat\); --chu: var\(--nau\); --phu: var\(--nau-nhat-tren-cat\); --reo: var\(--dong-tren-cat\); --o: var\(--dong\); --tren: var\(--trang\);/);
    assert.match(css, /\.o-la\.o-den \{ --nen: var\(--den\); --chu: var\(--nau\); --phu: var\(--nau\); --reo: var\(--nau\); \}/);
    assert.match(css, /\.nhom\.o-den \{ background: var\(--den\); color: var\(--nau\); \}/);
    assert.match(css, /\.the-gia \{[^}]*background: var\(--den\); color: var\(--nau\);/);
  });
});

describe('Pan and the map: the words on the sea and on the paper of the legend and the licence line, and a legend that tells the colours of the map', () => {
  const pan = readFileSync(new URL('../../src/css/pan.css', import.meta.url), 'utf8');
  const drawing = (name) => readFileSync(new URL(`../../src/pan/ban-do-${name}.svg`, import.meta.url), 'utf8').toUpperCase();
  const own = (name) => { const value = pan.match(new RegExp(`--${name}: (#[0-9a-f]{6}|var\\(--([a-z]+)\\));`)); return (value[2] ? colour(value[2]) : value[1]).toUpperCase(); };
  for (const [name, words, ground] of [['charcoal on the sea', CHARCOAL, own('nuoc')], ['charcoal on the paper (the legend, the licence line)', CHARCOAL, own('giay')], ['paper on copper (this shop)', own('giay'), COPPER], ['paper on charcoal (the pressed button)', own('giay'), CHARCOAL]]) {
    test(`${name}: ${contrast(words, ground).toFixed(2)} to 1`, () => assert.ok(contrast(words, ground) >= AA_TEXT));
  }
  test('every colour of a legend is a colour of its map', () => {
    for (const [map, zones] of [['viet-nam', ['vung-v1', 'vung-v2', 'vung-v3']], ['ecopark', ['vung-k5', 'nuoc', 'vung-k4', 'vung-v2', 'vung-k1', 'vung-truong']]]) for (const zone of zones) {
      assert.ok(drawing(map).includes(own(zone)), `${map}: ${zone} ${own(zone)}`);
      assert.ok(pan.includes(`.m-${zone.replace('vung-', '')} { background: var(--${zone}); }`), zone);
    }
  });
  test('no colour is named that nothing uses', () => {
    for (const [, name] of pan.matchAll(/--([a-z0-9-]+): (?:#[0-9a-f]{6}|var\(--[a-z]+\));/g)) assert.ok(pan.includes(`var(--${name})`), name);
  });
  test(`the pin of this shop is told from the copper quarter of the three shops: ${contrast(own('vung-v2'), COPPER).toFixed(2)} to 1`, () => {
    assert.equal(own('vung-k5'), COPPER);
    assert.ok(contrast(own('vung-v2'), COPPER) >= AA_SHAPE);
  });
});

describe('the dotted rules under the rows of the menu and between the facts of the place', () => {
  const RULE_ON_CREAM_AND_WHITE = colour('cham-tren-sua');
  const RULE_ON_SAND = colour('cham-tren-cat');
  const EASILY_SEEN = 1.35;
  test('two colours, kept with the palette: one for the cream and the white, a darker one for the sand', () => {
    assert.deepEqual([RULE_ON_CREAM_AND_WHITE, RULE_ON_SAND], ['#DCC8AB', '#C9AF8B']);
    assert.ok(luminance(RULE_ON_SAND) < luminance(RULE_ON_CREAM_AND_WHITE));
  });
  test('each ground names its rule, and every dotted line is drawn with the rule of its ground', () => {
    assert.match(css, /\.nen-sua \{[^}]*--cham: var\(--cham-tren-sua\); \}/);
    assert.match(css, /\.nen-trang \{[^}]*--cham: var\(--cham-tren-sua\); \}/);
    assert.match(css, /\.nen-cat \{[^}]*--cham: var\(--cham-tren-cat\); \}/);
    const dottedLines = [...css.matchAll(/\bdotted ([^;}]+)/g)].map((line) => line[1].trim());
    assert.equal(dottedLines.length, 2);
    for (const drawnWith of dottedLines) assert.equal(drawnWith, 'var(--cham)');
  });
  for (const [ground, rule, under] of [['cream', RULE_ON_CREAM_AND_WHITE, CREAM], ['white', RULE_ON_CREAM_AND_WHITE, WHITE], ['sand', RULE_ON_SAND, SAND]]) {
    test(`on ${ground} the rule is seen and stays far lighter than the words: ${contrast(rule, under).toFixed(2)} to 1`, () => {
      assert.ok(contrast(rule, under) >= EASILY_SEEN);
      assert.ok(contrast(rule, under) < AA_SHAPE);
    });
  }
  test('no colour is written below the palette at the head of the stylesheet, but the black of the printed page', () => {
    const belowThePalette = css.slice(css.indexOf('}', css.indexOf(':root {')));
    assert.deepEqual(belowThePalette.match(/#[0-9A-Fa-f]{3,8}\b|\brgba?\(|\bhsla?\(/g), ['#000']);
  });
});
