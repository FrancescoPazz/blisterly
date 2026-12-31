// The four sections and the first-launch screen as HTML. No DOM: they read the app's data from the context that
// render() passes to useContext() before drawing, so they can also run on their own (tests, other tools).
import { DAY, d2n, n2d, localToday, buildMap, nextRx } from './logic.js';
import { CUSTOM, PACKS_PER_RX, findPill, currentPill } from './pills.js';
import { overlapsOf, overlapCount, packsByYear } from './checks.js';
import { packWindow, FULL_PACK_MAX } from './packview.js';
import { icon } from './icons.js';
import { backupSig as sigOf } from './store.js';

export const APP_NAME = 'Blisterly';
// The context: the diary, the interface state (tab, month, open dialog…), the texts, the notification permissions,
// unreadable saved text, the day and the fingerprint of the backup last copied, whether the app runs on the phone,
// and the direction of a month change to animate.
export let state, ui, T, notif, unreadable, backupDay, backupSig, native, slide;
export function useContext(c) { ({ state, ui, T, notif, unreadable, backupDay, backupSig, native, slide } = c); }

export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Names of a pill (or of a pack's pill): the full one in sheets and settings, the short one on the chip and in History
// (the brand, or just the regimen for generic and custom pills).
export const regShort = r => T.regShort(r.active, r.off, r.pause);
export function pillName(id, reg) {
  const p = findPill(id);
  return p ? p.name || T.genericName(p.type, regShort(p)) : id === CUSTOM ? T.customName(regShort(reg)) : T.pillGone(regShort(reg));
}
export const pillShort = (id, reg) => { const p = findPill(id); return p && p.name ? p.name : regShort(p || reg); };

export const VIEWS = {
  today: m => {
    const head = T.fmtLong(m.t);
    return [head, pageHead(head, T.dayOf(Math.max(m.day, 1), T.fmt(m.last.s))) + askView(m) + skipView(m) + overlapView() + todayView(m) + nextView(m)];
  },
  calendar: m => [T.tabs.calendar, pageHead(T.tabs.calendar) + calendarView(m) + periodsView(m)],
  history: m => [T.tabs.history, pageHead(T.tabs.history, historySummary(m)) + historyView()],
  settings: m => [T.tabs.settings, pageHead(T.tabs.settings) + settingsView(m) + `<p class="note-text">${T.note}</p>`],
};

function pageHead(title, sub) {
  return `<div class="page-head"><h1 class="headline-l">${title}</h1>${sub ? `<p class="body-l muted">${sub}</p>` : ''}</div>`;
}

export function setupView() {
  const p = state.settings.pill && currentPill(state.settings);
  return `<section class="setup">
    <div class="foil setup-pack" aria-hidden="true"><div class="blister">${Array.from({ length: 14 }, (_, i) => `<span class="pill${i ? '' : ' now'}"></span>`).join('')}</div></div>
    <div class="page-head"><h1 class="headline-l">${APP_NAME}</h1><p class="body-l muted">${T.setupSub}</p></div>
    <div class="card">
      <h2 class="title-l">${T.setupPillQ}</h2>
      ${p ? `<div class="row"><span class="body-l grow">${esc(pillName(p.id, p))}</span><button class="btn text" data-a="pillInfo">${T.info}</button><button class="btn outlined" data-a="pillsOpen">${T.change}</button></div>`
        : `<button class="btn tonal" id="setup-pill" data-a="pillsOpen">${icon('pill')}${T.choosePill}</button>`}
      <h2 class="title-l">${T.setupQ}</h2>
      <p class="body-m muted">${T.setupWhy}</p>
      <label class="field"><span>${T.firstPill}</span><input type="date" class="input" id="setup-date" max="${localToday()}"></label>
      <button class="btn filled m wide" data-a="setup">${T.start}</button>
    </div>
    <button class="btn text" data-a="backupOpen">${T.haveBackup}</button>
  </section>`;
}

function askView(m) {
  const q = m.q; if (!q) return '';
  if (q.type === 'placebo') {
    // Asked from the day after the last active pill: placebo (or tablet-free) days, or a new pack straight away.
    const b = m.last, first = b.s + b.a, d = b.a + 1, late = q.day > d, nx = m.proj[0];
    const next = nx.per ? T.fmtLong(first + nx.a + nx.o - 1) : null;   // period of a new pack started on the first day off
    return `<section class="card ask" aria-label="${T.askLabel}">
      <div class="ask-tag label-l">${icon('pill')}${late ? T.dayOn(d, T.fmt(first)) : T.dayToday(d)}</div>
      <h2>${late ? T.offQLate(d, b.pause) : T.offQ(b.pause)}</h2>
      <p>${T.placeboWhy(T.fmtLong(b.s + b.a + b.o - 1), late ? T.fmt(first) : null, next, b.pause)}</p>
      <div class="actions"><button class="btn filled m" data-a="placebo">${b.pause ? T.btnBreak : T.btnPlacebo}</button><button class="btn outlined m" data-a="skip">${T.btnNewPack}</button></div>
    </section>`;
  }
  if (q.type === 'blister') {
    const extra = q.late > 0 ? `<p>${T.packLate(T.fmt(m.nominalNext), T.rel(m.nominalNext, m.t))}</p>` : '';
    const picker = ui.pickDate
      ? `<div class="row pick"><label class="field"><span>${T.startDate}</span><input type="date" class="input" id="pick-date" min="${n2d(m.last.s + m.last.a)}" max="${localToday()}"></label><button class="btn filled m" data-a="pickSave">${T.save}</button></div>`
      : `<button class="btn text" data-a="pick">${T.otherDay}</button>`;
    return `<section class="card ask" aria-label="${T.askLabel}">
      <div class="ask-tag label-l">${icon('eventRepeat')}${T.packStart}</div>
      <h2>${T.packQ}</h2>${extra}
      <div class="actions"><button class="btn filled m" data-a="yes">${T.yes}</button><button class="btn outlined m" data-a="no">${T.no}</button></div>
      ${picker}
    </section>`;
  }
  if (q.type === 'snoozed') {
    return `<section class="card notice soft"><span class="av neutral">${icon('snooze')}</span>
      <p class="body-m grow">${T.snoozed}</p>
      <button class="btn tonal" data-a="yes">${T.justStarted}</button></section>`;
  }
  return '';
}

function skipView(m) {
  const s = m.skipNote; if (!s) return '';
  const head = s.skipped > m.t ? T.skipFuture : s.skipped === m.t ? T.skipToday : T.skipPast;
  return `<section class="card notice" role="status">${icon('eventBusy')}<div>
    <h2 class="title-m">${head}</h2>
    <p class="body-m">${T.skipWhy(T.fmtLong(m.last.s), T.fmtLong(s.skipped), s.next && T.fmtLong(s.next.n), m.prev.pause)}</p>
  </div></section>`;
}

// One-line hint when some packs overlap, so a typo in an old date is noticed without opening History.
function overlapView() {
  const n = overlapCount(state.blisters); if (!n) return '';
  return `<section class="card notice soft" role="status"><span class="av tertiary">${icon('info')}</span>
    <p class="body-m grow">${T.overlapHint(n)}</p>
    <button class="btn tonal" data-a="overlapGo">${T.overlapOpen}</button></section>`;
}

function todayView(m) {
  const { phase, last, day } = m, { a, o } = last;
  const count = (n, of) => `<div class="count" role="img" aria-label="${T.of(n, of)}"><span class="display">${n}</span><span class="of">/${of}</span></div>`;
  let big, title, sub;
  if (phase.kind === 'active') {
    big = count(phase.pill, a); title = T.active;
    sub = phase.pill === a ? T.lastActive(last.p === false ? 0 : o, last.pause, last.p === null && m.canSkip) : T.activeLeft(a - phase.pill);
  } else if (phase.kind !== 'waiting') {
    big = count(phase.pill - a, o); title = phase.kind === 'break' ? T.breakTitle : T.placebo;
    sub = !last.per ? T.noPeriodNote : phase.pill === a + o ? T.periodToday : T.periodOn(T.fmtLong(last.s + a + o - 1));
  } else {
    big = `<span class="wait">${icon('eventRepeat')}</span>`; title = T.between;
    sub = phase.late > 0 ? T.packWas(T.fmt(m.nominalNext)) : T.packToday;
  }
  // A long pack shows a few weeks around today, with a button to see every day.
  const total = a + o, long = total > FULL_PACK_MAX, win = long && !ui.fullPack ? packWindow(total, day) : { from: 1, to: total };
  const pills = Array.from({ length: win.to - win.from + 1 }, (_, i) => {
    const n = win.from + i, off = n > a;
    const cls = ['pill', off ? (last.pause ? 'br' : 'pl') : '', n < day ? 'taken' : '', n === day - 1 ? 'last' : '', n === day ? 'now' : '', off && last.p === false ? 'skip' : '',
      last.per && n === a + o && last.p !== false && n !== day ? 'flow' : ''].join(' ');
    return `<span class="${cls}">${n}</span>`;
  }).join('');
  // The weekdays printed above the pockets, like on a real pack: the window starts on a row, so column k is the
  // weekday of the pack's first day plus k.
  const first = (new Date(last.s * DAY).getUTCDay() + 6) % 7;
  const print = Array.from({ length: 7 }, (_, k) => `<span>${T.weekdays[(first + k) % 7]}</span>`).join('');
  return `<section class="hero">
    <div class="hero-row">${big}<div><h2 class="title-l">${title}</h2><p class="body-m muted">${sub}</p></div></div>
    <div class="foil${ui.fresh ? ' fresh' : ''}">
      <div class="foil-print" aria-hidden="true">${print}</div>
      <div class="blister" role="img" aria-label="${T.packAria(Math.max(day, 1), last.p === false, a, o, last.pause)}">${pills}</div>${long ? `
      <div class="pack-more"><span class="body-s">${ui.fullPack ? T.packAllDays(total) : T.packDays(win.from, win.to, total)}</span><button class="btn text" data-a="packAll" aria-expanded="${!!ui.fullPack}">${ui.fullPack ? T.packFewer : T.packShowAll(total)}</button></div>` : ''}
      <p class="body-s pack-count">${T.packCount(m.B.length, T.fmtFull(m.B[0].s))}</p>
    </div>
  </section>`;
}

// The next dates as an agenda: when on the left (relative, then the date), what on the right. The expected period is
// the one row in the accent colour.
function nextView(m) {
  const { last, day, t } = m, nx = m.proj[0];
  const nextPeriod = m.periods.find(p => p.n >= t && !p.skipped);
  // The next placebo or tablet-free days: in this pack until its active pills are over, then in the next one (if it has any).
  const off = last.p !== false && last.o > 0 && day <= last.a ? last : nx.o > 0 ? nx : null;
  const items = [
    nextPeriod && [nextPeriod.n, true, T.expectedPeriod, nextPeriod.tentative ? T.ifOff(last.pause) : ''],
    off && [off.s + off.a, false, T.firstOff(off.pause), T.dayN(off.a + 1)],
    [m.nextStart, false, T.nextPack, last.p === null && last.o > 0 && day <= last.a + last.o ? T.afterOff(last.pause) : ''],
    [nextRx(state, m), false, T.rx, T.rxAsk],
  ].filter(Boolean).sort((a, b) => a[0] - b[0]);
  return `<section class="sec"><h2 class="title-m">${T.upcoming}</h2><ul class="list agenda">${items.map(([n, accent, head, extra]) =>
    agRow(n, accent ? 'accent' : '', `<span class="ag-rel">${T.rel(n, t)}</span><span class="li-s">${T.fmt(n)}</span>`, head, extra)).join('')}</ul></section>`;
}
// One row of an agenda: when on the left, what on the right. The whole row is a button that opens its day on the
// calendar; the chevron shows it, and a hidden line says it to screen readers.
function agRow(n, cls, when, head, sub) {
  return `<li><button class="ag${cls ? ' ' + cls : ''}" data-a="calShow" data-n="${n}"><span class="ag-when">${when}</span><span class="ag-what"><span class="li-h">${head}</span>${sub ? `<span class="li-s">${sub}</span>` : ''}</span>${icon('chevronRight')}<span class="sr-only">${T.calShow}</span></button></li>`;
}

function calendarView(m) {
  const now = new Date();
  const [y, mo] = ui.month || [now.getFullYear(), now.getMonth()];
  const map = buildMap(m);
  const first = d2n(`${y}-${String(mo + 1).padStart(2, '0')}-01`);
  const daysIn = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
  const lead = (new Date(first * DAY).getUTCDay() + 6) % 7;
  const away = y !== now.getFullYear() || mo !== now.getMonth();
  const sel = ui.calDay !== null && ui.calDay >= first && ui.calDay < first + daysIn ? ui.calDay
    : (first <= m.t && m.t < first + daysIn ? m.t : null);
  // The grid is one Tab stop (the selected day, else the 1st): the arrow keys move between days (see app.js).
  const stop = sel === null ? first : sel;
  let detail = null;
  let cells = T.weekdays.map(d => `<div class="dow" aria-hidden="true">${d}</div>`).join('');
  for (let i = 0; i < lead; i++) cells += '<div></div>';
  for (let k = 0; k < daysIn; k++) {
    const n = first + k, { cls, tip, mark } = dayCell(m, map, n, k, (lead + k) % 7, daysIn);
    if (n === sel) { cls.push('sel'); detail = tip; }
    cells += `<button class="${cls.join(' ')}" data-a="calDay" data-n="${n}" tabindex="${n === stop ? 0 : -1}" aria-pressed="${n === sel}" aria-label="${esc(tip.join(', '))}"><span class="n">${k + 1}</span>${mark ? '<i class="mk"></i>' : ''}</button>`;
  }
  const dayDetail = `<p class="cal-detail body-m" aria-live="polite">${dayDetailHtml(detail)}</p>`;
  // The legend lists what this diary can show: placebo and break bands, periods and skips only for pills that have them.
  const all = [...map.values()], has = k => all.some(i => i.kind === k), per = all.some(i => i.period);
  const skips = m.pill.skip || all.some(i => i.skipend || i.skippedPeriod), lg = T.legend;
  const legend = [['a', lg.active], has('placebo') && ['p', lg.placebo], has('break') && ['b', lg.break], per && ['dot c', lg.period],
    per && ['dot cp', lg.periodProj], ['mk st', lg.start], skips && ['mk ps', lg.skipEnd], skips && ['dot cs', lg.skipped]];
  return `<section class="card cal-card">
    <div class="card-head cal-head"><h2 class="title-l" tabindex="-1">${T.monthTitle(first)}</h2>
      <div class="row">${away ? `<button class="btn text" data-a="monthToday">${T.todayBtn}</button>` : ''}<button class="icon-btn" data-a="monthPrev" aria-label="${T.prevMonth}">${icon('chevronLeft')}</button><button class="icon-btn" data-a="monthNext" aria-label="${T.nextMonth}">${icon('chevronRight')}</button></div>
    </div>
    <div class="cal${slide ? ' slide-' + slide : ''}">${cells}</div>
    ${dayDetail}
    <div class="legend">${legend.filter(Boolean).map(([c, l]) => `<span><i class="${c}"></i>${l}</span>`).join('')}</div>
  </section>`;
}

// The classes and the spoken description of the calendar cell of day n (the k-th of its month, in column col)
export function dayCell(m, map, n, k, col, daysIn) {
  const C = T.cal, info = map.get(n), cls = ['d'], tip = [T.fmtLong(n)];
  let mark = false;
  if (info) {
    if (info.kind === 'gap') { cls.push('gap'); tip.push(C.noPack); }
    else {
      // one continuous band for the days of the same kind, rounded where the kind, pack, week or month changes
      const prev = map.get(n - 1), next = map.get(n + 1);
      cls.push(info.kind);
      if (col === 0 || k === 0 || info.start || !prev || prev.kind !== info.kind) cls.push('bs');
      if (col === 6 || k === daysIn - 1 || !next || next.kind !== info.kind || next.start) cls.push('be');
      if (info.period) cls.push('period');
      tip.push(info.period ? C.period : C[info.kind](info.n));
      if (info.start) { mark = true; tip.push(C.start); }
      if (info.skipend) { mark = true; cls.push('skipend'); tip.push(C.skipEnd(info.skipend)); }
    }
    if (info.skippedPeriod) { cls.push('skipped'); tip.push(C.skipped); }
    if (info.proj) cls.push('proj');
  }
  if (n === m.t) { cls.push('today'); tip.push(C.today); }
  return { cls, tip, mark };
}
// Details of the tapped day (today by default): the same information the screen reader reads on its cell
export function dayDetailHtml(detail) {
  if (!detail) return `<span class="muted">${T.cal.hint}</span>`;
  const [dHead, ...dInfo] = detail, dText = dInfo.join(', ') || T.cal.noInfo;
  return `<strong>${esc(dHead)}</strong><span>${esc(dText.charAt(0).toUpperCase() + dText.slice(1))}</span>`;
}
function periodsView(m) {
  const up = m.periods.filter(p => p.n >= m.t).slice(0, 6), { last } = m;
  const head = `<div><h2 class="title-m">${T.nextPeriods}</h2>${up.length ? `<p class="body-s muted">${T.ifAllOff(m.proj[0].pause)}</p>` : ''}</div>`;
  if (!up.length) return `<section class="sec">${head}<p class="body-m muted">${T.noPeriods}</p></section>`;
  // The same agenda as Today: when on the left, the date and what is known about it on the right.
  return `<section class="sec">${head}<ul class="list agenda">${up.map(p => {
    const [cls, sub] = p.skipped ? ['skip', T.skippedNoPeriod(p.pause)]
      : p.current ? ['accent', p.tentative ? T.currentTentative(last.a + 1) : last.p === true ? T.currentConfirmed(last.pause) : T.currentPack]
        : ['', ''];
    return agRow(p.n, cls, `<span class="ag-rel">${T.rel(p.n, m.t)}</span>`, T.fmtLong(p.n), sub);
  }).join('')}</ul></section>`;
}

// "N packs since <first start> · K periods skipped" under the History title; skipped = packs with the placebo skipped.
function historySummary(m) {
  return T.histSummary(m.B.length, T.fmtFull(m.B[0].s), m.B.filter(b => b.p === false).length);
}

// How a pack went, as History says it: icon, tone and text. The period is the last placebo or tablet-free day; pills
// without one (progestogen only) just say how the pack went.
function packOutcome(b) {
  const s = d2n(b.start), period = T.fmt(s + b.active + b.off - 1), per = b.period;
  return b.placebo === true ? ['checkCircle', '', per ? T.histTaken(period, b.pause) : T.histDone]
    : b.placebo === false ? ['skipNext', 'tertiary', per ? T.histSkipped(period, b.pause) : T.histDone]
      : ['pill', 'primary', per ? T.histOpen(period) : T.histNow];
}
const manyPills = () => new Set(state.blisters.map(b => b.pill)).size > 1;

// The diary as plain text, newest pack first like History, to paste in a message or a note: the app's name, the pill
// in use, the History summary, the next expected period (for pills that have one), then one line per pack (with its
// pill once the diary has more than one). With `year` ("2025"), only the packs started that year, and the year's
// header from History ("2025 · 13 packs") in place of the summary, for a doctor who wants only the last year.
export function historyText(m, year) {
  const many = manyPills();
  const packs = state.blisters.slice().reverse().filter(b => !year || b.start.slice(0, 4) === year);
  const line = b => [T.fmtFull(d2n(b.start)), many && pillShort(b.pill, b), packOutcome(b)[2]].filter(Boolean).join(' · ');
  // The next expected period, as Today's agenda gives it, for a doctor reading the text before a visit.
  const next = m.periods.find(p => p.n >= m.t && !p.skipped);
  const nextLine = next && `${T.histNextPeriod}: ${T.fmtFull(next.n)}${next.tentative ? ` (${T.ifOff(m.last.pause)})` : ''}`;
  // The day of the next prescription reminder, so the doctor knows when a new prescription is needed.
  const rx = nextRx(state, m), rxLine = rx === undefined ? undefined : `${T.histRx}: ${T.fmtFull(rx)}`;
  return [`${APP_NAME} · ${T.histCopyHead}`, `${T.pill}: ${m.pill.name ? `${m.pill.name} · ${regShort(m.pill)}` : pillName(m.pill.id, m.pill)}`,
    year ? T.histYear(year, packs.length) : historySummary(m), nextLine, rxLine, '', ...packs.map(line)].filter(l => l !== undefined).join('\n');
}

function historyView() {
  const many = manyPills();
  const flags = overlapsOf(state.blisters);   // one pass for every row
  const row = b => {
    const s = d2n(b.start), [ic, tone, how] = packOutcome(b);
    // Packs that start before the active pills of another one are over are flagged, so old typos are easy to spot.
    const o = flags.get(b);
    const sub = many ? `${esc(pillShort(b.pill, b))} · ${how}` : how;   // the pill is named once the diary has more than one
    const warn = o ? `<span class="li-s li-warn">${icon('info')}<span>${T.histOverlap(T.fmt(d2n(o)))}</span></span>` : '';
    // The date and outcome open the pack's first day on the calendar, like the agenda rows; edit and delete stay apart.
    return `<li class="li"><span class="av ${tone}">${icon(ic)}</span>
      <button class="li-go" data-a="calShow" data-n="${s}"><span class="li-h">${T.fmtFull(s)}</span><span class="li-s">${sub}</span>${warn}<span class="sr-only">${T.calShow}</span></button>
      <div class="li-acts"><button class="icon-btn" data-a="edit" data-start="${b.start}" aria-label="${T.editAria(T.fmt(s))}">${icon('edit')}</button>
      <button class="icon-btn quiet" data-a="del" data-start="${b.start}" aria-label="${T.delAria(T.fmt(s))}">${icon('del')}</button></div></li>`;
  };
  // Long histories get a small header per year (newest first), with a button that copies only that year as text; a
  // history within one year stays a plain list.
  const groups = packsByYear(state.blisters);
  const body = groups.length > 1
    ? groups.map(g => `<div class="list-sub-row"><h2 class="list-sub">${T.histYear(g.year, g.packs.length)}</h2>
      <button class="icon-btn" data-a="histCopy" data-year="${g.year}" aria-label="${T.histCopyYear(g.year)}">${icon('contentCopy')}</button></div>
      <ul class="list ruled">${g.packs.map(row).join('')}</ul>`).join('')
    : `<ul class="list ruled">${state.blisters.slice().reverse().map(row).join('')}</ul>`;
  return `<section class="sec"><div class="row"><button class="btn outlined" data-a="histCopy">${icon('contentCopy')}${T.histCopy}</button></div>${body}</section>
    <button class="fab" data-a="addOpen">${icon('add')}<span class="fab-label">${T.add}</span></button>`;
}

function settingsView(m) {
  const item = (ic, tone, head, sub, ctl) => `<li class="li"><span class="av ${tone}">${icon(ic)}</span><div><div class="li-h">${head}</div><div class="li-s">${sub}</div></div>${ctl || ''}</li>`;
  const granted = notif.display === 'granted';
  const rx = nextRx(state, m);
  const lang = state.settings.lang || 'auto';
  const langSel = `<select class="time" id="lang" aria-label="${T.language}">${[['auto', T.langAuto], ['it', 'Italiano'], ['en', 'English']].map(([v, l]) =>
    `<option value="${v}"${v === lang ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
  const p = m.pill, k = state.settings.rxPacks || 2;
  const rxSel = `<select class="time" id="rx-packs" aria-label="${T.rxPacks}">${Array.from({ length: PACKS_PER_RX[1] - PACKS_PER_RX[0] + 1 }, (_, i) => PACKS_PER_RX[0] + i)
    .map(n => `<option value="${n}"${n === k ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
  // Three groups on the paper, one control style per kind: outlined buttons open or change something, filled only for
  // turning notifications on, tonal fields for values.
  const group = (title, rows) => `<section class="sec"><h2 class="title-m">${title}</h2><ul class="list ruled">${rows}</ul></section>`;
  return group(T.groupPill, `
    ${item('pill', '', T.pill, esc(p.name ? `${p.name} · ${regShort(p)}` : pillName(p.id, p)),
      `<div class="li-acts"><button class="btn text" data-a="pillInfo">${T.info}</button><button class="btn outlined" data-a="pillsOpen">${T.change}</button></div>`)}
    ${item('schedule', '', T.time, T.timeSub, `<input type="time" class="time" id="notif-time" value="${esc(state.settings.time)}" aria-label="${T.time}">`)}
    ${!native ? item('notificationsOff', 'neutral', T.notif, T.notifWeb)
      : granted ? item('notifications', '', T.notif, T.notifOn, `<button class="btn outlined" data-a="testNotif">${T.test}</button>`)
        : item('notificationsOff', 'neutral', T.notif, T.notifOff, `<button class="btn filled" data-a="notifOn">${T.enable}</button>`)}
    ${native && granted && notif.exact !== 'granted' && notif.exact !== 'unknown' ? item('alarm', '', T.exact, T.exactSub, `<button class="btn outlined" data-a="exactOn">${T.allow}</button>`) : ''}`)
  + group(T.groupRx, `
    ${item('prescriptions', '', T.rx, T.rxSub(k, T.fmt(rx), T.rel(rx, m.t)), `<button class="btn outlined" data-a="rxShift" aria-label="${T.moveAria}">${T.move}</button>`)}
    ${item('stacks', '', T.rxPacks, T.rxPacksSub, rxSel)}`)
  + group(T.groupApp, `
    ${item('translate', '', T.language, T.langSub, langSel)}
    ${item('backup', '', T.backup, backupSub(m), `<button class="btn outlined" data-a="backupOpen">${T.open}</button>`)}`);
}
// The Backup row: when it was last copied and, if the diary no longer matches that copy, a hint to copy a new one.
// Backups copied before the fingerprint was kept have none, and get no hint.
function backupSub(m) {
  if (!backupDay) return `${T.backupSub} ${T.backupNever}`;
  const n = d2n(backupDay), stale = backupSig && backupSig !== sigOf(state);
  return `${T.backupSub} ${T.backupLast(T.fmtFull(n), T.rel(n, m.t))}${stale ? ` ${T.backupStale}` : ''}`;
}

