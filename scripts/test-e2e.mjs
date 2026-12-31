// End-to-end tests of the built app (www/index.html) with Playwright: the main user flows, what they save and where
// focus goes afterwards. They are the safety net of the code optimization (docs/optimization/roadmap.md), together
// with the DOM snapshots of `node scripts/shots.mjs --dom --check`. Run `npm run build` first.
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';
import { open, tap, tab, DIARY, LONG, OVERLAP, KEY } from './shots.mjs';
import { strings } from '../src/i18n.js';
import { d2n } from '../src/logic.js';

const IT = strings('it'), EN = strings('en');
const dev = { device: devices['Pixel 7'], scheme: 'light', lang: 'it' };
const saved = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
// Saving is asynchronous: wait until the stored diary passes a check (written as the body of a function of `s`)
const until = (p, check) => p.waitForFunction(([k, c]) => {
  const v = localStorage.getItem(k);
  return !!v && new Function('s', `return ${c}`)(JSON.parse(v));
}, [KEY, check], { timeout: 3000 });
// What has focus: its action and pack, or its id
const focus = p => p.evaluate(() => {
  const e = document.activeElement;
  return e.dataset.a ? e.dataset.a + (e.dataset.start ? ':' + e.dataset.start : '') : '#' + e.id;
});
const text = (p, sel) => p.$eval(sel, e => e.textContent.trim());
const visible = (p, sel) => p.$eval(sel, e => !e.hidden && !e.closest('[hidden]') && e.getClientRects().length > 0).catch(() => false);
const toast = p => text(p, '#snackbar .snack-txt');

// Markup in the user's data: every string field a backup can carry gets it. A watcher records any element the app
// never makes (img, iframe, object, embed, a second script) and any on… attribute, even if a later render removes it.
const HTML = '</textarea></select>"><img src=x onerror=__pwned=1><script>__pwned=1</script>';   // under 100 characters, the longest pill id kept
const watch = page => page.addInitScript(() => {
  window.__foreign = [];
  const bad = e => e.matches('img, iframe, object, embed, script:not([src="app.js"])') || [...e.attributes].some(a => a.name.startsWith('on'));
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1)
    for (const e of [n, ...n.querySelectorAll('*')]) if (bad(e)) window.__foreign.push(e.outerHTML.slice(0, 80)); })
    .observe(document, { childList: true, subtree: true });
});
const clean = async (page, where) => assert.deepEqual(await page.evaluate(() => [window.__foreign, !!window.__pwned]), [[], false], where);
// Visits every section and opens every sheet, checking the page after each.
async function everywhere(page) {
  for (const t of ['today', 'calendar', 'history', 'settings']) { await tab(t)(page); await clean(page, t); }
  for (const [from, sheet] of [['settings', '#pill-chip'], ['settings', '[data-a="pillsOpen"]'], ['settings', '[data-a="backupOpen"]'],
    ['history', '[data-a="addOpen"]'], ['history', '[data-a="edit"]']]) {
    await tab(from)(page); await tap(page, sheet); await page.waitForSelector('dialog[open]'); await clean(page, sheet);
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  }
}
const HOSTILE = () => ({
  blisters: [
    { start: '2026-10-18', pill: HTML, active: 21, off: 7, pause: true, placebo: true, period: HTML, note: HTML },
    { start: '2026-11-08', pill: HTML + '2', active: 24, off: 4, pause: false, placebo: HTML },
  ],
  lastNo: HTML, extra: HTML,
  settings: { pill: HTML, time: HTML, lang: HTML, rx: HTML, rxPacks: HTML, custom: { active: 21, off: 7, pause: true, name: HTML } },
});

