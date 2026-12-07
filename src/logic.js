// Pack logic. Pure functions, no DOM: used by the app and by the tests.
// Dates are "YYYY-MM-DD" strings or day numbers (days since 1970-01-01, UTC).
import { MIGRATED, CUSTOM, PACKS_PER_RX, validCustom, pillOf, packRegimen, findPill, currentPill } from './pills.js';

export const DAY = 864e5;

export const d2n = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY); };
export const n2d = n => new Date(n * DAY).toISOString().slice(0, 10);
export const localToday = (now = new Date()) =>
  now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');

/**
 * Saved state: { blisters: [{ start, placebo, pill, active, off, pause, period }], lastNo: "YYYY-MM-DD" | null,
 *   settings: { time: "HH:MM", rx: "YYYY-MM-DD" | null, lang: "auto" | "it" | "en", pill, custom, rxPacks } }
 * Every pack keeps its pill (pill, see pills.js) and its regimen: active tablets, then off days of placebo
 * (pause false) or without tablets (pause true); off 0 = no break. period: a period is expected in those days, and
 * the app puts it on the last of them.
 * placebo: true = placebo (or break) taken, false = skipped (new pack the day after the last active tablet), null = not answered yet.
 * settings.pill: the pill of the next packs; custom: { active, off, pause } of the custom pill;
 * rxPacks: how many packs a prescription covers; rx: a date inside a pack in which to remind about the prescription (see rxStarts).
 */
const isId = v => typeof v === 'string' && v.length > 0 && v.length < 100;

// The regimen a pack keeps; packs without one (saved before the pill choice, or written by hand in tests) were Yaz.
function packReg(b, settings = {}) {
  const id = isId(b.pill) ? b.pill : MIGRATED, own = validCustom(b);
  return own ? { pill: id, ...own, period: typeof b.period === 'boolean' ? b.period && own.off > 0 : own.off > 0 }
    : packRegimen(pillOf(id, settings));
}
const pack = (b, settings) => {
  const r = packReg(b, settings);
  return { s: d2n(b.start), p: b.placebo === undefined ? null : b.placebo, pill: r.pill, a: r.active, o: r.off, pause: r.pause, per: r.period };
};
const periodDay = b => b.s + b.a + b.o - 1;          // last placebo or tablet-free day: the expected period
// "Placebo or a new pack?" is asked only where the leaflet explains skipping (custom and unlisted pills: when they have days off).
const skippable = b => { const p = findPill(b.pill); return b.o > 0 && (p ? p.skip : true); };
const kindOf = (b, day) => (day <= b.a ? 'active' : b.pause ? 'break' : 'placebo');
const nIn = (b, day) => (day <= b.a ? day : day - b.a);

export function compute(st, t) {
  const settings = st.settings || {};
  const B = (st.blisters || []).map(b => pack(b, settings)).sort((a, b) => a.s - b.s);
  if (!B.length) return null;
  const last = B[B.length - 1];
  const pill = currentPill(settings, { active: last.a, off: last.o, pause: last.pause });
  const next = packRegimen(pill);                  // regimen of the next packs
  const day = t - last.s + 1;                       // day of the current pack (1 = first active tablet)
  const len = last.p === false ? last.a : last.a + last.o;
  const nominalNext = last.s + len;                 // when the next pack should start
  const snoozed = st.lastNo === n2d(t);
  let nextStart = nominalNext;
  if (nominalNext <= t) nextStart = snoozed ? t + 1 : t;
  const proj = [];
  for (let i = 0, s = nextStart; i < 14; i++, s += next.active + next.off) {
    proj.push({ s, p: true, pill: next.pill, a: next.active, o: next.off, pause: next.pause, per: next.period, projected: true });
  }

  let phase;
  if (day <= last.a) phase = { kind: 'active', pill: day };
  else if (day <= last.a + last.o && last.p !== false) phase = { kind: last.pause ? 'break' : 'placebo', pill: day };
  else phase = { kind: 'waiting', late: t - nominalNext };

  let q = null;
  if (last.p === null && skippable(last) && day > last.a && day <= last.a + last.o) q = { type: 'placebo', day };
  else if (day > len) q = snoozed ? { type: 'snoozed' } : { type: 'blister', late: t - nominalNext };

  const periods = [];
  B.forEach(b => { if (b.p === false && b.per) periods.push({ n: periodDay(b), skipped: true, pause: b.pause }); });
  if (last.p !== false && last.per) periods.push({ n: periodDay(last), tentative: last.p === null && skippable(last), current: true });
  proj.forEach(b => { if (b.per) periods.push({ n: periodDay(b), projected: true }); });
  periods.sort((a, b) => a.n - b.n);
  const prev = B.length > 1 ? B[B.length - 2] : null;
  const skipNote = (prev && prev.p === false && prev.per && day <= last.a)
    ? { skipped: periodDay(prev), next: periods.find(p => !p.skipped && p.n > periodDay(prev)) } : null;
  return { B, last, prev, day, len, phase, q, nominalNext, nextStart, proj, periods, skipNote, t, pill, canSkip: skippable(last) };
}

