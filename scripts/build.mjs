// Prepares the www/ folder that Capacitor puts into the Android app.
// - copies index.html; minifies styles.css (esbuild, no target, so no modern CSS gets rewritten)
// - bundles and minifies src/app.js and its dependencies into a single www/app.js (esbuild); the SVG icons go in as text
// - copies the font, so the app also works offline
import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'www');

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'fonts'), { recursive: true });

cpSync(join(root, 'src/index.html'), join(out, 'index.html'));
cpSync(join(root, 'src/fonts/roboto-flex.woff2'), join(out, 'fonts/roboto-flex.woff2'));

await build({
  entryPoints: [join(root, 'src/app.js')],
  bundle: true,
  format: 'iife',
  target: ['chrome90'],
  loader: { '.svg': 'text' },
  minify: true,
  outfile: join(out, 'app.js'),
  logLevel: 'info',
});
// minified as it is (no target): no modern CSS gets rewritten
await build({ entryPoints: [join(root, 'src/styles.css')], minify: true, outfile: join(out, 'styles.css'), logLevel: 'info' });