const FLOWS = {
  async 'first launch: pill, date, start'(b) {
    const { page } = await open(b, dev, null, '2026-11-15');
    await tap(page, '[data-a="setup"]');
    assert.equal(await text(page, '#err'), IT.err.setupPill);
    assert.equal(await focus(page), 'pillsOpen');   // the "Choose your pill" button
    await tap(page, '[data-a="pillsOpen"]');
    await tap(page, '[data-id="yasmin/21-7-break"]');
    await page.fill('#setup-date', '2026-11-10');
    await tap(page, '[data-a="setup"]');
    await until(page, "s.blisters.length === 1 && s.blisters[0].start === '2026-11-10' && s.settings.pill === 'yasmin/21-7-break'");
    assert.ok(await visible(page, '#nav'));
    assert.equal(await text(page, '#top-title'), IT.fmtLong(Date.UTC(2026, 10, 15) / 864e5));
    return page;
  },
  async 'first launch: a date in the future is refused'(b) {
    const { page } = await open(b, dev, null, '2026-11-15');
    await tap(page, '[data-a="pillsOpen"]'); await tap(page, '[data-id="yasmin/21-7-break"]');
    await page.fill('#setup-date', '2026-11-20');
    await tap(page, '[data-a="setup"]');
    assert.equal(await text(page, '#err'), IT.err.future);
    assert.equal(await page.getAttribute('#setup-date', 'aria-invalid'), 'true');
    assert.equal((await saved(page)).blisters.length, 0);   // only the pill choice is saved
    return page;
  },
  async 'break question: break'(b) {
    const { page } = await open(b, dev, DIARY, '2026-11-22');
    await tap(page, '[data-a="placebo"]');
    await until(page, 's.blisters[5].placebo === true && s.blisters.length === 6');
    assert.equal(await toast(page), IT.answered.break);
    return page;
  },
  async 'break question: new pack'(b) {
    const { page } = await open(b, dev, DIARY, '2026-11-22');
    await tap(page, '[data-a="skip"]');
    await until(page, "s.blisters.length === 7 && s.blisters[5].placebo === false && s.blisters[6].start === '2026-11-22'");
    return page;
  },
  async 'new pack question: yes, and another day'(b) {
    let { page, ctx } = await open(b, dev, DIARY, '2026-11-29');
    await tap(page, '[data-a="yes"]');
    await until(page, "s.blisters.length === 7 && s.blisters[6].start === '2026-11-29'");
    await ctx.close();
    ({ page } = await open(b, dev, DIARY, '2026-11-29'));
    await tap(page, '[data-a="pick"]');
    await page.fill('#pick-date', '2026-11-20');   // before the end of the active pills
    await tap(page, '[data-a="pickSave"]');
    assert.equal(await text(page, '#err'), IT.err.afterActive(21));
    await page.fill('#pick-date', '2026-11-28');
    await tap(page, '[data-a="pickSave"]');
    await until(page, "s.blisters.length === 7 && s.blisters[6].start === '2026-11-28'");
    return page;
  },
  async 'history: add, edit, delete and undo'(b) {
    const { page } = await open(b, dev, DIARY, '2026-11-15');
    await tab('history')(page);
    await tap(page, '[data-a="addOpen"]');
    await page.fill('#add-date', '2026-05-24');
    await tap(page, '[data-a="addSave"]');
    await until(page, "s.blisters.length === 7 && s.blisters[0].start === '2026-05-24' && s.blisters[0].placebo === true");
    assert.equal(await focus(page), 'addOpen');
    await tap(page, '[data-a="edit"][data-start="2026-05-24"]');
    await page.fill('#add-date', '2026-05-23');
    await page.check('[name="add-out"][value="skip"]', { force: true });
    await tap(page, '[data-a="addSave"]');
    await until(page, "s.blisters[0].start === '2026-05-23' && s.blisters[0].placebo === false");
    assert.equal(await focus(page), 'edit:2026-05-23');
    assert.equal(await toast(page), IT.edited);
    await tap(page, '[data-a="del"][data-start="2026-05-23"]');
    await tap(page, '[data-a="delYes"]');
    await until(page, "s.blisters.length === 6 && s.blisters[0].start === '2026-06-21'");
    assert.equal(await toast(page), IT.deleted);
    assert.equal(await focus(page), 'del:2026-06-21');
    await tap(page, '[data-a="undoDel"]');
    await until(page, "s.blisters.length === 7 && s.blisters[0].start === '2026-05-23'");
    assert.equal(await toast(page), IT.restored);
    return page;
  },
  async 'history: duplicate and future dates are refused'(b) {
    const { page } = await open(b, dev, DIARY, '2026-11-15');
    await tab('history')(page);
    await tap(page, '[data-a="addOpen"]');
    await page.fill('#add-date', '2026-10-04');
    await tap(page, '[data-a="addSave"]');
    assert.equal(await text(page, '#dlg-err'), IT.err.dup);
    await page.fill('#add-date', '2026-12-01');
    await tap(page, '[data-a="addSave"]');
    assert.equal(await text(page, '#dlg-err'), IT.err.future);
    assert.equal((await saved(page)).blisters.length, 6);
    return page;
  },
  async 'pill: switch now and from the next pack'(b) {
    let { page, ctx } = await open(b, dev, DIARY, '2026-11-15');
    await tab('settings')(page);
    await tap(page, '[data-a="pillsOpen"]'); await tap(page, '[data-id="yaz/24-4"]');
    await tap(page, '[data-a="pillNow"]');
    await until(page, "s.settings.pill === 'yaz/24-4' && s.blisters[5].pill === 'yaz/24-4' && s.blisters[5].active === 24");
    assert.equal(await focus(page), 'pillsOpen');
    await ctx.close();
    ({ page } = await open(b, dev, DIARY, '2026-11-15'));
    await tab('settings')(page);
    await tap(page, '[data-a="pillsOpen"]'); await tap(page, '[data-id="yaz/24-4"]');
    await tap(page, '[data-a="pillNext"]');
    await until(page, "s.settings.pill === 'yaz/24-4' && s.blisters[5].pill === 'yasmin/21-7-break'");
    return page;
  },
  async 'pill: custom regimen, and a wrong one'(b) {
    const { page } = await open(b, dev, DIARY, '2026-11-15');
    await tab('settings')(page);
    await tap(page, '[data-a="pillsOpen"]');
    await page.fill('#cu-a', '200');
    await tap(page, '[data-a="customUse"]');
    assert.equal(await text(page, '#dlg-err'), IT.err.custom([7, 84], [0, 7]));
    assert.equal(await focus(page), '#cu-a');
    await page.fill('#cu-a', '84');
    await tap(page, '[data-a="customUse"]');
    await tap(page, '[data-a="pillNext"]');
    await until(page, "s.settings.pill === 'custom' && s.settings.custom.active === 84 && s.settings.custom.off === 7");
    return page;
  },
  async 'reminder time: half typed is not saved'(b) {
    const { page } = await open(b, dev, DIARY, '2026-11-15');
    await tab('settings')(page);
    await page.fill('#notif-time', '');
    assert.equal(await text(page, '#err'), IT.err.time('21:30'));
    assert.equal((await saved(page)).settings.time, '21:30');
    await page.$eval('#notif-time', e => e.blur());
    assert.equal(await page.inputValue('#notif-time'), '21:30');
    await page.fill('#notif-time', '08:15');
    await until(page, "s.settings.time === '08:15'");
    assert.equal(await toast(page), IT.remindAt('08:15'));
    return page;
  },
  async 'calendar: arrows, swipe and a day'(b) {
    const { page } = await open(b, dev, DIARY, '2026-11-15');
    await tab('calendar')(page);
    const title = () => text(page, '.cal-head h2');
    assert.equal(await title(), IT.monthTitle(Date.UTC(2026, 10, 1) / 864e5));
    await tap(page, '[data-a="monthNext"]');
    assert.equal(await title(), IT.monthTitle(Date.UTC(2026, 11, 1) / 864e5));
    assert.equal(await focus(page), 'monthNext');
    await page.waitForFunction(t => document.getElementById('live').textContent === t, await title());
    // a swipe to the right goes back one month
    await page.evaluate(() => {
      const el = document.querySelector('.cal .d'), r = el.getBoundingClientRect();
      const t = (x, y) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
      el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(r.left, r.top)], changedTouches: [t(r.left, r.top)] }));
      el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [t(r.left + 120, r.top + 5)] }));
    });
    assert.equal(await title(), IT.monthTitle(Date.UTC(2026, 10, 1) / 864e5));
    const day = Date.UTC(2026, 10, 3) / 864e5;
    await tap(page, `[data-n="${day}"]`);
    assert.equal(await page.getAttribute(`[data-n="${day}"]`, 'aria-pressed'), 'true');
    assert.ok((await text(page, '.cal-detail strong')).startsWith(IT.fmtLong(day)));
    assert.equal(await focus(page), 'calDay');   // focus stays on the tapped day
    // a tap updates the grid in place: after a few taps (today, an earlier pack, the expected period) the card must be
    // what a full render draws, which opening a sheet forces
    for (const d of [15, 28, 3, 10]) await tap(page, `[data-n="${Date.UTC(2026, 10, d) / 864e5}"]`);
    const card = () => page.$eval('.cal-card', e => e.outerHTML);
    const patched = await card();
    await tap(page, '#pill-chip');
    assert.equal(await card(), patched);
    return page;
  },
  async 'calendar: keys move between days'(b) {
    const { page } = await open(b, dev, DIARY, '2026-11-15');   // a Sunday
    await tab('calendar')(page);
    const nov = d => Date.UTC(2026, 10, d) / 864e5;
    const stops = () => page.$$eval('.cal [data-a="calDay"]', bs => bs.filter(x => x.tabIndex === 0).map(x => Number(x.dataset.n)));
    assert.deepEqual(await stops(), [nov(15)]);   // one Tab stop in the grid: today
    const at = async (n, month) => {
      assert.equal(await page.evaluate(() => document.activeElement.dataset.n), String(n));
      assert.equal(await page.getAttribute(`.cal [data-n="${n}"]`, 'aria-pressed'), 'true');
      assert.ok((await text(page, '.cal-detail strong')).startsWith(IT.fmtLong(n)));
      assert.deepEqual(await stops(), [n]);
      assert.equal(await text(page, '.cal-head h2'), IT.monthTitle(month));
    };
    await page.focus(`.cal [data-n="${nov(15)}"]`);
    for (const [key, n] of [['ArrowRight', nov(16)], ['ArrowDown', nov(23)], ['End', nov(29)], ['Home', nov(23)], ['ArrowUp', nov(16)], ['ArrowLeft', nov(15)]]) {
      await page.keyboard.press(key); await at(n, nov(1));
    }
    // across the end of the month: the calendar moves to December and says so
    const dec = Date.UTC(2026, 11, 1) / 864e5;
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
    await at(dec + 5, dec);
    await page.waitForFunction(t => document.getElementById('live').textContent === t, IT.monthTitle(dec));
    await page.keyboard.press('PageUp'); await at(nov(6), nov(1));
    // 31 January, then Page Down: the last day of February
    await page.keyboard.press('PageDown'); await page.keyboard.press('PageDown');
    for (let i = 0; i < 25; i++) await page.keyboard.press('ArrowRight');
    const jan31 = Date.UTC(2027, 0, 31) / 864e5;
    await at(jan31, Date.UTC(2027, 0, 1) / 864e5);
    await page.keyboard.press('PageDown'); await at(Date.UTC(2027, 1, 28) / 864e5, Date.UTC(2027, 1, 1) / 864e5);
    // what the keys changed in place is what a full render draws
    await page.keyboard.press('ArrowLeft');
    const card = () => page.$eval('.cal-card', e => e.outerHTML);
    const patched = await card();
    await tap(page, '#pill-chip');
    assert.equal(await card(), patched);
    return page;
  },
  async 'upcoming dates and History packs open their day on the calendar'(b) {
    const { page } = await open(b, dev, DIARY, '2026-11-15');
    const shownDay = async n => {
      assert.equal(await page.getAttribute('[data-a="tab"][aria-current="page"]', 'data-tab'), 'calendar');
      const d = new Date(n * 864e5);
      assert.equal(await text(page, '.cal-head h2'), IT.monthTitle(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 864e5));
      assert.equal(await page.getAttribute(`.cal [data-n="${n}"]`, 'aria-pressed'), 'true');
      assert.ok((await text(page, '.cal-detail strong')).startsWith(IT.fmtLong(n)));
      assert.equal(await page.evaluate(() => document.activeElement.dataset.n), String(n));   // focus on that day
    };
    // Today: the expected period on 28 November
    const period = Date.UTC(2026, 10, 28) / 864e5;
    await tap(page, `.agenda [data-n="${period}"]`);
    await shownDay(period);
    // Under the calendar: a period in a later month moves the calendar there
    const later = (await page.$$eval('.agenda [data-a="calShow"]', bs => bs.map(x => Number(x.dataset.n))))
      .find(n => n >= Date.UTC(2027, 0, 1) / 864e5);
    assert.ok(later, 'a period in January 2027 or later is listed');
    await tap(page, `.agenda [data-n="${later}"]`);
    await shownDay(later);
    // History: a pack's date opens its first day, here in an earlier month
    await tab('history')(page);
    const first = await page.$$eval('.li-go', bs => Math.min(...bs.map(x => Number(x.dataset.n))));
    await tap(page, `.li-go[data-n="${first}"]`);
    await shownDay(first);
    return page;
  },
  async 'language: English'(b) {
    const { page } = await open(b, dev, DIARY, '2026-11-15');
    await tab('settings')(page);
    await page.selectOption('#lang', 'en');
    await until(page, "s.settings.lang === 'en'");
    assert.equal(await text(page, '#top-title'), EN.tabs.settings);
    assert.equal(await page.getAttribute('html', 'lang'), 'en');
    assert.equal(await page.getAttribute('#nav', 'aria-label'), EN.sections);
    return page;
  },
  async 'history: copy as text'(b) {
    const { page } = await open(b, dev, DIARY, '2026-11-15');
    await tab('history')(page);
    // The clipboard is replaced, so the copied text can be read back; then it fails, and the old way copies instead.
    await page.evaluate(() => { window.__copied = []; navigator.clipboard.writeText = async t => { window.__copied.push(t); }; });
    await tap(page, '[data-a="histCopy"]');
    assert.equal(await toast(page), IT.histCopied);
    const [txt] = await page.evaluate(() => window.__copied), lines = txt.split('\n');
    assert.equal(lines[0], `Blisterly · ${IT.histCopyHead}`);
    assert.ok(lines[1].startsWith(`${IT.pill}: `));
    assert.equal(lines[2], await text(page, '.page-head p'));   // the History summary
    // The last pack (21 + 7 break from 1 November) has its break unanswered: the period of 28 November, if taken.
    assert.equal(lines[3], `${IT.histNextPeriod}: ${IT.fmtFull(d2n('2026-11-28'))} (${IT.ifOff(true)})`);
    // 3 packs per prescription, counted from the first: the reminder falls a week before the end of the 6th pack.
    assert.equal(lines[4], `${IT.histRx}: ${IT.fmtFull(d2n('2026-11-21'))}`);
    assert.equal(lines[5], '');
    const rows = await page.$$eval('.li-go', bs => bs.map(b => [b.querySelector('.li-h').textContent, b.querySelector('.li-s').textContent].join(' · ')));
    assert.deepEqual(lines.slice(6), rows);   // one line per pack, in the order of the list
    await page.evaluate(() => {
      navigator.clipboard.writeText = async () => { throw new Error('denied'); };
      document.execCommand = c => { window.__copied.push(c + ':' + document.activeElement.value.split('\n')[0]); return true; };
    });
    await tap(page, '[data-a="histCopy"]');
    await page.waitForFunction(() => window.__copied.length === 2);
    assert.equal(await page.evaluate(() => window.__copied[1]), `copy:Blisterly · ${IT.histCopyHead}`);
    assert.equal(await focus(page), 'histCopy');
    assert.equal(await page.$$eval('textarea', t => t.length), 0);   // the hidden field is gone
    assert.deepEqual(page.errorsSeen, [], 'console errors');
    await page.context().close();
    // A pill with no days off has no expected period: no line for it.
    const nobreak = { pill: 'custom', active: 28, off: 0, pause: false, period: false };
    const NOBREAK = lang => ({ ...DIARY(lang), settings: { ...DIARY(lang).settings, pill: 'custom', custom: { active: 28, off: 0, pause: false } },
      blisters: [{ ...nobreak, start: '2026-10-18', placebo: true }, { ...nobreak, start: '2026-11-15', placebo: null }] });
    const { page: p2 } = await open(b, dev, NOBREAK, '2026-11-20');
    await tab('history')(p2);
    await p2.evaluate(() => { window.__copied = []; navigator.clipboard.writeText = async t => { window.__copied.push(t); }; });
    await tap(p2, '[data-a="histCopy"]');
    const l2 = (await p2.evaluate(() => window.__copied[0])).split('\n');
    assert.equal(l2[2], await text(p2, '.page-head p'));
    // The prescription line still comes (third pack: the first projected one, from 13 December).
    assert.equal(l2[3], `${IT.histRx}: ${IT.fmtFull(d2n('2027-01-02'))}`);
    assert.equal(l2[4], '');
    assert.equal(l2.length, 7);
    assert.ok(!l2.some(l => l.startsWith(IT.histNextPeriod)));
    return p2;
  },
  async 'history: copy one year as text'(b) {
    // 30 packs from 2024 to 2026: History has a header per year, each with a button that copies only that year.
    const { page } = await open(b, dev, LONG, '2026-11-15');
    await tab('history')(page);
    assert.deepEqual(await page.$$eval('.list-sub-row [data-a="histCopy"]', bs => bs.map(x => x.dataset.year)), ['2026', '2025', '2024']);
    assert.equal(await page.getAttribute('[data-year="2025"]', 'aria-label'), IT.histCopyYear('2025'));
    await page.evaluate(() => { window.__copied = []; navigator.clipboard.writeText = async t => { window.__copied.push(t); }; });
    await tap(page, '[data-year="2025"]');
    assert.equal(await toast(page), IT.histCopiedYear('2025'));
    const lines = (await page.evaluate(() => window.__copied[0])).split('\n');
    assert.equal(lines[0], `Blisterly · ${IT.histCopyHead}`);
    // The year's header from History in place of the summary, then the next period and prescription lines as usual.
    const head = await page.$$eval('.list-sub', h => h.map(x => x.textContent));
    assert.equal(lines[2], head[1]);
    assert.ok(lines[3].startsWith(`${IT.histNextPeriod}: `) && lines[4].startsWith(`${IT.histRx}: `) && lines[5] === '');
    // Exactly the rows listed under 2025, in the same order.
    const rows = await page.$$eval('.list.ruled', (ls) => [...ls[1].querySelectorAll('.li-go')].map(b => [b.querySelector('.li-h').textContent, b.querySelector('.li-s').textContent].join(' · ')));
    assert.ok(rows.length > 1 && rows.every(r => r.includes('2025')));
    assert.deepEqual(lines.slice(6), rows);
    // The whole History is still one tap away.
    await tap(page, '.sec > .row [data-a="histCopy"]');
    assert.equal(await toast(page), IT.histCopied);
    assert.equal((await page.evaluate(() => window.__copied[1])).split('\n').length, 6 + 30);
    assert.deepEqual(page.errorsSeen, [], 'console errors');
    return page;
  },
  async 'backup: copy, import, and a wrong one'(b) {
    const { page } = await open(b, dev, DIARY, '2026-11-15');
    await tab('settings')(page);
    await tap(page, '[data-a="backupOpen"]');
    assert.deepEqual(JSON.parse(await page.inputValue('#backup-out')), await saved(page) || DIARY('it'));
    await tap(page, '[data-a="copyBackup"]');
    await page.waitForFunction(t => t.includes(document.querySelector('[data-a="copyBackup"]').textContent.trim()), [IT.copied, IT.copyManual]);
    await page.fill('#backup-in', 'nope');
    await tap(page, '[data-a="importAsk"]');
    assert.equal(await page.getAttribute('#backup-in', 'aria-invalid'), 'true');
    await page.fill('#backup-in', JSON.stringify(LONG('it')));
    await tap(page, '[data-a="importAsk"]');
    assert.equal(await focus(page), 'importNo');
    await tap(page, '[data-a="importYes"]');
    await until(page, 's.blisters.length === 30');
    assert.equal(await toast(page), IT.imported);
    return page;
  },
  async 'backup: Settings shows the day it was last copied'(b) {
    const { page } = await open(b, dev, DIARY, '2026-11-15');
    await tab('settings')(page);
    const sub = () => page.$eval('[data-a="backupOpen"]', e => e.closest('li').querySelector('.li-s').textContent);
    const day = () => page.evaluate(k => localStorage.getItem(k), KEY + '-backup-day');
    assert.equal(await sub(), `${IT.backupSub} ${IT.backupNever}`);
    // A copy that fails is not a backup: the text is only selected for a manual copy.
    await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('denied'); }; });
    await tap(page, '[data-a="backupOpen"]');
    await tap(page, '[data-a="copyBackup"]');
    await page.waitForFunction(t => document.querySelector('[data-a="copyBackup"]').textContent.trim() === t, IT.copyManual);
    assert.equal(await day(), null);
    await page.evaluate(() => { navigator.clipboard.writeText = async () => {}; });
    await tap(page, '[data-a="copyBackup"]');
    await page.waitForFunction(t => document.querySelector('[data-a="copyBackup"]').textContent.trim() === t, IT.copied);
    await page.waitForFunction(k => localStorage.getItem(k) === '2026-11-15', KEY + '-backup-day');
    assert.ok(await page.$('dialog[open]'));   // the sheet stays open, with "Copied" on its button
    await tap(page, '#dlg [data-a="closeDialog"]');
    await page.waitForFunction(() => !document.querySelector('dialog[open]'));
    const n = d2n('2026-11-15'), last = `${IT.backupSub} ${IT.backupLast(IT.fmtFull(n), IT.rel(n, n))}`;
    assert.equal(await sub(), last);
    assert.ok(await page.evaluate(k => localStorage.getItem(k), KEY + '-backup-sig'));
    // A change to the diary after the copy asks for a new one; copying again clears the hint.
    await page.selectOption('#rx-packs', '4');
    await until(page, 's.settings.rxPacks === 4');
    await page.waitForFunction(t => document.querySelector('[data-a="backupOpen"]').closest('li').querySelector('.li-s').textContent === t, `${last} ${IT.backupStale}`);
    await tap(page, '[data-a="backupOpen"]');
    await tap(page, '[data-a="copyBackup"]');
    await page.waitForFunction(t => document.querySelector('[data-a="copyBackup"]').textContent.trim() === t, IT.copied);
    await tap(page, '#dlg [data-a="closeDialog"]');
    await page.waitForFunction(() => !document.querySelector('dialog[open]'));
    assert.equal(await sub(), last);
    return page;
  },
  async 'saved data that cannot be read'(b) {
    const { page } = await open(b, dev, () => '{"broken', '2026-11-15');
    assert.equal(await text(page, '#err'), IT.err.load);
    assert.ok(await visible(page, '#setup-date'));
    await tap(page, '[data-a="backupOpen"]');
    assert.equal(await page.inputValue('#unreadable-out'), '{"broken');
    await tap(page, '[data-a="unreadableAsk"]');
    await tap(page, '[data-a="unreadableYes"]');
    await page.waitForFunction(k => localStorage.getItem(k) === null, KEY + '-unreadable');
    assert.equal(await page.$('#unreadable-out'), null);
    return page;
  },
  async 'overlap hint opens History on the newest flagged pack'(b) {
    const { page } = await open(b, dev, OVERLAP, '2026-11-15');
    assert.equal(await text(page, '.notice p'), IT.overlapHint(3));
    await tap(page, '[data-a="overlapGo"]');
    assert.equal(await text(page, '#top-title'), IT.tabs.history);
    assert.equal(await focus(page), 'edit:2026-11-01');
    assert.equal(await page.$$eval('.li-warn', l => l.length), 3);
    return page;
  },
  async 'a sheet opens over the page without building it again, and opens empty again'(b) {
    const { page } = await open(b, dev, LONG, '2026-11-15');
    await tab('history')(page);
    await page.$eval('.list.ruled li', li => { li.mark = 1; });
    await tap(page, '[data-a="addOpen"]');
    assert.equal(await page.$eval('.list.ruled li', li => li.mark), 1);   // the 30 rows stayed
    await page.fill('#add-date', '2024-01-07');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('dialog[open]'));
    await tap(page, '[data-a="addOpen"]');
    assert.equal(await page.inputValue('#add-date'), '');
    await tap(page, '[data-a="closeDialog"]');
    assert.equal(await page.$('#dlg'), null);
    assert.equal(await focus(page), 'addOpen');
    assert.equal((await saved(page)).blisters.length, 30);
    return page;
  },
  async 'markup in a pasted backup stays text'(b) {
    const { page } = await open(b, dev, DIARY, '2026-11-15', { before: watch });
    await tab('settings')(page);
    await tap(page, '[data-a="backupOpen"]');
    // A pack date with markup: the whole backup is refused.
    await page.fill('#backup-in', JSON.stringify({ blisters: [{ start: HTML }] }));
    await tap(page, '[data-a="importAsk"]');
    assert.equal(await page.getAttribute('#backup-in', 'aria-invalid'), 'true');
    await clean(page, 'refused backup');
    // Markup everywhere else: imported, and the pill ids come back exactly as they were typed.
    await page.fill('#backup-in', JSON.stringify(HOSTILE()));
    await tap(page, '[data-a="importAsk"]');
    await tap(page, '[data-a="importYes"]');
    await until(page, 's.blisters.length === 2');
    const s = await saved(page);
    assert.deepEqual([s.blisters[0].pill, s.settings.pill, s.settings.time, s.settings.lang, s.lastNo], [HTML, HTML, '09:00', 'auto', null]);
    await everywhere(page);
    await tab('history')(page); await tap(page, '[data-a="edit"]');
    assert.ok((await page.$$eval('#add-pill option', o => o.map(e => e.value))).includes(HTML + '2'));
    return page;
  },
  async 'markup in saved data and in unreadable text stays text'(b) {
    let { page } = await open(b, dev, () => HOSTILE(), '2026-11-15', { before: watch });
    await everywhere(page);
    await page.context().close();
    ({ page } = await open(b, dev, () => `{"x":"${HTML}`, '2026-11-15', { before: watch }));
    await tap(page, '[data-a="backupOpen"]');
    assert.equal(await page.inputValue('#unreadable-out'), `{"x":"${HTML}`);
    await clean(page, 'unreadable text');
    return page;
  },
  async 'dialogs close and give focus back'(b) {
    const { page } = await open(b, dev, DIARY, '2026-11-15');
    await tap(page, '#pill-chip');
    assert.ok(await visible(page, 'dialog[open]'));
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('dialog[open]'));
    assert.equal(await focus(page), 'pillInfo');
    return page;
  },
};

const browser = await chromium.launch();
let failed = 0;
for (const [name, flow] of Object.entries(FLOWS)) {
  let page;
  try {
    page = await flow(browser);
    assert.deepEqual(page.errorsSeen, [], 'console errors');
    console.log(`ok   ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL ${name}\n     ${String(e.message || e).split('\n').slice(0, 6).join('\n     ')}`);
  } finally {
    if (page) await page.context().close().catch(() => {});
  }
}
await browser.close();
console.log(failed ? `${failed} of ${Object.keys(FLOWS).length} flows failed.` : `All ${Object.keys(FLOWS).length} flows passed.`);
process.exitCode = failed ? 1 : 0;