/**
 * Map day → calendar information: day (day of the pack), n (number within the phase: active n, placebo n,
 * break n), kind ('active' | 'placebo' | 'break' | 'gap'), start, period, proj, skipend ('placebo' or 'break' on the
 * last active tablet of a pack whose days off were skipped), skippedPeriod.
 */
export function buildMap(m) {
  const map = new Map();
  m.B.forEach((b, i) => {
    const len = b.p === false ? b.a : b.a + b.o;
    const next = i < m.B.length - 1 ? m.B[i + 1].s : null;
    const end = next !== null ? Math.min(b.s + len, next) : b.s + len;
    for (let d = b.s; d < end; d++) {
      const day = d - b.s + 1;
      map.set(d, { day, n: nIn(b, day), kind: kindOf(b, day), start: day === 1, period: b.per && day === b.a + b.o, proj: d > m.t,
        skipend: b.p === false && day === b.a && (b.pause ? 'break' : 'placebo') });
    }
    const gapEnd = next !== null ? next : m.nextStart;
    for (let d = end; d < gapEnd; d++) map.set(d, { kind: 'gap', late: d - end + 1, proj: d > m.t });
  });
  m.proj.forEach(b => {
    for (let d = b.s; d < b.s + b.a + b.o; d++) {
      const day = d - b.s + 1;
      map.set(d, { day, n: nIn(b, day), kind: kindOf(b, day), start: day === 1, period: b.per && day === b.a + b.o, proj: true });
    }
  });
  // After the projected packs, so a skipped period on the expected next pack keeps its marker.
  m.B.forEach(b => {
    if (b.p !== false || !b.per) return;
    const n = periodDay(b), info = map.get(n) || { kind: 'gap', proj: n > m.t };
    map.set(n, { ...info, skippedPeriod: true });
  });
  return map;
}

/* ---------- Doctor's prescription ---------- */
const packsOf = m => [...m.B, ...m.proj];
const perRx = st => (st.settings && st.settings.rxPacks) || 2;
const rxDay = b => b.s + Math.max(0, b.a + b.o - 8);     // a week before the end of the pack

/**
 * Packs (recorded and projected) in which to remind about the prescription: the last of every group of settings.rxPacks
 * packs. Counting starts from the pack that contains settings.rx; without rx, from the first recorded one (with 2: the
 * second, the fourth…).
 */
function rxList(st, m) {
  const P = packsOf(m), rx = st.settings && st.settings.rx, k = perRx(st);
  const a = rx ? P.filter(b => b.s <= d2n(rx)).length - 1 : k - 1;   // rx before every pack gives -1: the same as no rx
  return P.filter((b, i) => (i - a) % k === 0);
}
export const rxStarts = (st, m) => rxList(st, m).map(b => b.s);

/** Day of the next prescription reminder (today included). */
export const nextRx = (st, m) => rxList(st, m).map(rxDay).find(n => n >= m.t);

