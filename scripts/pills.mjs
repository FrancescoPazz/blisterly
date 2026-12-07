// Builds src/catalog.js, the list of contraceptive pills the app offers, from the open data of the Italian medicines
// agency AIFA (https://www.aifa.gov.it/liste-dei-farmaci, licence CC BY 4.0). Runs on the computer, never in the app:
//   npm run pills                 downloads the lists from AIFA
//   npm run pills -- <folder>     reads confezioni_fornitura.csv and PA_confezioni.csv from a folder instead
//
// AIFA gives names, active ingredients, packages and the link to each package leaflet, but not the regimen in a
// structured form. That comes from scripts/pills-checked.json, filled in by reading each leaflet:
//   window  hours of delay within which a missed active tablet does not reduce protection
//   delay   the leaflet explains how to delay the period by skipping the placebo or tablet-free days
//   bleed   'withdrawal' (bleeding in the placebo or tablet-free days), 'day26' (from day 26, multiphasic 26+2),
//           'irregular' (progestogen-only: bleeding may be irregular or absent)
//   r28     regimen of the 28-tablet packages: '24+4', '21+7' (placebo), '26+2' or '28' (no break)
// A product missing from that file is left out and listed below, so a new pill is only offered once someone has
// read its leaflet and added a line.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const AIFA = 'https://drive.aifa.gov.it/farmaci/';
const src = process.argv[2];
const get = async f => (src ? readFileSync(join(src, f), 'utf8') : (await fetch(AIFA + f).then(r => { if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`); return r.text(); })));
const parse = l => { const o = []; let c = '', q = false; for (const ch of l) { if (ch === '"') { q = !q; continue; } if (ch === ';' && !q) { o.push(c); c = ''; continue; } c += ch; } o.push(c); return o; };

const REGIMEN = {
  '21-7-break': { active: 21, off: 7, pause: true },
  '21-7-placebo': { active: 21, off: 7, pause: false },
  '22-6-break': { active: 22, off: 6, pause: true },
  '24-4': { active: 24, off: 4, pause: false },
  '26-2': { active: 26, off: 2, pause: false },
  '28': { active: 28, off: 0, pause: false },
};
const FROM_28 = { '24+4': '24-4', '21+7': '21-7-placebo', '26+2': '26-2', '28': '28' };
// Same substance under two names in AIFA's lists.
const SAME = { NOMEGESTROL: 'NOMEGESTROLO ACETATO', 'ESTRADIOLO EMIIDRATO': 'ESTRADIOLO' };

/** Tablets in one pack, from AIFA's package description: '21', '22', '28', '21+7', '24+4', or null when unclear. */
function packOf(d) {
  const plus = d.match(/(?<![\d.,])(\d+)\s*\+\s*(\d+)(?![\d.,])/);   // whole numbers only: "0.075 + 0.030" is a dose
  if (plus) { const r = plus[1] / plus[2]; return r === 3 ? '21+7' : r === 6 ? '24+4' : null; }   // 63+21 = 3 × (21+7)
  if (/24 COMPRESSE[^+]*\bE 4 COMPRESSE/i.test(d)) return '24+4';
  // Whole numbers that are not doses ("1X28", "3 BLISTER DA 21 COMPRESSE"; not "75 MICROGRAMMI" or "0,03 MG").
  for (const m of d.matchAll(/(?<![\d.,])(\d+)(?![\d.,])(?!\s*(?:MG|MCG|MICROGRAMMI|MILLIGRAMMI)\b)/gi)) {
    const n = +m[1];
    if ([21, 42, 63, 126, 273].includes(n)) return '21';
    if (n === 22) return '22';
    if ([28, 84, 168, 364].includes(n)) return '28';
  }
  return null;
}

const title = s => s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/ E /g, ' e ');
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const checked = JSON.parse(readFileSync(join(root, 'scripts/pills-checked.json'), 'utf8'));
const lines = (await get('confezioni_fornitura.csv')).split(/\r?\n/).filter(Boolean);
const H = parse(lines[0]), col = k => { const i = H.indexOf(k); if (i < 0) throw new Error(`AIFA list: no column ${k}`); return i; };
const [AIC, FARMACO, NAME, DESC, STATE, FORM, ATC, FI] = ['CODICE_AIC', 'COD_FARMACO', 'DENOMINAZIONE', 'DESCRIZIONE',
  'STATO_AMMINISTRATIVO', 'FORMA', 'CODICE_ATC', 'LINK_FI'].map(col);
const ingredients = {};
for (const l of (await get('PA_confezioni.csv')).split(/\r?\n/).slice(1)) {
  const [aic, pa] = l.split(';');
  if (pa && pa !== 'N.D.') (ingredients[aic] ||= new Set()).add(SAME[pa] || pa);
}

// Hormonal contraceptives for systemic use taken as tablets (G03AA combined, G03AB multiphasic, G03AC progestogen only).
const rows = lines.slice(1).map(parse).filter(r => /^G03A[ABC]/.test(r[ATC]) && r[STATE] === 'Autorizzata' && /^Compressa/.test(r[FORM]));
const products = new Map(), unchecked = new Set(), unclear = new Set();
for (const r of rows) {
  const c = checked[r[NAME]];
  if (!c) { unchecked.add(r[NAME]); continue; }
  const pack = packOf(r[DESC]);
  const key = pack === '28' ? FROM_28[c.r28] : { 21: '21-7-break', 22: '22-6-break', '21+7': '21-7-placebo', '24+4': '24-4' }[pack];
  if (!key) { unclear.add(`${r[NAME]}: ${r[DESC]}`); continue; }
  const id = `${slug(r[NAME])}/${key}`;
  const p = products.get(id) || { id, name: title(r[NAME]), type: /^G03AC/.test(r[ATC]) ? 'pop' : 'combined', multi: /^G03AB/.test(r[ATC]),
    ingredients: new Set(), ...REGIMEN[key], skip: c.delay, bleed: c.bleed, window: c.window, farmaco: r[FARMACO], fi: r[FI] };
  for (const i of ingredients[r[AIC]] || []) p.ingredients.add(i);
  if (r[FARMACO] < p.farmaco) { p.farmaco = r[FARMACO]; p.fi = r[FI]; }   // the oldest authorisation: usually the original maker
  products.set(id, p);
}

const list = [...products.values()].sort((a, b) => (a.id < b.id ? -1 : 1))
  .map(({ farmaco, ingredients: i, ...p }) => ({ ...p, ingredients: [...i].sort() }));
const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(root, 'src/catalog.js'), `// Generated by scripts/pills.mjs on ${today} from AIFA open data (CC BY 4.0). Do not edit: run npm run pills.
export const SOURCE_DATE = '${today}';
export const PRODUCTS = [
${list.map(p => '  ' + JSON.stringify(p)).join(',\n')},
];
`);
console.log(`${list.length} pills written to src/catalog.js`);
const gone = Object.keys(checked).filter(n => !rows.some(r => r[NAME] === n));
if (unchecked.size) console.log(`Left out, leaflet not checked yet (add them to scripts/pills-checked.json):\n  ${[...unchecked].sort().join('\n  ')}`);
if (unclear.size) console.log(`Packages with an unclear number of tablets, skipped:\n  ${[...unclear].join('\n  ')}`);
if (gone.length) console.log(`In pills-checked.json but no longer authorised: ${gone.join(', ')}`);
