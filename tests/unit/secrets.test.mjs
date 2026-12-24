// The secret gate (scripts/secret-patterns.mjs and scripts/check-secrets.mjs), which the build chain and the Pages
// workflow run before anything is published. Security testing, designed with ISTQB techniques:
//  - equivalence partitions: one sample of every kind of secret is found; ordinary text of the site is not;
//  - boundary values: one character below and exactly at the shortest length of a key;
//  - error guessing: a finding must never repeat the value; Windows line ends; a binary file; a missing folder must
//    fail (a gate that could not look must not pass).
// Every sample is put together while the test runs, so this file itself holds nothing that looks like a secret.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SECRET_PATTERNS, findSecrets, isText } from '../../scripts/secret-patterns.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const rep = (c, n) => c.repeat(n);
const kinds = (text) => findSecrets(text).map((f) => f.kind);

/** One invented sample per kind, in pieces. */
const SAMPLES = {
  'an AWS access key': ['AK', 'IA', rep('A', 16)],
  'a Google API key': ['AI', 'za', rep('b', 35)],
  'a Stripe secret key': ['sk_', 'live_', rep('c', 16)],
  'a GitHub token': ['gh', 'p_', rep('d', 30)],
  'a GitHub fine-grained token': ['github', '_pat_', rep('e', 30)],
  'a Slack token': ['xo', 'xb-', rep('1', 10)],
  'a private key': ['-----BEGIN ', 'RSA PRIVATE', ' KEY-----'],
  'a signed token (JWT)': ['ey', 'J', rep('f', 15), '.', rep('g', 15), '.', rep('h', 10)],
  'a Supabase key': ['sb_', 'secret_', rep('i', 10)],
  'a key, secret, password or token written as a value': ['pass', 'word', ' = "', rep('j', 12), '"'],
  'an address with a password in it': ['postgres', '://', 'user', ':', rep('k', 8), '@', 'db.example.test:5432/x'],
};
const sample = (kind) => SAMPLES[kind].join('');

describe('equivalence partitions: every kind of secret is found, ordinary text is not', () => {
  test('there is a sample for every pattern', () => {
    assert.deepEqual(Object.keys(SAMPLES).sort(), SECRET_PATTERNS.map(([k]) => k).sort());
  });
  for (const [kind] of SECRET_PATTERNS) {
    test(`found: ${kind}`, () => {
      assert.ok(kinds(`const x = ${sample(kind)};`).includes(kind));
    });
  }
  const ordinary = [
    'Thực đơn, địa chỉ và giờ mở cửa: Oola sẽ đăng sớm.',
    'A token is needed to deploy; the password is never written here.',
    'password: "short"',
    "{ ...SHOP, wifiPassword: 'x' }",
    'https://qa-io-vn.github.io/oola-web/en/menu.html',
    'https://maps.app.goo.gl/thu123 https://zalo.me/0900000000',
    'http://localhost:4173/oola-web/',
    'https://example.test/a:b@c',
    'someone@example.test',
    `integrity: sha512-${rep('Qm9', 28)}==`,
    '<path d="M46 36L58 2" stroke="#2B2724" stroke-width="9"/>',
    'permissions: { contents: read, pages: write, id-token: write }',
  ];
  for (const text of ordinary) {
    test(`not found: ${text.slice(0, 50)}`, () => {
      assert.deepEqual(findSecrets(text), []);
    });
  }
});

describe('boundary values: one character short is not a key, the full length is', () => {
  const rows = [
    ['an AWS access key', (n) => `AK${'IA'}${rep('A', n)} `, 16],
    ['a GitHub token', (n) => `gh${'p_'}${rep('d', n)} `, 30],
    ['a signed token (JWT)', (n) => `ey${'J'}${rep('f', 15)}.${rep('g', 15)}.${rep('h', n)} `, 10],
    ['a key, secret, password or token written as a value', (n) => `to${'ken'}: '${rep('j', n)}'`, 12],
  ];
  for (const [kind, make, min] of rows) {
    test(`${kind}: ${min - 1} characters no, ${min} yes`, () => {
      assert.equal(kinds(make(min - 1)).includes(kind), false);
      assert.equal(kinds(make(min)).includes(kind), true);
    });
  }
});

describe('error guessing', () => {
  test('a finding gives the line (counted from 1, Windows line ends too) and the kind, never the value', () => {
    const secret = sample('a GitHub token');
    const found = findSecrets(`one\r\ntwo\r\nkey ${secret}\r\nfour`);
    assert.deepEqual(found, [{ line: 3, kind: 'a GitHub token' }]);
    assert.equal(JSON.stringify(found).includes(secret), false);
  });
  test('two secrets on two lines are both reported', () => {
    assert.deepEqual(findSecrets(`${sample('a Slack token')}\n\n${sample('a private key')}`).map((f) => f.line), [1, 3]);
  });
  test('a picture (a NUL byte near the start) is not read as text; a text file is', () => {
    assert.equal(isText(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00])), false);
    assert.equal(isText(Buffer.from('Một ngụm, ô la!', 'utf8')), true);
  });
});

describe('the command: node scripts/check-secrets.mjs', () => {
  const tmp = mkdtempSync(path.join(tmpdir(), 'oola-secrets-'));
  const run = (...args) => {
    try {
      return { status: 0, out: execFileSync(process.execPath, ['scripts/check-secrets.mjs', ...args], { cwd: root, stdio: 'pipe' }).toString() };
    } catch (e) {
      return { status: e.status, out: `${e.stdout}${e.stderr}` };
    }
  };
  const folder = (name, files) => {
    const dir = path.join(tmp, name);
    mkdirSync(path.join(dir, 'assets'), { recursive: true });
    for (const [f, text] of Object.entries(files)) writeFileSync(path.join(dir, f), text);
    return dir;
  };

  test('a clean built folder passes, together with every file of the repository', () => {
    const r = run(folder('clean', { 'index.html': '<h1>Oola</h1>', 'assets/site.js': 'var a = 1;' }));
    assert.equal(r.status, 0, r.out);
    assert.match(r.out, /Secret check OK: \d+ repository files, 2 built files/);
  });
  test('a secret in the built site stops it with exit code 1; the output names the file, the line and the kind, not the value', () => {
    const secret = sample('a Stripe secret key');
    const r = run(folder('leak', { 'index.html': '<h1>Oola</h1>', 'assets/site.js': `var a = 1;\nvar k = "${secret}";\n` }));
    assert.equal(r.status, 1);
    assert.match(r.out, /Secret check FAILED/);
    assert.match(r.out, /assets\/site\.js:2: looks like a Stripe secret key/);
    assert.equal(r.out.includes(secret), false);
  });
  test('a folder that does not exist fails: the gate never passes without looking', () => {
    const r = run(path.join(tmp, 'not-built'));
    assert.equal(r.status, 1);
    assert.match(r.out, /does not exist/);
  });
  test('--history reads every earlier version of every file and the commit messages of this repository', () => {
    const r = run('--history', folder('clean-2', { 'index.html': '<h1>Oola</h1>' }));
    assert.equal(r.status, 0, r.out);
    assert.match(r.out, /\d+ file versions of the history and the commit messages/);
  });
});
