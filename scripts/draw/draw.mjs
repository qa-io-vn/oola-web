// Draws src/art/ again: the cores of the rings (ruot-*.svg), the cups (ly-*.svg) and the big name made of two lids,
// two straws and a number tag (vong-oola.svg). Run it after a change in cores.mjs or cups.mjs.
// usage: node scripts/draw/draw.mjs [folder]        default folder: src/art
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { begin, svg, put, P } from './lib.mjs';
import { CORES, core } from './cores.mjs';
import { CUPS, cup } from './cups.mjs';

const out = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'art');
mkdirSync(out, { recursive: true });
for (const f of readdirSync(out)) if (/^(ruot|ly)-/.test(f)) rmSync(path.join(out, f));
for (const k of Object.keys(CORES)) {
  begin(`ruot-${k}`);
  writeFileSync(path.join(out, `ruot-${k}.svg`), svg('-50 -50 100 100', core(k)));
}
for (const k of Object.keys(CUPS)) {
  begin(`ly-${k}`);
  writeFileSync(path.join(out, `ly-${k}.svg`), svg('0 0 300 520', put(150, 500, 2.3, cup(k))));
}

// the name in things: the shapes of the logo, with two straws side by side for the l
const slantedStraw = (x, h, w = 20) => {
  const [d, k] = [w * 0.57, w * 0.17];
  const L = Math.hypot(w, d);
  const u = [(w / L) * k, (d / L) * k];
  const n = (v) => +v.toFixed(2);
  return `M${n(x)} ${n(-k)}V${n(-h + d + k)}Q${n(x)} ${n(-h + d)} ${n(x + u[0])} ${n(-h + d - u[1])}L${n(x + w - u[0])} ${n(-h + u[1])}Q${n(x + w)} ${n(-h)} ${n(x + w)} ${n(-h + k)}V${n(-k)}Q${n(x + w)} 0 ${n(x + w - k)} 0H${n(x + k)}Q${n(x)} 0 ${n(x)} ${n(-k)}Z`;
};
const lids = 'M0 -100A101.5 101.5 0 1 1 203 -100A101.5 101.5 0 1 1 0 -100ZM43 -100A58.5 58.5 0 1 0 160 -100A58.5 58.5 0 1 0 43 -100ZM213 -100A101.5 101.5 0 1 1 416 -100A101.5 101.5 0 1 1 213 -100ZM256 -100A58.5 58.5 0 1 0 373 -100A58.5 58.5 0 1 0 256 -100Z';
const tag = 'M518 -100A100 100 0 0 1 718 -100V-13A13 13 0 0 1 705 0H618A100 100 0 0 1 518 -100ZM561 -100A57 57 0 1 0 675 -100A57 57 0 1 0 561 -100Z';
writeFileSync(path.join(out, 'vong-oola.svg'), svg('0 -318 718 319.5', `<path fill="${P.hong}" d="${lids}${slantedStraw(446, 311)}${slantedStraw(468, 318)}${tag}"/>`));
console.log(`${Object.keys(CORES).length} cores, ${Object.keys(CUPS).length} cups and the big name in ${out}`);
