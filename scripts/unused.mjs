// Finds dead code the bundler cannot see: exports that no other file imports, and texts no code reads.
// logic.js is left out (its exports are the calculation rules, some kept for the tests and the docs). Code in scripts/
// counts as a use. Run: node scripts/unused.mjs (part of npm run check); exits with 1 if it finds something.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strings } from '../src/i18n.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = [...readdirSync(join(root, 'src')).filter(f => f.endsWith('.js')).map(f => 'src/' + f),
  ...readdirSync(join(root, 'scripts')).filter(f => f.endsWith('.mjs')).map(f => 'scripts/' + f)];
const text = Object.fromEntries(files.map(f => [f, readFileSync(join(root, f), 'utf8')]));
const used = (name, except) => files.some(f => f !== except && new RegExp(`\\b${name}\\b`).test(text[f]));
const found = [];

for (const f of files.filter(f => f.startsWith('src/') && f !== 'src/logic.js')) {
  for (const [, list] of text[f].matchAll(/^export (?:async )?(?:const|let|function|class) ([\w$]+(?:, [\w$]+)*)/gm))
    for (const name of list.split(', ')) if (!used(name, f)) found.push(`${f}: export ${name} is not imported anywhere`);
}

// Texts: a key is used when some code reads ".key" (msg() in i18n.js reads its own keys the same way). One level of
// nested keys is checked too (T.err.time, T.cal.start…). Maps read with a computed key (T.tabs[id]) are left whole.
const TEXT = { it: strings('it'), en: strings('en') };
const dynamic = new Set([...Object.values(text).join('\n').matchAll(/\bT\.(\w+)\[/g)].map(m => m[1]));
const read = key => files.some(f => new RegExp(`\\.${key}\\b`).test(text[f]));
for (const [key, v] of Object.entries(TEXT.it)) {
  if (!read(key)) { found.push(`src/i18n.js: text ${key} is never read`); continue; }
  if (v && typeof v === 'object' && !Array.isArray(v) && !dynamic.has(key))
    for (const sub of Object.keys(v)) if (!read(sub)) found.push(`src/i18n.js: text ${key}.${sub} is never read`);
}
for (const [a, b] of [['it', 'en'], ['en', 'it']])
  for (const key of Object.keys(TEXT[a])) if (!(key in TEXT[b])) found.push(`src/i18n.js: text ${key} is in ${a} but not in ${b}`);

console.log(found.length ? found.join('\n') : 'No unused exports or texts.');
process.exitCode = found.length ? 1 : 0;
