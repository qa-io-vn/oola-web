// The logo as it hangs over the shop's door and stands on its cups: an O that is open at the top, two leaves in the
// opening, then "ola" in flared letters. Redrawn from photos of the sign (2026-12-24); when the shop finds the original
// file, put it into src/logo/ under the same names instead. Units: the O is 375 wide, the letters stand on y = 406.
import { P } from './lib.mjs';

const O = 'M47 120C10 150 0 200 0 245C0 350 85 410 190 410C295 410 375 350 375 250C375 195 355 150 325 125L298 152C306 180 308 215 308 250C308 330 260 380 195 380C120 380 65 320 65 240C65 205 68 175 77 148Z';
const leaves = (c) => `<g fill="none" stroke="${c}" stroke-linejoin="round"><path stroke-width="13" d="M25 7C120 4 218 45 230 170C120 182 32 125 25 7Z"/><path stroke-width="11" d="M25 7C60 40 105 65 158 103Q195 130 230 170M105 65Q104 40 92 14M158 103Q160 70 148 36M105 65Q75 62 38 64M158 103Q115 104 73 122"/><path stroke-width="10" d="M318 43C328 112 302 156 252 168C232 118 252 66 318 43Z"/><path stroke-width="8" d="M318 43Q290 88 252 168M296 82Q276 82 262 76M277 116Q258 114 244 106"/></g>`;
// o and a after Marcellus (SIL OFL), made as wide and as strong as on the sign; the l is drawn
const SMALL_O = 'M16.6-122.2Q16.6-149.1 26.6-172Q36.6-194.9 54.1-211.8Q71.6-228.7 95.3-238.2Q119.1-247.7 146.4-247.7Q173.3-247.7 197-238.8Q220.6-229.9 238.2-213.5Q255.8-197.1 265.9-173.5Q276-150 276-120.8Q276-96.3 267.5-73.7Q258.9-51.1 242.3-33.8Q225.6-16.4 201.5-6.1Q177.4 4.3 146 4.3Q119.3 4.3 95.8-4.5Q72.3-13.3 54.7-29.7Q37.1-46.1 26.9-69.5Q16.6-93 16.6-122.2ZM151.4-13.1Q168.3-13.1 182.5-19.7Q196.6-26.4 206.8-39Q217.1-51.6 222.8-69.7Q228.5-87.7 228.5-110.5Q228.5-136.2 223-158.2Q217.5-180.2 206.7-196.3Q195.9-212.3 179.5-221.3Q163.1-230.4 141.2-230.4Q124.3-230.4 110.3-223.8Q96.3-217.3 85.9-204.9Q75.6-192.6 69.9-174.6Q64.2-156.7 64.2-133.8Q64.2-108.2 69.8-86.1Q75.4-64 86.3-47.7Q97.2-31.4 113.5-22.2Q129.8-13.1 151.4-13.1Z';
const SMALL_A = 'M17.6-70Q17.6-88.7 25.3-102.5Q33-116.3 45.8-126Q58.6-135.7 75-141.8Q91.4-147.8 108.9-151.3Q126.5-154.7 143.6-156Q160.6-157.3 174.9-157.6L174.9-169.7Q174.9-185.3 170.8-196.7Q166.8-208.1 159.5-215.6Q152.1-223.1 141.8-226.7Q131.5-230.4 119.1-230.4Q110.6-230.4 102.3-229Q94-227.6 85.1-224.2Q76.2-220.9 66.3-215.2Q56.5-209.5 45.1-200.7L42.7-202.2L58.8-235.6Q66.7-239.2 74.3-241.4Q81.9-243.7 89.7-245.1Q97.5-246.5 105.7-247.1Q113.9-247.7 122.9-247.7Q147.8-247.7 165.5-241.7Q183.2-235.6 194.5-225.1Q205.7-214.5 210.9-200.4Q216.2-186.3 216.2-170.1L216.2-92.8Q216.2-72.6 216.8-57.5Q217.4-42.5 218.2-31.6Q219-20.6 220.3-13.3Q221.6-5.9 223.1-0.9L223.1 0L170.6 0L170.6-0.9Q171.8-4.7 172.4-9.5Q173-14.2 173.5-20.9Q168.5-16.6 161.7-12.1Q154.9-7.6 146.3-3.9Q137.6-0.2 127.1 2Q116.5 4.3 103.9 4.3Q62.6 4.3 40.1-15.1Q17.6-34.4 17.6-70ZM174.9-92.8L174.9-139.1Q153.3-138.8 133.4-136.6Q113.4-134.3 98.1-127.2Q82.8-120.1 73.7-106.9Q64.5-93.7 64.5-71.9Q64.5-43.9 78.5-29.2Q92.5-14.5 117.2-14.5Q128.6-14.5 138-17.7Q147.4-20.9 154.6-25.7Q161.8-30.6 166.8-36.4Q171.8-42.2 174.4-47.7Q174.9-56.7 174.9-67.7Q174.9-78.8 174.9-92.8Z';
const SMALL_L = 'M768 86L836 62Q829 130 829 235Q829 340 842 406H766Q778 340 778 235Q778 140 768 86Z';

/** The O with its leaves. */
export const mark = (c) => `<path fill="${c}" d="${O}"/>${leaves(c)}`;
/** The whole name. */
export const word = (c) => `${mark(c)}<path fill="${c}" d="${SMALL_L}"/><g fill="${c}" stroke="${c}" stroke-width="6"><path transform="translate(389 402) scale(1.25 1)" d="${SMALL_O}"/><path transform="translate(850 402) scale(1.25 1)" d="${SMALL_A}"/></g>`;
export const WORD_BOX = '0 0 1134 412';
const svg = (box, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>`;
/** Every file made of the logo: [path under src/, svg]. */
export const LOGO_FILES = [
  ['logo/logo.svg', svg(WORD_BOX, word(P.nau))],
  ['logo/logo-dem.svg', svg(WORD_BOX, word(P.sua))],
  ['logo/bieu-tuong.svg', svg('0 0 1000 1000', `<path fill="${P.dong}" d="M0 0H1000V1000H0Z"/><g transform="translate(218 188) scale(1.5)">${mark(P.sua)}</g>`)],
  ['art/ten-oola.svg', svg(WORD_BOX, word(P.dong))],
];
