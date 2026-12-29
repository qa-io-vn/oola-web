// Draws src/art/ again: the cores of the rings (ruot-*.svg), the cups (ly-*.svg), the big name
// (ten-oola.svg), the shop front (mat-tien.svg), the find-us drawing (dia-diem.svg), the two-cup tray (khay-quai.svg)
// and the logo files in src/logo/. Run it after a change in cores.mjs, cups.mjs, logo.mjs, mat-tien.mjs or khay.mjs.
// usage: node scripts/draw/draw.mjs [folder]        default folder: src/art
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { begin, svg, put } from './lib.mjs';
import { LOGO_FILES } from './logo.mjs';
import { CORES, core } from './cores.mjs';
import { CUPS, cup } from './cups.mjs';
import { matTien, diaDiem } from './mat-tien.mjs';
import { khayQuai } from './khay.mjs';

const SHELF = { ink: 2.6, cupHeight: 230, coreWidth: 60 };
const CORE_BOX = { side: 100 };
const CUP_BOX = { width: 300, height: 520, foot: 500, scale: 2.3 };
const coreInk = (SHELF.ink * CORE_BOX.side) / SHELF.coreWidth;
const cupInk = (SHELF.ink * CUP_BOX.height) / SHELF.cupHeight / CUP_BOX.scale;
const SCENES = { 'mat-tien': matTien, 'dia-diem': diaDiem, 'khay-quai': khayQuai };

const out = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'art');
mkdirSync(out, { recursive: true });
for (const f of readdirSync(out)) if (/^(ruot|ly)-/.test(f)) rmSync(path.join(out, f));
for (const k of Object.keys(CORES)) {
  begin(`ruot-${k}`);
  writeFileSync(path.join(out, `ruot-${k}.svg`), svg(`${-CORE_BOX.side / 2} ${-CORE_BOX.side / 2} ${CORE_BOX.side} ${CORE_BOX.side}`, core(k, { ink: coreInk })));
}
for (const k of Object.keys(CUPS)) {
  begin(`ly-${k}`);
  writeFileSync(path.join(out, `ly-${k}.svg`), svg(`0 0 ${CUP_BOX.width} ${CUP_BOX.height}`, put(CUP_BOX.width / 2, CUP_BOX.foot, CUP_BOX.scale, cup(k, { ink: cupInk }))));
}
for (const [name, draw] of Object.entries(SCENES)) writeFileSync(path.join(out, `${name}.svg`), draw());

for (const [f, body] of LOGO_FILES) if (f.startsWith('art/') || !process.argv[2]) writeFileSync(path.join(out, '..', f.startsWith('art/') && process.argv[2] ? path.join(path.basename(out), path.basename(f)) : f), body);
console.log(`${Object.keys(CORES).length} cores, ${Object.keys(CUPS).length} cups, ${Object.keys(SCENES).length} scenes and the big name in ${out}`);
