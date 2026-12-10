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

assert.deepEqual(failures, [], `contrast too low:\n${failures.join('\n')}`);
console.log(`All contrast checks passed (${found} rules and ${PAIRS.length} pairs, light and dark).`);