/** Moves the prescription reminders to the neighbouring pack: returns the new settings.rx. */
export function shiftRx(st, m) {
  const P = packsOf(m), n = nextRx(st, m), b = P[P.findIndex(x => rxDay(x) === n) + 1];
  return n2d(b.s + Math.floor((b.a + b.o) / 2));   // middle of the pack: it stays in the same pack even if the expected dates shift
}

/* ---------- Notifications ---------- */
export const KIND = { PLACEBO_Q: 1, PLACEBO_R: 2, BLISTER_Q: 3, PERIOD: 4, SKIPPED: 5, RX: 6 };

/**
 * The reminders to schedule from today (t) onwards, for the next ~3 packs.
 * Each entry: { id, n, kind, actionTypeId?, blisterStart, expected?, confirmed?, next?, day?, pause? }; i18n.js writes the texts.
 * actionTypeId: 'PLACEBO' or 'BREAK' (Placebo/Break and New pack buttons), 'BLISTER' (Yes and No).
 * Compute and schedule it again after every change to the data and every time the app opens.
 */
export function planNotifications(st, t, horizon = 100) {
  const m = compute(st, t);
  if (!m) return [];
  const out = new Map();
  const add = (n, kind, blisterStart, data = {}) => {
    if (n < t || n > t + horizon) return;
    const id = kind * 100000 + n;
    const actionTypeId = kind === KIND.BLISTER_Q ? 'BLISTER' : kind === KIND.PLACEBO_Q || kind === KIND.PLACEBO_R ? (data.pause ? 'BREAK' : 'PLACEBO') : undefined;
    if (!out.has(id)) out.set(id, { id, n, kind, actionTypeId, blisterStart: n2d(blisterStart), ...data });
  };
  // The question on the day after the last active tablet, asked again on the next days off (two at most).
  const placeboSeq = b => {
    if (!skippable(b)) return;
    const data = { day: b.a + 1, pause: b.pause };
    add(b.s + b.a, KIND.PLACEBO_Q, b.s, data);
    for (let k = 1; k < Math.min(3, b.o); k++) add(b.s + b.a + k, KIND.PLACEBO_R, b.s, data);
  };
  const blisterSeq = (from, prevStart, expected) => {
    for (let k = 0; k < 4; k++) add(from + k, KIND.BLISTER_Q, prevStart, { expected: from + k > expected ? expected : null });
  };

  const { last } = m;
  if (last.p === null) placeboSeq(last);
  if (last.p !== false && last.per) add(periodDay(last), KIND.PERIOD, last.s, { confirmed: last.p === true || !skippable(last), pause: last.pause });
  // Also when the placebo of the latest pack was skipped: the new pack is then expected the day after its last active tablet.
  blisterSeq(m.nextStart, last.s, m.nominalNext);
  if (m.prev && m.prev.p === false && m.prev.per) add(periodDay(m.prev), KIND.SKIPPED, m.prev.s, { next: last.per ? periodDay(last) : null, pause: m.prev.pause });
  m.proj.slice(0, 3).forEach(b => {
    placeboSeq(b);
    if (b.per) add(periodDay(b), KIND.PERIOD, b.s, { confirmed: !skippable(b), pause: b.pause });
    blisterSeq(b.s + b.a + b.o, b.s, b.s + b.a + b.o);
  });
  rxList(st, m).forEach(b => add(rxDay(b), KIND.RX, b.s));
  return [...out.values()].sort((a, b) => a.n - b.n || a.kind - b.kind);
}

/** A new pack starting on the day start, with the pill chosen in the settings. */
export function newPack(st, start) {
  const last = (st.blisters || []).reduce((a, b) => (!a || b.start > a.start ? b : a), null);
  return { start, placebo: null, ...packRegimen(currentPill(st.settings || {}, last && packReg(last, st.settings))) };
}

/**
 * Chooses the pill of the next packs (CUSTOM: with the custom regimen { active, off, pause }). With fromCurrent the
 * current pack changes too: it keeps its start and answer and takes the new regimen. Returns the new state, or null if
 * the custom regimen is not valid.
 */
