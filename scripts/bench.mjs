// Numbers for the code optimization (docs/optimization/): what each module weighs in the minified bundle, and how long
// the pure functions take with diaries of 6, 30 and 130 packs (130 = ten years). Desktop timings: a slow phone is
// several times slower, so compare runs on the same machine. Run: node scripts/bench.mjs [file.json]
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';
import { d2n, compute, buildMap, planNotifications } from '../src/logic.js';
import { overlappingPack, overlapsOf, overlapCount, newestOverlapping } from '../src/checks.js';

const r = await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife', target: ['chrome90'],
  loader: { '.svg': 'text' }, write: false, metafile: true });
const inputs = Object.values(r.metafile.outputs)[0].inputs, modules = {};
for (const [k, v] of Object.entries(inputs)) {
  const key = k.includes('material-symbols') ? 'icons (SVG)' : k.includes('@capacitor') ? 'Capacitor' : k;
  modules[key] = (modules[key] || 0) + v.bytesInOutput;
}
console.log('Bundle by module (minified):');
for (const [k, v] of Object.entries(modules).sort((a, b) => b[1] - a[1])) console.log(`  ${(v / 1024).toFixed(1).padStart(5)} KB  ${k}`);

const yasmin = { pill: 'yasmin/21-7-break', active: 21, off: 7, pause: true, period: true };
const diary = n => {
  const b = []; let t = Date.UTC(2016, 0, 3);
  for (let i = 0; i < n; i++) { b.push({ ...yasmin, start: new Date(t).toISOString().slice(0, 10), placebo: i === n - 1 ? null : true }); t += 28 * 864e5; }
  return { blisters: b, lastNo: null, settings: { time: '21:30', rx: null, lang: 'it', pill: yasmin.pill, custom: null, rxPacks: 3 } };
};
// median of 7 rounds, each the average of enough calls to last about 20 ms
const time = f => {
  let k = 1; for (let s = performance.now(); performance.now() - s < 5; k++) f();
  k = Math.max(1, Math.round(k * 4));
  const runs = Array.from({ length: 7 }, () => { const s = performance.now(); for (let i = 0; i < k; i++) f(); return (performance.now() - s) / k; });
  return +runs.sort((a, b) => a - b)[3].toFixed(4);
};
const out = { modules, functions: {} };
console.log('\nPure functions, ms per call (median):');
for (const n of [6, 30, 130]) {
  const st = diary(n), b = st.blisters, t = d2n(b[n - 1].start) + 10, m = compute(st, t);
  const row = {
    compute: time(() => compute(st, t)),
    buildMap: time(() => buildMap(m)),
    planNotifications: time(() => planNotifications(st, t)),
    'History rows (overlappingPack x n)': time(() => b.forEach(x => overlappingPack(b, x.start, null, x.active))),
    'History rows in one pass (overlapsOf)': time(() => overlapsOf(b)),
    'Today (overlapCount)': time(() => overlapCount(b)),
    newestOverlapping: time(() => newestOverlapping(b)),
  };
  out.functions[n] = row;
  console.log(`  ${n} packs: ` + Object.entries(row).map(([k, v]) => `${k} ${v}`).join(', '));
}
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
