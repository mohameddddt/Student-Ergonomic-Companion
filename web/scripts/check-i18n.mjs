// Check that every React-site string exists in English, French and Arabic,
// and that every literal t('key') in the source has an English string.
// Run from web/:  npm run check:i18n   (exits 1 on a problem, for CI)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const src = fileURLToPath(new URL('../src/', import.meta.url));
const LANGS = ['en', 'fr', 'ar'];
let problems = 0;
const fail = (msg) => { console.error('  FAIL - ' + msg); problems++; };

function files(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(js|jsx)$/.test(f) ? [p] : [];
  });
}

// Dictionaries: every module in src/i18n, plus the inline one in entries/pending.jsx
const dicts = {};
for (const f of readdirSync(join(src, 'i18n'))) dicts[f] = (await import(pathToFileURL(join(src, 'i18n', f)).href)).default;
const pending = readFileSync(join(src, 'entries', 'pending.jsx'), 'utf8');
dicts['pending'] = Object.fromEntries(LANGS.map((l) => {
  const block = pending.match(new RegExp('\\b' + l + ': \\{([\\s\\S]*?)\\n  \\}'))[1];
  return [l, Object.fromEntries([...block.matchAll(/'([\w.]+)':/g)].map((m) => [m[1], true]))];
}));

const all = new Set();
for (const [name, d] of Object.entries(dicts)) {
  const en = Object.keys(d.en);
  en.forEach((k) => all.add(k));
  for (const l of ['fr', 'ar']) {
    for (const k of en) if (d[l][k] === undefined) fail(`${name}: "${k}" has no ${l} string`);
    for (const k of Object.keys(d[l])) if (d.en[k] === undefined) fail(`${name}: "${k}" exists in ${l} but not in en`);
  }
}

// Literal keys used in the code. Keys built at runtime (t(id + '.t')) are not checked here.
for (const f of files(src)) {
  for (const m of readFileSync(f, 'utf8').matchAll(/\bt\(\s*'([\w.]+)'\s*[,)]/g)) {
    if (!all.has(m[1])) fail(`${f.slice(src.length)} uses "${m[1]}", which has no string`);
  }
}

console.log(problems ? `${problems} problem(s)` : `ok - ${all.size} keys in ${LANGS.join(', ')}`);
process.exitCode = problems ? 1 : 0;