export function choosePill(st, id, custom, fromCurrent) {
  const s = structuredCloneSafe(st);
  s.settings = { ...s.settings, pill: id };
  if (id === CUSTOM) { s.settings.custom = validCustom(custom); if (!s.settings.custom) return null; }
  const last = (s.blisters || []).reduce((a, b) => (!a || b.start > a.start ? b : a), null);
  if (fromCurrent && last) Object.assign(last, packRegimen(pillOf(id, s.settings)));
  return s;
}

/**
 * Applies the answer given from a notification button (or from the page) and returns the new state.
 * answer: 'placebo' | 'skip' | 'yes' | 'no'. blisterStart: the pack the question is about. date: the day of the question.
 * 'placebo' also stands for tablet-free days. Returns null if the question no longer applies (for example it was already answered).
 */
export function applyAnswer(st, answer, blisterStart, date) {
  const s = structuredCloneSafe(st);
  s.blisters.sort((a, b) => (a.start < b.start ? -1 : 1));
  const last = s.blisters[s.blisters.length - 1];
  if (!last || last.start !== blisterStart) return null;
  const ls = d2n(last.start), { active: a, off: o } = packReg(last, s.settings);
  if (answer === 'placebo') { if (last.placebo !== null || !o) return null; last.placebo = true; }
  else if (answer === 'skip') {
    if (last.placebo !== null || !o) return null;
    last.placebo = false; s.blisters.push(newPack(s, n2d(ls + a))); s.lastNo = null;
  } else if (answer === 'yes') {
    const n = d2n(date);
    if (n < ls + a) return null;
    last.placebo = (n - ls === a && o > 0) ? false : (last.placebo === null ? true : last.placebo);
    s.blisters.push(newPack(s, date)); s.lastNo = null;
  } else if (answer === 'no') { s.lastNo = date; }
  else return null;
  return s;
}

function structuredCloneSafe(o) { return JSON.parse(JSON.stringify(o)); }

// A "YYYY-MM-DD" string that is a real calendar day (2026-02-30 is not).
const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && n2d(d2n(v)) === v;
const isTime = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

// Shared normalisation of saved or imported data. With strict, a bad pack throws; otherwise it is dropped and counted.
// Data saved before the pill choice existed has no pill anywhere: it was all Yaz (24 + 4), so it becomes MIGRATED.
// Without packs and without a pill the choice is still to be made on the first screen: the pill stays null.
function normalize(d, strict) {
  const s = (d && d.settings) || {};
  const blisters = [], seen = new Set();
  let dropped = 0;
  for (const b of (d && Array.isArray(d.blisters)) ? d.blisters : []) {
    if (!b || !isDate(b.start) || seen.has(b.start)) {
      if (strict) throw new Error(b && isDate(b.start) ? 'dup' : 'date');
      dropped++; continue;
    }
    seen.add(b.start);
    blisters.push({ start: b.start, placebo: b.placebo === true ? true : b.placebo === false ? false : null, ...packReg(b, s) });
  }
  blisters.sort((a, b) => (a.start < b.start ? -1 : 1));
  const settings = { time: isTime(s.time) ? s.time : '09:00', rx: isDate(s.rx) ? s.rx : null, lang: s.lang === 'it' || s.lang === 'en' ? s.lang : 'auto',
    pill: isId(s.pill) ? s.pill : blisters.length ? MIGRATED : null, custom: validCustom(s.custom),
    rxPacks: Number.isInteger(s.rxPacks) && s.rxPacks >= PACKS_PER_RX[0] && s.rxPacks <= PACKS_PER_RX[1] ? s.rxPacks : 2 };
  return { state: { blisters, lastNo: d && isDate(d.lastNo) ? d.lastNo : null, settings }, dropped };
}

/** Checks an imported backup and normalises it. If it is not valid it throws an Error whose message is a key of T.backupErr. */
export function parseBackup(text) {
  let d;
  try { d = JSON.parse(text); } catch (e) { throw new Error('json'); }
  if (!d || !Array.isArray(d.blisters)) throw new Error('list');
  return normalize(d, true).state;
}

/** Normalises the data saved on the phone: packs with a missing, invalid or repeated start date are dropped. */
export function normalizeState(d) { return normalize(d, false); }
