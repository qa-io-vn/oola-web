// Draws src/art/ again: the cores of the rings (ruot-*.svg), the cups (ly-*.svg), the big name
// (ten-oola.svg) and the logo files in src/logo/. Run it after a change in cores.mjs, cups.mjs or logo.mjs.
// usage: node scripts/draw/draw.mjs [folder]        default folder: src/art
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { begin, svg, put } from './lib.mjs';
import { LOGO_FILES } from './logo.mjs';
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

for (const [f, body] of LOGO_FILES) if (f.startsWith('art/') || !process.argv[2]) writeFileSync(path.join(out, '..', f.startsWith('art/') && process.argv[2] ? path.join(path.basename(out), path.basename(f)) : f), body);
console.log(`${Object.keys(CORES).length} cores, ${Object.keys(CUPS).length} cups and the big name in ${out}`);
