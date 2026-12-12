// Prepares the www/ folder that Capacitor puts into the Android app.
// - copies index.html; minifies styles.css (esbuild, no target, so no modern CSS gets rewritten)
// - bundles and minifies src/app.js and its dependencies into a single www/app.js (esbuild); the SVG icons go in as text,
//   ready for the HTML (see svgIcons)
// - copies the font, so the app also works offline
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'www');

// The icons as the app puts them in the page: decorative (the text next to them says what they mean), sized by CSS
// (.i), and inline in HTML, where xmlns is not needed. Done once here instead of in the app at every start.
const svgIcons = { name: 'svg-icons', setup(b) {
  b.onLoad({ filter: /\.svg$/ }, a => ({ loader: 'text', contents: readFileSync(a.path, 'utf8')
    .replace(/ (xmlns|width|height)="[^"]*"/g, '').replace('<svg', '<svg class="i" aria-hidden="true" focusable="false"') }));
} };
// The bundle of www/app.js, also used by scripts/bench.mjs to measure it.
export const APP = { entryPoints: [join(root, 'src/app.js')], bundle: true, format: 'iife', target: ['chrome90'], plugins: [svgIcons], minify: true };

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, 'fonts'), { recursive: true });

  cpSync(join(root, 'src/index.html'), join(out, 'index.html'));
  cpSync(join(root, 'src/fonts/roboto-flex.woff2'), join(out, 'fonts/roboto-flex.woff2'));

  await build({ ...APP, outfile: join(out, 'app.js'), logLevel: 'info' });
  // minified as it is (no target): no modern CSS gets rewritten
  await build({ entryPoints: [join(root, 'src/styles.css')], minify: true, outfile: join(out, 'styles.css'), logLevel: 'info' });
}
