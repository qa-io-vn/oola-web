// What a secret looks like, shared by scripts/check-secrets.mjs (the gate of the build and of the Pages workflow) and by
// the tests. A finding carries the line and the kind of secret, never the value itself.

/** Each entry: [the kind named in a finding, its pattern]. */
export const SECRET_PATTERNS = [
  ['an AWS access key', /AKIA[0-9A-Z]{16}/],
  ['a Google API key', /AIza[0-9A-Za-z_-]{35}/],
  ['a Stripe secret key', /sk_(live|test)_[0-9a-zA-Z]{16,}/],
  ['a GitHub token', /gh[pousr]_[0-9A-Za-z]{30,}/],
  ['a GitHub fine-grained token', /github_pat_[0-9A-Za-z_]{30,}/],
  ['a Slack token', /xox[baprs]-[0-9A-Za-z-]{10,}/],
  ['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['a signed token (JWT)', /eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/],
  ['a Supabase key', /sb_(publishable|secret)_[A-Za-z0-9_-]{10,}|sbp_[0-9a-f]{30,}/],
  ['a key, secret, password or token written as a value', /(api[_-]?key|secret|passw(or)?d|token)\s*[:=]\s*["'][^"']{12,}["']/i],
  ['an address with a password in it', /[a-z][a-z0-9+.-]*:\/\/[^\s/:@"'`]+:[^\s/@"'`]+@[a-z0-9.-]/i],
];

/** The secret-looking places of a text: [{ line, kind }], line counted from 1. */
export function findSecrets(text) {
  const found = [];
  const lines = String(text).split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) for (const [kind, re] of SECRET_PATTERNS) if (re.test(lines[i])) found.push({ line: i + 1, kind });
  return found;
}

/** True for a text file (no NUL byte near its start); pictures and other binary files are not read as text. */
export const isText = (buf) => !buf.subarray(0, 8000).includes(0);
