// Builds the static site into dist/. No framework: plain Node, template literals, copied assets.
// usage: node scripts/build.mjs
//   SITE_URL=https://example.vn/ node scripts/build.mjs   builds for another address (default: data/site.json "url")
//   DATA_DIR and DIST_DIR are for tests (another folder with shop.json and menu.json; another output folder).
import { readFile, writeFile, mkdir, rm, cp, readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { layout, movedPage } from '../src/templates/layout.mjs';
import { PAGE_LIST, notFound } from '../src/templates/pages.mjs';
import { loadData, ROOT, DataError } from '../src/templates/data.mjs';
import { known, pageUrl, MOVED } from '../src/templates/lib.mjs';

let d;
try {
  d = loadData();
} catch (e) {
  if (e instanceof DataError || e instanceof SyntaxError) {
    console.error(`Build refused: ${e.message}`);
    process.exit(1);
  }
  throw e;
}
d.known = known(d.shop, d.menu);
const dist = path.resolve(process.env.DIST_DIR || path.join(ROOT, 'dist'));

const DISH_OF_DAY_MODULE = path.join(ROOT, 'src', 'js', 'mon-cua-ngay.mjs');
const asClassicScript = (moduleSource, exportedNames, globalName) =>
  `var ${globalName} = (function () {\n'use strict';\n${moduleSource.replace(/^export /gm, '')}return { ${exportedNames.map((name) => `${name}: ${name}`).join(', ')} };\n})();\n`;
async function siteScript() {
  const exportedNames = Object.keys(await import(pathToFileURL(DISH_OF_DAY_MODULE).href));
  const choosing = asClassicScript(await readFile(DISH_OF_DAY_MODULE, 'utf8'), exportedNames, 'OOLA_DISH');
  return choosing + (await readFile(path.join(ROOT, 'src', 'js', 'site.js'), 'utf8'));
}

await rm(dist, { recursive: true, force: true });
await mkdir(path.join(dist, 'assets', 'art'), { recursive: true });
await mkdir(path.join(dist, 'en'), { recursive: true });

const pages = PAGE_LIST.map((p) => [p.file, layout(d, p, p.render(d))]);
pages.push(['404.html', layout(d, { key: 'notfound', lang: 'vi', file: '404.html', notFound: true }, notFound())]);
for (const m of MOVED) pages.push([m.file, movedPage(d, m)]);
const css = await readFile(path.join(ROOT, 'src', 'css', 'main.css'), 'utf8');
const used = new Set([...css.matchAll(/url\("art\/([a-z0-9-]+\.svg)"\)/g)].map((m) => m[1]));
for (const [file, html] of pages) {
  await writeFile(path.join(dist, file), html);
  for (const m of html.matchAll(/assets\/art\/([a-z0-9-]+\.svg)/g)) used.add(m[1]);
}

// assets: only the drawings a page or the stylesheet uses (the link check refuses orphans)
for (const f of await readdir(path.join(ROOT, 'src', 'art'))) if (used.has(f)) await cp(path.join(ROOT, 'src', 'art', f), path.join(dist, 'assets', 'art', f));
await writeFile(path.join(dist, 'assets', 'main.css'), css);
await writeFile(path.join(dist, 'assets', 'site.js'), await siteScript());
// the part with Pan: its stylesheet, its script and its pictures, when a page shows it
const onAPage = (file) => pages.some(([, html]) => html.includes(`assets/${file}`));
for (const [folder, f] of [['css', 'pan.css'], ['js', 'pan.js']]) if (onAPage(f)) await cp(path.join(ROOT, 'src', folder, f), path.join(dist, 'assets', f));
for (const f of await readdir(path.join(ROOT, 'src', 'pan'))) if (onAPage(`pan/${f}`)) await cp(path.join(ROOT, 'src', 'pan', f), path.join(dist, 'assets', 'pan', f));
await cp(path.join(ROOT, 'src', 'fonts'), path.join(dist, 'assets', 'fonts'), { recursive: true });
// the logo: src/logo/ is its only place; the square mark is also the picture of the browser tab
await mkdir(path.join(dist, 'assets', 'logo'));
for (const f of ['logo.svg', 'logo-dem.svg']) await cp(path.join(ROOT, 'src', 'logo', f), path.join(dist, 'assets', 'logo', f));
await cp(path.join(ROOT, 'src', 'logo', 'bieu-tuong.svg'), path.join(dist, 'favicon.svg'));
for (const f of await readdir(path.join(ROOT, 'src', 'static'))) await cp(path.join(ROOT, 'src', 'static', f), path.join(dist, f === 'og.png' ? 'assets' : '', f));
await writeFile(path.join(dist, '.nojekyll'), '');

// sitemap and robots: absolute URLs from the site URL
const urls = PAGE_LIST.map((p) => pageUrl(d.site.url, p.file));
await writeFile(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
await writeFile(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${d.site.url}sitemap.xml\n`);

console.log(`Built ${pages.length} pages for ${d.site.url} into ${path.relative(ROOT, dist) || '.'}${path.sep}`);
