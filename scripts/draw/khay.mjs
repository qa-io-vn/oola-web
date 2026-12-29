import { P, begin, svg, put, path, inkBehind } from './lib.mjs';
import { cup } from './cups.mjs';

export const TRAY_BOX = { left: -116, top: -246, width: 232, height: 254 };
export const TRAY_CUPS = ['tran-chau', 'o-long-sen-vang'];
export const TRAY_INK = 2.4;
const CUP_FOOT = -24;
const CUP_FROM_MIDDLE = 57;
const HANDLE = 'M-24 -238H24A12 12 0 0 1 36 -226V-208A12 12 0 0 1 24 -196H6.5V-20H-6.5V-196H-24A12 12 0 0 1 -36 -208V-226A12 12 0 0 1 -24 -238Z';
const HAND_HOLE = 'M-18 -223H18A6 6 0 0 1 18 -211H-18A6 6 0 0 1 -18 -223Z';
const FRONT = 'M-110 -34H110L101 -3Q99.6 4 93 4H-93Q-99.6 4 -101 -3Z';
const FRONT_LIP = 'M-110 -34H110L108.3 -28H-108.3Z';
const FRONT_SHADE = 'M58 -28H108.3L101 -3Q99.6 4 93 4H46Z';

const handle = () => inkBehind(HANDLE, TRAY_INK) + inkBehind(HAND_HOLE, TRAY_INK) + `<path fill-rule="evenodd" fill="${P.giay}" d="${HANDLE}${HAND_HOLE}"/>` + path('M-6.5 -196H6.5V-20H-6.5Z', 'giayDam');
const front = () => inkBehind(FRONT, TRAY_INK) + path(FRONT, 'giay') + path(FRONT_SHADE, 'giayDam') + path(FRONT_LIP, 'giaySang');
const cups = () => TRAY_CUPS.map((key, place) => put((place * 2 - 1) * CUP_FROM_MIDDLE, CUP_FOOT, 1, cup(key, { ink: TRAY_INK }))).join('');

export function khayQuai() {
  begin('khay-quai');
  return svg(`${TRAY_BOX.left} ${TRAY_BOX.top} ${TRAY_BOX.width} ${TRAY_BOX.height}`, handle() + cups() + front());
}
