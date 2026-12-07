// Logica del blister. Funzioni pure, senza DOM: usate dall'app e dai test.
// Le date sono stringhe "AAAA-MM-GG" oppure numeri di giorno (giorni dal 1970-01-01, UTC).
import { MIGRATED, CUSTOM, PACKS_PER_RX, validCustom, pillOf, packRegimen, findPill, currentPill } from './pills.js';

export const DAY = 864e5;

export const d2n = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY); };
export const n2d = n => new Date(n * DAY).toISOString().slice(0, 10);
export const localToday = (now = new Date()) =>
  now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');

/**
 * Stato salvato: { blisters: [{ start, placebo, pill, active, off, pause, period }], lastNo: "AAAA-MM-GG" | null,
 *   settings: { time: "HH:MM", rx: "AAAA-MM-GG" | null, lang: "auto" | "it" | "en", pill, custom, rxPacks } }
 * Ogni blister ricorda la sua pillola (pill, vedi pills.js) e il suo schema: active compresse attive, poi off giorni
 * di placebo (pause false) o senza compresse (pause true); off 0 = si continua senza pausa. period: in quei giorni è
 * previsto il ciclo, che l'app mette nell'ultimo di quei giorni.
 * placebo: true = placebo (o pausa) fatti, false = saltati (blister nuovo il giorno dopo l'ultima attiva), null = da decidere.
 * settings.pill: la pillola dei prossimi blister; custom: { active, off, pause } della pillola personalizzata;
 * rxPacks: quanti blister copre una ricetta; rx: una data che cade in un blister in cui ricordare la ricetta (vedi rxStarts).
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
const periodDay = b => b.s + b.a + b.o - 1;          // ultimo giorno di placebo o pausa: il ciclo previsto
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
  const next = packRegimen(pill);                  // schema dei prossimi blister
  const day = t - last.s + 1;                       // giorno del blister in corso (1 = prima attiva)
  const len = last.p === false ? last.a : last.a + last.o;
  const nominalNext = last.s + len;                 // quando dovrebbe iniziare il prossimo blister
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
 * Mappa giorno → informazioni per il calendario: day (giorno del blister), n (numero dentro la fase: attiva n,
 * placebo n, pausa n), kind ('active' | 'placebo' | 'break' | 'gap'), start, period, proj, skipend ('placebo' o
 * 'break' sull'ultima attiva di un blister con quei giorni saltati), skippedPeriod.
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

/* ---------- Ricetta dal medico ---------- */
const packsOf = m => [...m.B, ...m.proj];
const perRx = st => (st.settings && st.settings.rxPacks) || 2;
const rxDay = b => b.s + Math.max(0, b.a + b.o - 8);     // una settimana prima della fine del blister

/**
 * Blister (registrati e previsti) in cui ricordare la ricetta: l'ultimo di ogni gruppo di settings.rxPacks blister.
 * Si conta dal blister che contiene settings.rx; senza rx, dal primo registrato (con 2: il secondo, il quarto…).
 */
function rxList(st, m) {
  const P = packsOf(m), rx = st.settings && st.settings.rx, k = perRx(st);
  const a = rx ? P.filter(b => b.s <= d2n(rx)).length - 1 : k - 1;   // rx prima di tutti i blister dà -1: come senza rx
  return P.filter((b, i) => (i - a) % k === 0);
}
export const rxStarts = (st, m) => rxList(st, m).map(b => b.s);

/** Giorno del prossimo promemoria della ricetta (oggi compreso). */
export const nextRx = (st, m) => rxList(st, m).map(rxDay).find(n => n >= m.t);

/** Sposta i promemoria della ricetta al blister accanto: restituisce il nuovo settings.rx. */
export function shiftRx(st, m) {
  const P = packsOf(m), n = nextRx(st, m), b = P[P.findIndex(x => rxDay(x) === n) + 1];
  return n2d(b.s + Math.floor((b.a + b.o) / 2));   // metà del blister: resta dentro lo stesso blister anche se le date previste slittano
}

/* ---------- Notifiche ---------- */
export const KIND = { PLACEBO_Q: 1, PLACEBO_R: 2, BLISTER_Q: 3, PERIOD: 4, SKIPPED: 5, RX: 6 };

/**
 * Elenco dei promemoria da programmare da oggi (t) in avanti, per i prossimi ~3 blister.
 * Ogni voce: { id, n, kind, actionTypeId?, blisterStart, expected?, confirmed?, next?, day?, pause? }; i testi li scrive i18n.js.
 * actionTypeId: 'PLACEBO' o 'BREAK' (pulsanti Placebo/Pausa e Blister nuovo), 'BLISTER' (Sì e No).
 * Va ricalcolato e riprogrammato a ogni modifica dei dati e a ogni apertura dell'app.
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

/** Un blister nuovo che inizia il giorno start, con la pillola scelta nelle impostazioni. */
export function newPack(st, start) {
  const last = (st.blisters || []).reduce((a, b) => (!a || b.start > a.start ? b : a), null);
  return { start, placebo: null, ...packRegimen(currentPill(st.settings || {}, last && packReg(last, st.settings))) };
}

/**
 * Sceglie la pillola dei prossimi blister (CUSTOM: con lo schema custom { active, off, pause }). Con fromCurrent cambia
 * anche il blister in corso, che tiene inizio e risposta e prende il nuovo schema. Restituisce il nuovo stato, oppure
 * null se lo schema personalizzato non è valido.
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
 * Applica la risposta data da un pulsante di notifica (o dalla pagina) e restituisce il nuovo stato.
 * answer: 'placebo' | 'skip' | 'yes' | 'no'. blisterStart: blister a cui si riferisce la domanda. date: giorno della domanda.
 * 'placebo' vale anche per i giorni di pausa. Restituisce null se la domanda non vale più (ad esempio ha già una risposta).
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

/** Controlla un backup importato e lo normalizza. Se non è valido lancia un Error il cui messaggio è una chiave di T.backupErr. */
export function parseBackup(text) {
  let d;
  try { d = JSON.parse(text); } catch (e) { throw new Error('json'); }
  if (!d || !Array.isArray(d.blisters)) throw new Error('list');
  return normalize(d, true).state;
}

/** Normalises the data saved on the phone: packs with a missing, invalid or repeated start date are dropped. */
export function normalizeState(d) { return normalize(d, false); }
