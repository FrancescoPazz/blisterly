// Colour contrast check for the Material 3 theme in src/styles.css, light and dark (WCAG 2.2 relative luminance).
// Every rule that sets both `background` and `color` to a single theme colour must reach 4.5:1 (text), and the
// pairs listed below must reach the minimum given (3:1 for icons and other non-text marks, 4.5:1 for text drawn on a
// background set by a parent rule). Run with `npm test`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

// Theme tokens: the light ones in the first :root block, the dark ones in the prefers-color-scheme: dark block.
function tokens(block) {
  const out = {};
  for (const [, name, hex] of block.matchAll(/--md-sys-color-([a-z-]+):\s*(#[0-9a-f]{6})\b/gi)) out[name] = hex.toLowerCase();
  return out;
}
const lightBlock = css.slice(css.indexOf(':root {'), css.indexOf('@media (prefers-color-scheme: dark)'));
const darkStart = css.indexOf('@media (prefers-color-scheme: dark)');
const darkBlock = css.slice(darkStart, css.indexOf('\n}\n', darkStart));
const light = tokens(lightBlock), dark = { ...light, ...tokens(darkBlock) };
assert.ok(Object.keys(light).length >= 25, 'light theme tokens found');
assert.ok(Object.keys(tokens(darkBlock)).length >= 25, 'dark theme tokens found');

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
// A colour at `alpha` (0-1) drawn over an opaque background, as color-mix(in srgb, c N%, transparent) or opacity do.
export const over = (hex, alpha, bg) =>
  '#' + rgb(hex).map((v, i) => Math.round(v * alpha + rgb(bg)[i] * (1 - alpha)).toString(16).padStart(2, '0')).join('');
assert.equal(over('#000000', 0.5, '#ffffff'), '#808080');
assert.equal(over('#123456', 1, '#ffffff'), '#123456');

const lum = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
// Known values: black on white is 21:1, a colour on itself is 1:1.
assert.equal(ratio('#000000', '#ffffff'), 21);
assert.equal(ratio('#891141', '#891141'), 1);

const failures = [];
function check(theme, name, fg, bg, min, where) {
  const t = theme === 'light' ? light : dark;
  assert.ok(t[fg] && t[bg], `${where}: unknown token ${t[fg] ? bg : fg}`);
  const r = ratio(t[fg], t[bg]);
  if (r < min) failures.push(`${theme} ${where}: ${fg} on ${bg} is ${r.toFixed(2)}:1, needs ${min}:1`);
}

// 1. Rules that paint text on their own background.
const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)];
let found = 0;
for (const [, sel, body] of rules) {
  const bg = body.match(/(?:^|;)\s*background:\s*var\(--md-sys-color-([a-z-]+)\)\s*(?:;|$)/);
  const fg = body.match(/(?:^|;)\s*color:\s*var\(--md-sys-color-([a-z-]+)\)\s*(?:;|$)/);
  if (!bg || !fg) continue;
  found++;
  for (const theme of ['light', 'dark']) check(theme, sel.trim(), fg[1], bg[1], 4.5, sel.trim());
}
assert.ok(found >= 15, `rules with a background and a colour found (${found})`);

// 2. Text and marks on a background set by a parent: card rows, History and Settings avatars, hints.
const PAIRS = [
  // [foreground, background, minimum, where]
  ['on-surface', 'surface-container-low', 4.5, 'card row title'],
  ['on-surface-variant', 'surface-container-low', 4.5, 'card row subtitle (History, Settings)'],
  ['tertiary', 'surface-container-low', 3, 'History overlap note icon'],
  ['primary', 'surface-container-low', 4.5, 'History year header, pill count'],
  ['on-surface-variant', 'surface-container-high', 4.5, 'subtitle on a high card'],
  ['on-surface', 'surface-container-high', 4.5, 'soft notice text'],
  ['on-secondary-container', 'secondary-container', 3, 'avatar icon (pack taken, Settings)'],
  ['on-primary-container', 'primary-container', 3, 'avatar icon (pack in progress)'],
  ['on-tertiary-container', 'tertiary-container', 3, 'avatar icon (period skipped)'],
  ['on-surface-variant', 'surface-container-highest', 3, 'neutral avatar icon'],
  ['primary', 'surface', 4.5, 'text button on the page'],
  ['on-surface-variant', 'surface', 4.5, 'muted text on the page'],
  ['error', 'surface', 4.5, 'error text in sheets'],
  ['error', 'surface-container-low', 4.5, 'notifications off status in Settings'],
  ['on-surface-variant', 'surface-container', 4.5, 'navigation labels'],
  ['outline', 'surface-container-low', 3, 'tablet-free day outline'],
];
for (const theme of ['light', 'dark']) for (const [fg, bg, min, where] of PAIRS) check(theme, where, fg, bg, min, where);

// 3. Translucent colours. The amounts are read from styles.css, so changing them re-runs the check.
const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
function body(sel) {
  const m = rules.find(([, s]) => s.trim() === sel);
  assert.ok(m, `rule ${sel} found`);
  return m[2];
}
// The share of a token in `color-mix(in srgb, var(--md-sys-color-X) N%, transparent)` set on `prop` of a rule.
function mixed(sel, prop) {
  const m = body(sel).match(new RegExp(`(?:^|;)\\s*${prop}:\\s*color-mix\\(in srgb, var\\(--md-sys-color-([a-z-]+)\\) (\\d+)%, transparent\\)`));
  assert.ok(m, `${sel} sets ${prop} with color-mix`);
  return [m[1], Number(m[2]) / 100];
}
function opacity(sel) {
  const m = body(sel).match(/(?:^|;)\s*opacity:\s*([\d.]+)\s*(?:;|$)/);
  assert.ok(m, `${sel} sets opacity`);
  return Number(m[1]);
}
let mixes = 0;
function checkHex(theme, where, fgHex, bgHex, min) {
  mixes++;
  const r = ratio(fgHex, bgHex);
  if (r < min) failures.push(`${theme} ${where}: ${fgHex} on ${bgHex} is ${r.toFixed(2)}:1, needs ${min}:1`);
}
const [takenTok, takenA] = mixed('.pill.taken', 'color');
const [skipTok, skipA] = mixed('.pill.skip', 'color');
const [flashTok, flashA] = mixed('.li.flash', '--flash');
const projA = opacity('.d.proj::before');
assert.match(body('.pill.skip'), /background: transparent/, '.pill.skip draws no fill, so its number sits on the card');
for (const theme of ['light', 'dark']) {
  const t = theme === 'light' ? light : dark, card = t['surface-container-low'];
  // Today: numbers of taken pills and of skipped placebo or break days, on the card (their cells have no fill).
  checkHex(theme, 'taken pill number', over(t[takenTok], takenA, card), card, 4.5);
  checkHex(theme, 'skipped pill number and strike', over(t[skipTok], skipA, card), card, 4.5);
  // Calendar: forecast bands are drawn at `projA` over the card; the day numbers sit on top at full strength.
  const active = over(t['secondary-container'], projA, card), placebo = over(t['surface-container-highest'], projA, card);
  checkHex(theme, 'forecast pill-day number', t['on-secondary-container'], active, 4.5);
  checkHex(theme, 'forecast placebo-day number', t['on-surface'], placebo, 4.5);
  checkHex(theme, 'forecast period number (on pill band)', t.primary, active, 4.5);
  checkHex(theme, 'forecast period number (on placebo band)', t.primary, placebo, 4.5);
  // History: the row flashed after the Today overlap hint, at the most tinted moment of the animation.
  const flash = over(t[flashTok], flashA, card);
  checkHex(theme, 'flashed row title', t['on-surface'], flash, 4.5);
  checkHex(theme, 'flashed row subtitle and date', t['on-surface-variant'], flash, 4.5);
  checkHex(theme, 'flashed row overlap icon', t.tertiary, flash, 3);
}
// Every color-mix() must be checked above or be a known state layer or shadow, which carries no text of its own.
const KNOWN_MIXES = ['--shadow-3', '.pill-chip:active', 'button.li:active', '.snack-btn:hover', '.pill.taken', '.pill.skip', '.li.flash'];
for (const [, sel, b] of plain.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  if (!b.includes('color-mix(')) continue;
  const name = b.includes('--shadow-3:') && !b.includes('--shadow-3: var') ? '--shadow-3' : sel.trim();
  if (name.startsWith(':root') || name.startsWith('@media')) continue;
  assert.ok(KNOWN_MIXES.includes(name), `color-mix() in ${name} is not covered by the contrast check: add it to section 3`);
}

assert.deepEqual(failures, [], `contrast too low:\n${failures.join('\n')}`);
console.log(`All contrast checks passed (${found} rules, ${PAIRS.length} pairs and ${mixes / 2} blended colours, light and dark).`);
