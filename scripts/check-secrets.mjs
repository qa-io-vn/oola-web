// Refuses secret-looking content before it becomes public: API keys, access tokens, private keys, a password written
// into a file, an address with a password in it (the list: scripts/secret-patterns.mjs).
// It reads every file git would publish (tracked, or new and not ignored) and every text file of the built site.
// With --history it also reads every earlier version of every file and every commit message, because a public
// repository shows its whole history: run that once before the first push.
// A finding names the file, the line and the kind of secret, never the value. When the files cannot be listed or a
// folder is missing, the check fails too: a gate that could not look must not say "fine".
// usage: node scripts/check-secrets.mjs [--history] [built folder ...]     default folder: dist     exit code 1 on a finding
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findSecrets, isText } from './secret-patterns.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const history = args.includes('--history');
const folders = args.filter((a) => !a.startsWith('--'));
if (!folders.length) folders.push('dist');

const stop = (msg) => {
  console.error(`Secret check FAILED: ${msg}`);
  process.exit(1);
};
const git = (a, input) => execFileSync('git', a, { cwd: ROOT, input, maxBuffer: 512 * 1024 * 1024, stdio: ['pipe', 'pipe', 'ignore'] });
const slash = (f) => f.split(path.sep).join('/');

const findings = [];
const scan = (name, buf) => {
  if (!isText(buf)) return;
  for (const f of findSecrets(buf.toString('utf8'))) findings.push(`${name}:${f.line}: looks like ${f.kind}`);
};

// 1. what git would publish: tracked files, and new files that .gitignore does not leave out
let repoFiles;
try {
  repoFiles = git(['ls-files', '-z', '--cached', '--others', '--exclude-standard']).toString('utf8').split('\0').filter(Boolean);
} catch {
  stop('cannot list the files of the repository (git ls-files did not run)');
}
if (!repoFiles.length) stop('git lists no file in the repository');
let repoCount = 0;
for (const f of repoFiles) {
  const file = path.join(ROOT, f);
  if (!existsSync(file) || !statSync(file).isFile()) continue; // deleted, not committed yet
  scan(f, readFileSync(file));
  repoCount++;
}

// 2. the built site: what GitHub Pages would serve
let builtCount = 0;
for (const folder of folders) {
  const dir = path.resolve(ROOT, folder);
  if (!existsSync(dir) || !statSync(dir).isDirectory()) stop(`the folder ${folder} does not exist (build the site first: pnpm build)`);
  for (const f of readdirSync(dir, { recursive: true }).map(String)) {
    const file = path.join(dir, f);
    if (!statSync(file).isFile()) continue;
    scan(`${slash(folder)}/${slash(f)}`, readFileSync(file));
    builtCount++;
  }
}

// 3. the whole history: every version of every file in every commit of every branch and tag, and the commit messages
let oldCount = 0;
if (history) {
  try {
    const names = new Map();
    for (const line of git(['rev-list', '--all', '--objects']).toString('utf8').split('\n')) {
      const sp = line.indexOf(' ');
      if (sp > 0 && !names.has(line.slice(0, sp))) names.set(line.slice(0, sp), line.slice(sp + 1));
    }
    const ids = [...names.keys()];
    const out = ids.length ? git(['cat-file', '--batch'], `${ids.join('\n')}\n`) : Buffer.alloc(0);
    let pos = 0;
    for (const id of ids) {
      const nl = out.indexOf(10, pos);
      const [, type, size] = out.toString('latin1', pos, nl).split(' ');
      const start = nl + 1;
      const end = start + Number(size);
      if (!Number.isInteger(end)) throw new Error(`cannot read object ${id}`);
      if (type === 'blob') {
        scan(`${names.get(id)} (version ${id.slice(0, 7)} in the history)`, out.subarray(start, end));
        oldCount++;
      }
      pos = end + 1;
    }
    scan('a commit message', git(['log', '--all', '--format=%B']));
  } catch (e) {
    stop(`cannot read the history (${e.message.split('\n')[0]})`);
  }
}

if (findings.length) {
  console.error(`Secret check FAILED (${findings.length} place${findings.length > 1 ? 's' : ''}); the value is not printed here:`);
  for (const f of [...new Set(findings)]) console.error(` - ${f}`);
  console.error('Take the value out of the file (and change the key or password itself if it was ever committed), then run this again.');
  process.exit(1);
}
console.log(`Secret check OK: ${repoCount} repository files, ${builtCount} built files${history ? `, ${oldCount} file versions of the history and the commit messages` : ''}: nothing that looks like a secret.`);
