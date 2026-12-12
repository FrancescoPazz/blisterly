// Screenshots and measurements of the built app (www/index.html) with Playwright, for the redesign work.
//   node scripts/shots.mjs <dir> [a,b]      screenshots (optionally only the scenes named) of every screen, sheet and dialog in three variants
//                                           (Italian light and English dark on a Pixel 7, Italian light at 360x640 and with text at 200%),
//                                           with checks for horizontal overflow and console errors
//   node scripts/shots.mjs --measure <file> sizes of www/, first paint, DOM nodes, layout shift and frame times
//                                           with the CPU slowed down 4x; writes JSON and prints a table
//   node scripts/shots.mjs --pages <dir> <out> [width]   static pages (mockups, design system), light and dark
//   node scripts/shots.mjs --a11y               every scene in Italian and English, light, dark, 360 px and 200 %: controls without a
//                                           name, touch targets under 48 px, icons not hidden from TalkBack, overflow, errors
//   node scripts/shots.mjs --dom [--check]     the HTML of every scene, Italian and English, in scripts/golden/; with --check
//                                           it is compared with the saved one instead (the safety net of the optimization)
//   node scripts/shots.mjs --render [file]     time of one action (tap to layout), CPU 4x, median of 30 taps
//   node scripts/shots.mjs --readme             the README screenshots in docs/screenshots/{it,en}/ (360x800 at 1.5x)
// Run `npm run build` first. The diary is a made-up sample; the clock is fixed so every run draws the same days.
import { chromium, devices } from 'playwright';
import { mkdirSync, readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const URL_ = pathToFileURL(join(root, 'www/index.html')).href;
const KEY = 'CapacitorStorage.diario-yaz';

const yasmin = { pill: 'yasmin/21-7-break', active: 21, off: 7, pause: true, period: true };
const yaz = { pill: 'yaz/24-4', active: 24, off: 4, pause: false, period: true };
const DIARY = lang => ({
  lastNo: null,
  settings: { time: '21:30', rx: null, lang, pill: 'yasmin/21-7-break', custom: null, rxPacks: 3 },
  blisters: [
    { ...yaz, start: '2026-06-21', placebo: true },
    { ...yasmin, start: '2026-07-19', placebo: true },
    { ...yasmin, start: '2026-08-16', placebo: false },
    { ...yasmin, start: '2026-09-06', placebo: true },
    { ...yasmin, start: '2026-10-04', placebo: true },
    { ...yasmin, start: '2026-11-01', placebo: null },
  ],
});
// n packs back to back, the last one started on 15 November 2026: 30 for scrolling History, 130 (ten years) for timing
const LONG = (lang, n = 30) => {
  const d = DIARY(lang), b = [];
  let t = Date.UTC(2026, 10, 15) - (n - 1) * 28 * 864e5;
  for (let i = 0; i < n; i++) { b.push({ ...yasmin, start: new Date(t).toISOString().slice(0, 10), placebo: i === n - 1 ? null : true }); t += 28 * 864e5; }
  d.blisters = b; return d;
};
const DECADE = lang => LONG(lang, 130);
// A pack typed with the wrong date: it overlaps the packs before and after it (Today's hint, History's warnings)
const OVERLAP = lang => { const d = DIARY(lang); d.blisters.splice(5, 0, { ...yasmin, start: '2026-10-20', placebo: true }); return d; };
const CUSTOM84 = lang => ({ ...DIARY(lang), settings: { ...DIARY(lang).settings, pill: 'custom', custom: { active: 84, off: 7, pause: true } },
  blisters: [{ pill: 'custom', active: 84, off: 7, pause: true, period: true, start: '2026-10-17', placebo: null }] });

const VARIANTS = {
  'it-light': { device: devices['Pixel 7'], scheme: 'light', lang: 'it' },
  'en-dark': { device: devices['Pixel 7'], scheme: 'dark', lang: 'en' },
  'it-360': { device: { ...devices['Pixel 7'], viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 }, scheme: 'light', lang: 'it' },
  // Android's font size at 200%: every px font size and line height in the stylesheet is doubled while it loads
  'it-200': { device: devices['Pixel 7'], scheme: 'light', lang: 'it', textZoom: 2 },
};
const zoomCss = (css, k) => css.replace(/(font-size:\s*|line-height:\s*|font:[^;]*?\b)(\d+(?:\.\d+)?)px(?:\/(\d+(?:\.\d+)?)px)?/g,
  (m, pre, a, b) => `${pre}${a * k}px${b ? `/${b * k}px` : ''}`);

// A tap like a finger; if something covers the target, a script click instead, and the problem is reported
let blocked = [];
const tap = async (p, sel) => {
  try { await p.click(sel, { timeout: 1500 }); }
  catch (e) { blocked.push(`${sel} cannot be tapped (covered or off screen)`); await p.$eval(sel, el => el.click()); }
};
const tab = t => async p => { await tap(p, `[data-a="tab"][data-tab="${t}"]`); };
// [name, diary, date, steps, full page]
const SCENES = [
  ['setup', null, '2026-11-15', null, true],
  ['today', DIARY, '2026-11-15', null, true],
  ['question-break', DIARY, '2026-11-22', null, true],
  ['question-pack', DIARY, '2026-11-29', null, true],
  ['long-pack', CUSTOM84, '2026-11-15', null, true],
  ['calendar', DIARY, '2026-11-15', tab('calendar'), true],
  ['history', DIARY, '2026-11-15', tab('history'), true],
  ['settings', DIARY, '2026-11-15', tab('settings'), true],
  ['overlap-today', OVERLAP, '2026-11-15', null, true],
  ['overlap-history', OVERLAP, '2026-11-15', tab('history'), true],
  ['sheet-add', DIARY, '2026-11-15', async p => { await tab('history')(p); await tap(p, '[data-a="addOpen"]'); }],
  ['sheet-picker', DIARY, '2026-11-15', async p => { await tab('settings')(p); await tap(p, '[data-a="pillsOpen"]'); }],
  ['sheet-info', DIARY, '2026-11-15', async p => { await tap(p, '#pill-chip'); }],
  ['sheet-backup', DIARY, '2026-11-15', async p => { await tab('settings')(p); await tap(p, '[data-a="backupOpen"]'); }],
  ['dialog-when', DIARY, '2026-11-15', async p => { await tab('settings')(p); await tap(p, '[data-a="pillsOpen"]'); await tap(p, '[data-id="yaz/24-4"]'); }],
  ['dialog-delete', DIARY, '2026-11-15', async p => { await tab('history')(p); await tap(p, '[data-a="del"]'); }],
  ['snackbar', DIARY, '2026-11-15', async p => { await tab('history')(p); await tap(p, '[data-a="del"]'); await tap(p, '[data-a="delYes"]'); }],
];

async function open(browser, v, diary, date, opts = {}) {
  // Screenshots at 1x keep the layout (CSS pixels) and keep the repository small; measurements use the real density.
  const ctx = await browser.newContext({ ...v.device, ...(opts.dpr ? { deviceScaleFactor: opts.dpr } : {}), colorScheme: v.scheme, reducedMotion: opts.motion ? 'no-preference' : 'reduce', locale: v.lang === 'it' ? 'it-IT' : 'en-GB' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  // Only Date is fixed (Playwright's clock would also fake the performance timeline used by the measurements)
  await page.addInitScript(t => {
    const R = Date, fixed = new R(t).getTime();
    class D extends R { constructor(...a) { if (a.length) super(...a); else super(fixed); } static now() { return fixed; } }
    window.Date = D;
  }, `${date}T10:00:00`);
  // a diary function may also return raw text, to test saved data the app cannot read
  const saved = diary ? diary(v.lang) : null;
  await page.addInitScript(([k, s]) => { localStorage.clear(); if (s) localStorage.setItem(k, s); }, [KEY, saved === null ? null : typeof saved === 'string' ? saved : JSON.stringify(saved)]);
  if (v.textZoom) await page.route('**/styles.css', r => r.fulfill({ contentType: 'text/css', body: zoomCss(readFileSync(join(root, 'www/styles.css'), 'utf8'), v.textZoom) }));
  if (opts.before) await opts.before(page);
  await page.goto(URL_);
  await page.waitForSelector('#app > *');
  await page.evaluate(() => document.fonts.ready);
  page.errorsSeen = errors;   // for the end-to-end tests
  return { ctx, page, errors };
}

async function shots(dir, only) {
  const browser = await chromium.launch();
  const problems = [];
  for (const [vname, v] of Object.entries(VARIANTS)) {
    mkdirSync(join(dir, vname), { recursive: true });
    for (const [name, diary, date, steps, full] of SCENES.filter(s => !only || only.includes(s[0]))) {
      const { ctx, page, errors } = await open(browser, v, diary, date, { dpr: 1 });
      blocked = [];
      if (steps) await steps(page);
      for (const b of blocked) problems.push(`${vname}/${name}: ${b}`);
      await page.waitForTimeout(250);
      const over = await page.evaluate(() => {
        const w = document.documentElement.clientWidth, out = [];
        if (document.documentElement.scrollWidth > w) out.push(`page ${document.documentElement.scrollWidth}px`);
        const d = document.querySelector('dialog[open]');
        if (d && d.scrollWidth > d.clientWidth + 1) out.push(`dialog ${d.scrollWidth}>${d.clientWidth}`);
        return out;
      });
      // A full page is taken with the viewport as tall as the page, so the fixed bars sit at its bottom
      if (full) {
        const h = await page.evaluate(() => document.documentElement.scrollHeight), vp = page.viewportSize();
        if (h > vp.height) { await page.setViewportSize({ width: vp.width, height: h }); await page.waitForTimeout(100); }
      }
      await page.screenshot({ path: join(dir, vname, `${name}.png`) });
      for (const o of over) problems.push(`${vname}/${name}: horizontal overflow (${o})`);
      for (const e of errors) problems.push(`${vname}/${name}: console error ${e}`);
      await ctx.close();
    }
  }
  await browser.close();
  console.log(`Screenshots in ${dir}: ${Object.keys(VARIANTS).length} variants x ${only ? only.length : SCENES.length} scenes.`);
  if (problems.length) { console.log(problems.join('\n')); process.exitCode = 1; } else console.log('No horizontal overflow, no console errors.');
}

// The previous pack went straight into this one, without the break: Today shows the skipped-period notice
const SKIPPED = lang => {
  const d = DIARY(lang); d.blisters = d.blisters.slice(0, 5);
  d.blisters[4] = { ...d.blisters[4], placebo: false }; d.blisters.push({ ...yasmin, start: '2026-10-25', placebo: null });
  return d;
};
const README = [['today', 'today'], ['question', 'question-break'], ['calendar', 'calendar'], ['picker', 'sheet-picker'],
  ['info', 'sheet-info'], ['add', 'sheet-add'], ['settings', 'settings']];

async function readme() {
  const browser = await chromium.launch();
  const device = { ...devices['Pixel 7'], viewport: { width: 360, height: 800 }, deviceScaleFactor: 1.5 };
  const problems = [];
  for (const lang of ['it', 'en']) {
    const dir = join(root, 'docs/screenshots', lang);
    mkdirSync(dir, { recursive: true });
    const list = [...README.map(([file, scene]) => [file, ...SCENES.find(s => s[0] === scene).slice(1, 4), 'light']),
      ['dark', SKIPPED, '2026-11-12', null, 'dark']];
    for (const [file, diary, date, steps, scheme] of list) {
      const { ctx, page, errors } = await open(browser, { device, scheme, lang }, diary, date);
      blocked = [];
      if (steps) await steps(page);
      await page.waitForTimeout(250);
      await page.screenshot({ path: join(dir, `${file}.png`) });
      for (const p of [...blocked, ...errors]) problems.push(`${lang}/${file}: ${p}`);
      await ctx.close();
    }
  }
  await browser.close();
  console.log(problems.length ? problems.join('\n') : 'README screenshots in docs/screenshots/{it,en}/, no errors.');
}

async function a11y() {
  const browser = await chromium.launch();
  const sets = [['it', 'light'], ['en', 'dark'], ['en', 'light', 360], ['it', 'light', 360], ['en', 'light', 0, 2], ['it', 'light', 0, 2]];
  const problems = new Set();
  let checked = 0;
  for (const [lang, scheme, width, textZoom] of sets) {
    const device = width ? { ...devices['Pixel 7'], viewport: { width, height: 640 } } : devices['Pixel 7'];
    const tag = `${lang}-${scheme}${width ? '-' + width : ''}${textZoom ? '-200' : ''}`;
    for (const [name, diary, date, steps] of SCENES) {
      const { ctx, page, errors } = await open(browser, { device, scheme, lang, textZoom }, diary, date, { dpr: 1 });
      blocked = [];
      if (steps) await steps(page);
      await page.waitForTimeout(250);
      const found = await page.evaluate(() => {
        const out = [], dlg = document.querySelector('dialog[open]');
        const scope = dlg || document;
        const ctl = scope.querySelectorAll('button, a[href], input:not([type=radio]), select, textarea, [role=button], .seg label');
        let n = 0;
        for (const el of ctl) {
          const r = el.getBoundingClientRect();
          if (!r.width || el.closest('[hidden], [inert]')) continue;
          n++;
          const id = el.id ? '#' + el.id : (el.dataset.a ? `[data-a=${el.dataset.a}]` : el.tagName.toLowerCase() + '.' + [...el.classList].join('.'));
          const lab = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.textContent.trim() || (el.labels && [...el.labels].map(l => l.textContent).join('').trim()) || el.title;
          if (!lab) out.push(`${id} has no name`);
          // a target may be smaller than 48 px if a ::after on it or its parent widens the touch area; inputs inside a
          // labelled field count with their field
          const hit = Math.min(r.width, r.height);
          const after = getComputedStyle(el, '::after').content !== 'none';
          if (hit < 47.5 && !after && !el.closest('.field')) out.push(`${id} target ${Math.round(r.width)}x${Math.round(r.height)}`);
        }
        for (const s of scope.querySelectorAll('svg')) if (!s.closest('[aria-hidden=true]')) out.push('svg not hidden from TalkBack');
        if (document.documentElement.scrollWidth > document.documentElement.clientWidth) out.push('horizontal overflow');
        return { out, n };
      });
      checked += found.n;
      for (const p of [...found.out, ...blocked, ...errors.map(e => 'console ' + e)]) problems.add(`${tag}/${name}: ${p}`);
      await ctx.close();
    }
  }
  await browser.close();
  console.log(`${sets.length} settings x ${SCENES.length} scenes, ${checked} controls checked.`);
  if (problems.size) { console.log([...problems].join('\n')); process.exitCode = 1; } else console.log('Every control has a name and a 48 px target; no overflow, no errors.');
}

// The rendered HTML of every scene: top bar, page (with the open dialog), nav bar and snackbar, one tag per line so a
// difference is easy to read. The date is fixed and motion reduced, so two runs of the same code give the same text.
const GOLDEN = join(root, 'scripts/golden');
async function domOf(browser, lang, scene) {
  const [, diary, date, steps] = SCENES.find(s => s[0] === scene);
  const { ctx, page, errors } = await open(browser, { device: devices['Pixel 7'], scheme: 'light', lang }, diary, date, { dpr: 1 });
  blocked = [];
  if (steps) await steps(page);
  await page.waitForTimeout(150);
  const html = await page.evaluate(() => ['.top-bar', '#app', '#nav', '#snackbar', '#err'].map(s => document.querySelector(s).outerHTML).join('\n'));
  await ctx.close();
  return { html: html.replace(/>\s*</g, '>\n<') + '\n', problems: [...blocked, ...errors] };
}
async function dom(check) {
  const browser = await chromium.launch();
  mkdirSync(GOLDEN, { recursive: true });
  const problems = [];
  let same = 0;
  for (const lang of ['it', 'en']) for (const [scene] of SCENES) {
    const file = join(GOLDEN, `${lang}-${scene}.html`), { html, problems: p } = await domOf(browser, lang, scene);
    for (const x of p) problems.push(`${lang}-${scene}: ${x}`);
    if (!check) { writeFileSync(file, html); continue; }
    const old = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    if (old === html) { same++; continue; }
    const a = old.split('\n'), b = html.split('\n'); let i = 0;
    while (a[i] === b[i]) i++;
    problems.push(`${lang}-${scene}: differs at line ${i + 1}\n  saved: ${(a[i] || '').slice(0, 200)}\n  now:   ${(b[i] || '').slice(0, 200)}`);
  }
  await browser.close();
  const n = SCENES.length * 2;
  if (check) console.log(`DOM of ${same} of ${n} scenes identical to scripts/golden/.`);
  else console.log(`DOM of ${n} scenes saved in scripts/golden/.`);
  if (problems.length) { console.log(problems.join('\n')); process.exitCode = 1; }
}

/* ---------- measurements ---------- */
// How long one action takes, from the tap to the new layout (the click handler with its render, then style and
// layout), with the CPU slowed down 4x: the median of 30 taps. Steadier than counting frames.
const RENDER = [
  ['today, 6 packs', DIARY, null, '[data-a="tab"][data-tab="today"]'],
  ['today, 130 packs', DECADE, null, '[data-a="tab"][data-tab="today"]'],
  ['history, 130 packs', DECADE, tab('history'), '[data-a="tab"][data-tab="history"]'],
  ['calendar, tap a day', DIARY, tab('calendar'), '.cal .d:not(.sel)'],
  ['calendar, next month', DIARY, tab('calendar'), '[data-a="monthNext"]'],
  ['settings', DIARY, tab('settings'), '[data-a="tab"][data-tab="settings"]'],
  // pairs of taps, taken in turn
  ['history 130, open and close the add sheet', DECADE, tab('history'), ['[data-a="addOpen"]', '#dlg [data-a="closeDialog"]']],
  ['today and history in turn, 130 packs', DECADE, null, ['[data-a="tab"][data-tab="history"]', '[data-a="tab"][data-tab="today"]']],
];
async function renderTimes(file) {
  const browser = await chromium.launch(), out = {};
  for (const [name, diary, steps, sel] of RENDER) {
    const { ctx, page } = await open(browser, VARIANTS['it-light'], diary, '2026-11-15');
    if (steps) await steps(page);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const runs = await page.evaluate(async s => {
      const r = [];
      for (let i = 0; i < 31; i++) {
        const el = document.querySelector(Array.isArray(s) ? s[i % 2] : s), t = performance.now();
        el.click(); void document.body.offsetHeight;
        r.push(performance.now() - t);
        await new Promise(f => requestAnimationFrame(() => setTimeout(f, 0)));
      }
      return r.slice(1).sort((a, b) => a - b);   // the first tap warms up
    }, sel);
    out[name] = +runs[15].toFixed(1);
    console.log(`  ${name}: ${out[name]} ms (fastest ${runs[0].toFixed(1)}, slowest ${runs[29].toFixed(1)})`);
    await ctx.close();
  }
  await browser.close();
  if (file) writeFileSync(file, JSON.stringify(out, null, 1));
}

function sizes() {
  const out = {};
  const walk = d => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else { const b = readFileSync(p); out[p.slice(join(root, 'www').length + 1).replace(/\\/g, '/')] = { bytes: b.length, gzip: gzipSync(b).length }; } } };
  walk(join(root, 'www'));
  return out;
}
const median = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

// Frame times while something moves: rAF timestamps for `ms`; frames over 1.5 x 16.7 ms count as dropped.
const FRAMES = ms => new Promise(res => { const t = []; const f = n => { t.push(n); if (n - t[0] < ms) requestAnimationFrame(f); else { const d = t.slice(1).map((x, i) => x - t[i]); res({ frames: d.length, avg: d.reduce((a, b) => a + b, 0) / d.length, worst: Math.max(...d), dropped: d.filter(x => x > 25).length }); } }; requestAnimationFrame(f); });

async function measure(file) {
  const browser = await chromium.launch();
  const v = VARIANTS['it-light'];
  const slow = async page => { const c = await page.context().newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); };
  const res = { date: new Date().toISOString(), sizes: sizes(), fcp: [], nodes: {}, cls: {}, renderMs: {}, frames: {} };
  for (let i = 0; i < 7; i++) {
    const { ctx, page } = await open(browser, v, DIARY, '2026-11-15', { before: slow, motion: true });
    res.fcp.push(await page.evaluate(() => (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime || null));
    await ctx.close();
  }
  res.fcpMedian = median(res.fcp);
  {
    const { ctx, page, errors } = await open(browser, v, DIARY, '2026-11-15', { before: slow, motion: true });
    await page.evaluate(() => { window.__cls = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    for (const t of ['today', 'calendar', 'history', 'settings']) {
      if (t !== 'today') {
        // time from the tap to the next painted frame, and the frames of the section change animation
        const ms = await page.evaluate(t => new Promise(r => { const s = performance.now(); document.querySelector(`[data-tab="${t}"]`).click(); requestAnimationFrame(() => setTimeout(() => r(performance.now() - s))); }), t);
        res.renderMs[t] = Math.round(ms);
        res.frames[`enter-${t}`] = await page.evaluate(FRAMES, 400);
      }
      await page.waitForTimeout(500);
      res.nodes[t] = await page.evaluate(() => document.getElementsByTagName('*').length);
      res.cls[t] = await page.evaluate(() => Math.round(window.__cls * 1000) / 1000);
    }
    await page.click('[data-tab="calendar"]'); await page.waitForTimeout(400);
    const slide = page.evaluate(FRAMES, 400); await page.click('[data-a="monthNext"]'); res.frames['month-slide'] = await slide;
    await page.click('[data-tab="history"]'); await page.waitForTimeout(400);
    const sheet = page.evaluate(FRAMES, 600); await page.click('[data-a="addOpen"]'); res.frames['sheet-open'] = await sheet;
    res.errors = errors;
    await ctx.close();
  }
  {
    const { ctx, page } = await open(browser, v, LONG, '2026-11-15', { before: slow, motion: true });
    await page.click('[data-tab="history"]'); await page.waitForTimeout(500);
    res.nodes['history-30'] = await page.evaluate(() => document.getElementsByTagName('*').length);
    const scroll = page.evaluate(FRAMES, 1500);
    for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 250); await page.waitForTimeout(100); }
    res.frames['scroll-history-30'] = await scroll;
    await ctx.close();
  }
  await browser.close();
  writeFileSync(file, JSON.stringify(res, null, 2));
  const kb = n => (n / 1024).toFixed(1) + ' KB';
  console.log('Files in www/:'); for (const [f, s] of Object.entries(res.sizes)) console.log(`  ${f}: ${kb(s.bytes)} (gzip ${kb(s.gzip)})`);
  console.log(`First contentful paint, CPU 4x, median of 7: ${Math.round(res.fcpMedian)} ms`);
  console.log('DOM nodes:', res.nodes); console.log('Layout shift (cumulative):', res.cls); console.log('Tap to frame (ms):', res.renderMs);
  for (const [k, f] of Object.entries(res.frames)) console.log(`  ${k}: ${f.frames} frames, avg ${f.avg.toFixed(1)} ms, worst ${f.worst.toFixed(1)} ms, dropped ${f.dropped}`);
  if (res.errors.length) console.log('Errors:', res.errors);
}

// Static pages (direction mockups, the design system page): every .html in `dir`, light and dark, full height.
async function pages(dir, out, width = 412) {
  const browser = await chromium.launch();
  mkdirSync(out, { recursive: true });
  const problems = [];
  for (const f of readdirSync(dir).filter(f => f.endsWith('.html'))) {
    for (const scheme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width, height: 915 }, colorScheme: scheme, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      page.on('pageerror', e => problems.push(`${f} ${scheme}: ${e}`));
      await page.goto(pathToFileURL(join(dir, f)).href);
      await page.evaluate(() => document.fonts.ready);
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      if (h > 915) await page.setViewportSize({ width, height: h });
      await page.screenshot({ path: join(out, `${f.replace('.html', '')}-${scheme}.png`) });
      await ctx.close();
    }
  }
  await browser.close();
  console.log(problems.length ? problems.join('\n') : `Pages in ${dir} captured to ${out}.`);
}

export { open, tap, tab, DIARY, LONG, SKIPPED, CUSTOM84, OVERLAP, SCENES, KEY, root };

// Run as a script, not when imported by the end-to-end tests
const [a, b, c, d] = import.meta.url === pathToFileURL(process.argv[1]).href ? process.argv.slice(2) : ['--imported'];
if (a === '--imported') { /* used as a module */ }
else if (a === '--dom') await dom(b === '--check');
else if (a === '--render') await renderTimes(b);
else if (a === '--measure') await measure(b || 'measure.json');
else if (a === '--readme') await readme();
else if (a === '--a11y') await a11y();
else if (a === '--pages') await pages(b, c, Number(d) || 412);
else if (a) await shots(a, b && b.split(','));
else { console.log('usage: node scripts/shots.mjs <dir> [scene,scene] | --measure <file.json>'); process.exitCode = 2; }
