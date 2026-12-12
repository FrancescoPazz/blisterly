// Colour contrast check for the theme in src/styles.css, light and dark (WCAG 2.2 relative luminance).
// 1. Every rule that sets both `background` and `color` to a single theme colour must reach 4.5:1 (text).
// 2. The pairs listed below must reach the minimum given: 4.5:1 for text drawn on a background set by a parent,
//    3:1 for icons, outlines and other marks that carry meaning.
// 3. Every `color-mix(in srgb, var(--x) N%, transparent)` in the stylesheet must be listed in MIXES with the background
//    it is drawn over; the mixed colour is computed over that background and checked like a pair.
// Run with `npm test`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

// Theme tokens: the light ones in the first :root block, the dark ones in the prefers-color-scheme: dark block.
// Material roles are read without their prefix (`primary`), the blister tokens by their own name (`tablet-ink`).
function tokens(block) {
  const out = {};
  for (const [, name, hex] of block.matchAll(/--md-sys-color-([a-z-]+):\s*(#[0-9a-f]{6})\b/gi)) out[name] = hex.toLowerCase();
  for (const [, name, hex] of block.matchAll(/--((?:foil|tablet|pocket)[a-z0-9-]*):\s*(#[0-9a-f]{6})\b/gi)) out[name] = hex.toLowerCase();
  return out;
}
const lightBlock = css.slice(css.indexOf(':root {'), css.indexOf('@media (prefers-color-scheme: dark)'));
const darkStart = css.indexOf('@media (prefers-color-scheme: dark)');
const darkBlock = css.slice(darkStart, css.indexOf('\n}\n', darkStart));
const light = tokens(lightBlock), dark = { ...light, ...tokens(darkBlock) };
assert.ok(Object.keys(light).length >= 30, 'light theme tokens found');
assert.ok(Object.keys(tokens(darkBlock)).length >= 30, 'dark theme tokens found');

const lum = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
// `color-mix(in srgb, fg p%, transparent)` painted over bg: the sRGB channels blend by p.
export const mixOver = (fg, p, bg) => '#' + [1, 3, 5].map(i => {
  const f = parseInt(fg.slice(i, i + 2), 16), b = parseInt(bg.slice(i, i + 2), 16);
  return Math.round(f * p / 100 + b * (1 - p / 100)).toString(16).padStart(2, '0');
}).join('');
// Known values: black on white is 21:1, a colour on itself is 1:1, 50% black over white is #808080.
assert.equal(ratio('#000000', '#ffffff'), 21);
assert.equal(ratio('#891141', '#891141'), 1);
assert.equal(mixOver('#000000', 50, '#ffffff'), '#808080');
assert.equal(mixOver('#123456', 100, '#ffffff'), '#123456');

const failures = [];
const theme = name => (name === 'light' ? light : dark);
function check(name, fgHex, bgHex, min, where) {
  const r = ratio(fgHex, bgHex);
  if (r < min) failures.push(`${name} ${where}: ${fgHex} on ${bgHex} is ${r.toFixed(2)}:1, needs ${min}:1`);
}
function checkTokens(name, fg, bg, min, where) {
  const t = theme(name);
  assert.ok(t[fg] && t[bg], `${where}: unknown token ${t[fg] ? bg : fg}`);
  check(name, t[fg], t[bg], min, where);
}

// 1. Rules that paint text on their own background.
const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)];
let found = 0;
for (const [, sel, body] of rules) {
  const bg = body.match(/(?:^|;)\s*background:\s*var\(--md-sys-color-([a-z-]+)\)\s*(?:;|$)/);
  const fg = body.match(/(?:^|;)\s*color:\s*var\(--md-sys-color-([a-z-]+)\)\s*(?:;|$)/);
  if (!bg || !fg) continue;
  found++;
  for (const name of ['light', 'dark']) checkTokens(name, fg[1], bg[1], 4.5, sel.trim());
}
assert.ok(found >= 15, `rules with a background and a colour found (${found})`);

// 2. Text and marks on a background set by a parent.
const PAIRS = [
  // [foreground, background, minimum, where]
  ['on-surface', 'surface', 4.5, 'text on the page'],
  ['on-surface-variant', 'surface', 4.5, 'secondary text, list subtitles, nav labels on the page'],
  ['primary', 'surface', 4.5, 'text buttons, History year headers, nav icon on the page'],
  ['error', 'surface', 4.5, 'notifications off status in Settings'],
  ['tertiary', 'surface', 3, 'History overlap note icon'],
  ['outline', 'surface', 3, 'outlined buttons, break day outline on the page'],
  ['on-surface', 'surface-container-lowest', 4.5, 'text in cards, sheets and dialogs'],
  ['on-surface-variant', 'surface-container-lowest', 4.5, 'secondary text in cards and sheets'],
  ['primary', 'surface-container-lowest', 4.5, 'text buttons in sheets, question tag, accent text'],
  ['error', 'surface-container-lowest', 4.5, 'error text in sheets'],
  ['outline', 'surface-container-lowest', 3, 'text field and segmented control borders'],
  ['primary', 'surface-container-lowest', 3, 'ring around today\'s tablet'],
  ['on-surface', 'surface-container', 4.5, 'calendar day details'],
  ['tertiary', 'surface-container', 3, 'disclaimer icon'],
  ['on-surface', 'surface-container-high', 4.5, 'soft notice text'],
  ['on-surface-variant', 'surface-container-high', 4.5, 'subtitle in a soft notice'],
  ['secondary', 'surface-container-lowest', 3, 'active-pill bar under a calendar day'],
  ['surface-container-lowest', 'on-surface', 4.5, 'today in the calendar (paper on ink)'],
  ['on-surface', 'surface-container-lowest', 4.5, 'calendar day number'],
  ['primary', 'surface-container-lowest', 3, 'expected period outline in the calendar'],
  ['tertiary', 'surface-container-lowest', 4.5, 'day without a pack in the calendar'],
  ['outline', 'surface-container-lowest', 3, 'placebo and break bars in the calendar'],
  ['on-tertiary-container', 'tertiary-container', 4.5, 'pack sheet overlap warning'],
  ['on-surface', 'primary-container', 4.5, 'History row flash where color-mix() is missing'],
  ['on-surface-variant', 'primary-container', 4.5, 'History row flash where color-mix() is missing, secondary line'],
  ['tablet-ink', 'tablet', 4.5, 'number on a tablet'],
  ['foil-print', 'foil-2', 4.5, 'weekdays printed on the pack'],
  ['on-surface-variant', 'foil-2', 4.5, 'pack count and long-pack text on the foil'],
  ['primary', 'foil-2', 4.5, '"Show all" text button on the foil'],
  ['on-surface-variant', 'surface-container-highest', 4.5, 'number on a placebo tablet'],
  ['outline', 'foil-2', 3, 'outline of a tablet-free day on the foil'],
  ['on-surface-variant', 'pocket', 4.5, 'number in the empty pocket of a taken pill or a skipped day'],
  ['primary', 'surface-container-highest', 3, 'expected period ring on a placebo tablet'],
  ['primary', 'foil-1', 3, 'expected period ring on a tablet-free day (on the foil)'],
  ['on-primary', 'primary', 4.5, 'today\'s tablet'],
];
for (const name of ['light', 'dark']) for (const [fg, bg, min, where] of PAIRS) checkTokens(name, fg, bg, min, where);
// Opacity would fade the number below the pair above: skipped days use explicit colours instead.
const skipRule = rules.find(([, sel]) => sel.trim() === '.pill.skip');
assert.ok(skipRule && !/opacity/.test(skipRule[2]), '.pill.skip draws its number with explicit colours, not opacity');

// 3. Mixed colours. Each entry: the token mixed, its percentage, how it is used ('bg': the mix is a background under
// `text`; 'fg': the mix is drawn over `over`), the background under it, the minimum and where it is used.
const MIXES = [
  // [token, %, use, over, text, minimum, where]
  ['primary', 14, 'bg', 'surface', 'on-surface', 4.5, 'History row flash behind the row title'],
  ['primary', 14, 'bg', 'surface', 'on-surface-variant', 4.5, 'History row flash behind the row subtitle'],
  ['inverse-primary', 8, 'bg', 'inverse-surface', 'inverse-primary', 4.5, 'snackbar button hover'],
];
const used = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/color-mix\(in srgb, var\(--md-sys-color-([a-z-]+)\) (\d+)%, transparent\)/g)]
  .map(([, t, p]) => `${t} ${p}`);
assert.ok(used.length >= 2, `color-mix() colours found (${used.length})`);
for (const u of new Set(used)) assert.ok(MIXES.some(([t, p]) => `${t} ${p}` === u), `color-mix of ${u}% is not in MIXES: add the background it is drawn on`);
for (const name of ['light', 'dark']) {
  const t = theme(name);
  for (const [tok, p, use, over, text, min, where] of MIXES) {
    assert.ok(t[tok] && t[over] && (use === 'fg' || t[text]), `${where}: unknown token`);
    const m = mixOver(t[tok], p, t[over]);
    if (use === 'bg') check(name, t[text], m, min, where); else check(name, m, t[over], min, where);
  }
}

assert.deepEqual(failures, [], `contrast too low:\n${failures.join('\n')}`);
console.log(`All contrast checks passed (${found} rules, ${PAIRS.length} pairs and ${MIXES.length} mixed colours, light and dark).`);
