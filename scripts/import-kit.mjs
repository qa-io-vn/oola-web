// Maintenance helper: copies the brand's logo SVGs, drink drawings, icons and theme out of the Oola design kit v1.0
// into src/ and data/. The kit stays the source: the site itself never reads the kit; run this only when the kit
// changes, then commit the new files.
// usage: node scripts/import-kit.mjs [kit folder]
//        (default: ../FNB/brands/oola/design/kit next to this repository)
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const kit = path.resolve(process.argv[2] || path.join(root, '..', 'FNB', 'brands', 'oola', 'design', 'kit'));
const L = await import(pathToFileURL(path.join(kit, '_src', 'lib.mjs')).href);
const { DRINKS } = await import(pathToFileURL(path.join(kit, '_src', 'art.mjs')).href);
const { C } = L;
const NS = 'xmlns="http://www.w3.org/2000/svg"';
const solo = (svg) => (svg.includes('xmlns=') ? svg : svg.replace('<svg ', `<svg ${NS} `));
// every <img> on the site carries its own alt text, so the files drop their role/aria-label
const plain = (svg) => solo(svg).replace(/\s(role|aria-label|aria-hidden)="[^"]*"/g, '').replace(/\n\s*/g, '');

const art = path.join(root, 'src', 'art');
await rm(art, { recursive: true, force: true });
await mkdir(art, { recursive: true });
const files = {};

// logos: the kit's own files, as drawn (pen-stroke lettering, no font)
for (const f of ['wordmark.svg', 'wordmark-gon.svg', 'mark.svg', 'mark-small.svg', 'lockup-stacked.svg']) files[f] = plain(await readFile(path.join(kit, 'logo', f), 'utf8'));
// the same lettering in the dark colours without a ground (the page paints the ground): header and footer at night
files['wordmark-gon-toi.svg'] = plain(L.wordmarkDark(600, { desc: false }));
files['wordmark-toi.svg'] = plain(L.wordmarkDark(600));

// the drink drawings (flat shapes with an ink outline), one file each; ids made unique per file
for (const k of Object.keys(DRINKS)) files[`ly-${k}.svg`] = plain(L.drink(k, L.DC, 80)).replace(/cup\d+/g, `cup-${k}`);

// the drawn map (a picture of streets, not a real place): only shown beside a real Google Maps link
files['ban-do-ve.svg'] = `<svg ${NS} width="600" height="400" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice"><rect width="600" height="400" fill="#F3E9E2"/><path d="M380 -10C330 90 470 160 420 260S330 380 380 420H620V-10Z" fill="#D6E7EE"/><g stroke="#FFFFFF" stroke-width="20" fill="none"><path d="M-10 250L620 200"/><path d="M200 -10L250 420"/></g><g stroke="#E7D8CE" stroke-width="7" fill="none"><path d="M-10 90L400 70"/><path d="M-10 350L360 330"/><path d="M70 -10L90 420"/></g><path d="M0 0H130V60H0Z M0 280H120V400H0Z" fill="#D4E8D4"/><g transform="translate(300 196)"><path d="M0 0C-28 -32 -28 -66 0 -66C28 -66 28 -32 0 0Z" fill="${C.hong}" stroke="${C.tranChau}" stroke-width="3"/><circle cx="-7" cy="-42" r="6" fill="${C.tranChau}"/><circle cx="7" cy="-42" r="6" fill="${C.tranChau}"/></g></svg>`;

for (const [name, svg] of Object.entries(files)) await writeFile(path.join(art, name), svg.trim() + '\n');

// the ripple pattern of the hero (C's ripples, kem on pink) as its own file, used from the stylesheet
await writeFile(path.join(art, 'song.svg'), `<svg ${NS} width="120" height="120"><g fill="none" stroke="#FFF8F0" stroke-opacity=".1" stroke-width="3"><circle cx="30" cy="30" r="10"/><circle cx="30" cy="30" r="20"/><circle cx="54" cy="30" r="20"/><circle cx="90" cy="90" r="10"/><circle cx="90" cy="90" r="20"/><circle cx="114" cy="90" r="20"/></g></svg>\n`);

// icons: the small mark as the SVG favicon, the guest app icon (square, pink ground) as the PNG ones
const stat = path.join(root, 'src', 'static');
await mkdir(stat, { recursive: true });
await writeFile(path.join(stat, 'favicon.svg'), plain(await readFile(path.join(kit, 'logo', 'mark-small.svg'), 'utf8')).trim() + '\n');
await copyFile(path.join(kit, 'logo', 'app-icon-khach-48.png'), path.join(stat, 'favicon-48.png'));
await copyFile(path.join(kit, 'logo', 'app-icon-khach-192.png'), path.join(stat, 'apple-touch-icon.png'));

// the theme (35 keys, light and dark): the colours of the stylesheet
const theme = JSON.parse(await readFile(path.join(kit, 'theme.json'), 'utf8'));
await writeFile(path.join(root, 'data', 'theme.json'), JSON.stringify({ light: theme.light, dark: theme.dark }, null, 2) + '\n');
console.log(`Wrote ${Object.keys(files).length + 1} drawings into src/art/, icons into src/static/ and data/theme.json from ${kit}`);
