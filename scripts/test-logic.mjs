// Tests of the pack calculations: node scripts/test-logic.mjs (or npm test)
import assert from 'node:assert/strict';
import { d2n, n2d, compute, buildMap, planNotifications, applyAnswer, parseBackup, normalizeState, KIND, nextRx, shiftRx, rxStarts, choosePill } from '../src/logic.js';
import { strings, pickLang } from '../src/i18n.js';
import { catalogSource } from './catalog-format.mjs';
import { overlappingPack, overlapsOf, overlapCount, newestOverlapping, packsByYear, isTimeOfDay } from '../src/checks.js';
import { packWindow, FULL_PACK_MAX } from '../src/packview.js';
import { reminderList, syncReminders, registerTexts, readPermissions, CHANNEL, LOOK } from '../src/reminders.js';
import { loadStored, loadBackupDay, loadBackupSig, backupSig, STORE_KEY, UNREADABLE_KEY, BACKUP_DAY_KEY, BACKUP_SIG_KEY } from '../src/store.js';
import { PRODUCTS, GENERIC, MIGRATED, CUSTOM, LIMITS, findPill, pillOf, packRegimen, validCustom, currentPill } from '../src/pills.js';

const YAZ = { pill: MIGRATED, active: 24, off: 4, pause: false, period: true };   // what a pack saved before the pill choice becomes
const SET = { time: '09:00', rx: null, lang: 'auto', pill: MIGRATED, custom: null, rxPacks: 2 };

const at = (st, day) => compute(st, d2n(day));
const base = { blisters: [{ start: '2026-10-12', placebo: null }], lastNo: null, settings: { time: '09:00' } };

// Current pack: day 21, period expected on 8 November (day 28), next pack on the 9th.
let m = at(base, '2026-11-01');
assert.equal(m.day, 21);
assert.equal(n2d(m.periods[0].n), '2026-11-08');
assert.equal(n2d(m.nextStart), '2026-11-09');
assert.equal(m.q, null);

// Day 25: the placebo or new pack question.
assert.deepEqual(at(base, '2026-11-05').q, { type: 'placebo', day: 25 });

// Day 29: the new pack question; "No" puts it off until tomorrow.
assert.equal(at(base, '2026-11-09').q.type, 'blister');
assert.equal(at({ ...base, lastNo: '2026-11-09' }, '2026-11-09').q.type, 'snoozed');
assert.equal(n2d(at({ ...base, lastNo: '2026-11-09' }, '2026-11-09').nextStart), '2026-11-10');

// Placebo skipped: the new pack starts on day 25 and the 8 November period is skipped.
const skipped = applyAnswer(base, 'skip', '2026-10-12', '2026-11-05');
assert.deepEqual(skipped.blisters.map(b => [b.start, b.placebo]), [['2026-10-12', false], ['2026-11-05', null]]);
m = at(skipped, '2026-11-05');
assert.equal(m.day, 1);
assert.equal(n2d(m.skipNote.skipped), '2026-11-08');
assert.equal(n2d(m.skipNote.next.n), '2026-12-02');
assert.ok(buildMap(m).get(d2n('2026-11-08')).skippedPeriod);
assert.ok(m.periods.find(p => p.skipped && n2d(p.n) === '2026-11-08'));

// An answer already given is not applied twice.
assert.equal(applyAnswer(skipped, 'placebo', '2026-10-12', '2026-11-05'), null);

// New pack confirmed with "Yes" on day 29.
const placebo = applyAnswer(base, 'placebo', '2026-10-12', '2026-11-05');
const next = applyAnswer(placebo, 'yes', '2026-10-12', '2026-11-09');
assert.deepEqual(next.blisters.map(b => [b.start, b.placebo]), [['2026-10-12', true], ['2026-11-09', null]]);

// Reminders: the day 25 question, the period day, the new pack question; a skipped period gets its own notice.
let plan = planNotifications(base, d2n('2026-11-01'));
const has = (p, kind, day) => p.some(x => x.kind === kind && n2d(x.n) === day);
assert.ok(has(plan, KIND.PLACEBO_Q, '2026-11-05'));
assert.ok(has(plan, KIND.PERIOD, '2026-11-08'));
assert.ok(has(plan, KIND.BLISTER_Q, '2026-11-09'));
assert.ok(has(plan, KIND.PLACEBO_Q, '2026-12-03'));
plan = planNotifications(skipped, d2n('2026-11-05'));
assert.ok(has(plan, KIND.SKIPPED, '2026-11-08'));
assert.ok(!has(plan, KIND.PERIOD, '2026-11-08'));
assert.ok(has(plan, KIND.PLACEBO_Q, '2026-11-29'));
assert.equal(new Set(plan.map(p => p.id)).size, plan.length);

// Prescription: a reminder on day 21 of every other pack; "Move" takes it to the next pack and back.
m = at(base, '2026-11-01');
plan = planNotifications(base, m.t);
assert.ok(has(plan, KIND.RX, '2026-11-29'));          // second pack, started on 9 November
assert.ok(!has(plan, KIND.RX, '2026-12-27'));         // third pack: none
assert.equal(n2d(nextRx(base, m)), '2026-11-29');
const moved = { ...base, settings: { time: '09:00', rx: shiftRx(base, m) } };
assert.equal(n2d(nextRx(moved, m)), '2026-11-01');    // first pack: today is day 21
assert.ok(has(planNotifications(moved, m.t), KIND.RX, '2026-12-27'));
assert.equal(n2d(nextRx({ ...base, settings: { time: '09:00', rx: shiftRx(moved, m) } }, m)), '2026-11-29');

// Prescription edge cases.
// An rx date before the first pack counts like no rx at all: reminders on the 2nd, 4th... pack.
const early = { ...base, settings: { time: '09:00', rx: '2026-01-01' } };
assert.deepEqual(rxStarts(early, m), rxStarts(base, m));
assert.equal(n2d(nextRx(early, m)), '2026-11-29');
// An rx date on a pack's first day belongs to that pack, the day before belongs to the previous one.
assert.equal(n2d(nextRx({ ...base, settings: { time: '09:00', rx: '2026-11-09' } }, m)), '2026-11-29');
assert.equal(n2d(nextRx({ ...base, settings: { time: '09:00', rx: '2026-11-08' } }, m)), '2026-11-01');
// "Move" across a skipped placebo: the 24-day pack counts as one pack, and two moves come back to the start.
let ms = at(skipped, '2026-11-05');
assert.equal(n2d(nextRx(skipped, ms)), '2026-11-25');                 // pack started on 5 Nov (the 2nd)
const rx1 = { ...skipped, settings: { time: '09:00', rx: shiftRx(skipped, ms) } };
assert.equal(n2d(nextRx(rx1, ms)), '2026-12-23');                     // next pack, started on 3 Dec
assert.ok(rxStarts(rx1, ms).includes(d2n('2026-10-12')));             // same parity as the skipped pack
const rx2 = { ...skipped, settings: { time: '09:00', rx: shiftRx(rx1, ms) } };
assert.equal(n2d(nextRx(rx2, ms)), '2026-11-25');
// A moved reminder stays on the same pack when the pack before it starts a few days late.
const rx3 = { ...base, settings: { time: '09:00', rx: shiftRx(base, m) } };     // 1st and 3rd pack (7 Dec)
assert.deepEqual(rxStarts(rx3, m).slice(0, 2).map(n2d), ['2026-10-12', '2026-12-07']);
const late = { ...rx3, blisters: [{ start: '2026-10-12', placebo: true }, { start: '2026-11-12', placebo: null }] };
ms = at(late, '2026-11-12');
assert.equal(n2d(nextRx(late, ms)), '2026-12-30');                    // third pack, now starting on 10 Dec
assert.ok(has(planNotifications(late, ms.t), KIND.RX, '2026-12-30'));
assert.ok(!has(planNotifications(late, ms.t), KIND.RX, '2026-12-02'));   // not on the late 2nd pack

// Calendar map: a late pack leaves "gap" days counted from the day after day 28; a pack recorded early cuts the
// previous one short; a skipped placebo marks day 24 as the end of that pack.
const taken = { ...base, blisters: [{ start: '2026-10-12', placebo: true }] };
const day = (map, s) => map.get(d2n(s));
let map = buildMap(at(taken, '2026-11-11'));                 // no new pack yet, two days late
assert.ok(day(map, '2026-11-08').period);
assert.deepEqual(day(map, '2026-11-09'), { kind: 'gap', late: 1, proj: false });
assert.deepEqual(day(map, '2026-11-10'), { kind: 'gap', late: 2, proj: false });
assert.ok(day(map, '2026-11-11').start && day(map, '2026-11-11').proj);   // expected today
map = buildMap(at({ ...taken, lastNo: '2026-11-11' }, '2026-11-11'));      // "No" today: expected tomorrow
assert.deepEqual(day(map, '2026-11-11'), { kind: 'gap', late: 3, proj: false });
assert.ok(day(map, '2026-11-12').start);
map = buildMap(at({ ...taken, blisters: [...taken.blisters, { start: '2026-11-11', placebo: null }] }, '2026-11-20'));
assert.equal(day(map, '2026-11-10').late, 2);
assert.deepEqual([day(map, '2026-11-11').day, day(map, '2026-11-11').start, day(map, '2026-11-11').proj], [1, true, false]);
map = buildMap(at({ ...taken, blisters: [...taken.blisters, { start: '2026-11-01', placebo: null }] }, '2026-11-05'));
assert.equal(day(map, '2026-10-31').day, 20);
assert.equal(day(map, '2026-11-01').day, 1);
map = buildMap(at(skipped, '2026-11-05'));
assert.ok(day(map, '2026-11-04').skipend);
assert.equal(day(map, '2026-11-04').day, 24);
assert.equal(day(map, '2026-11-05').day, 1);
// Skipped placebo followed by a late pack: gap days are counted from the day after day 24, and the skipped period
// marker sits on its gap day without losing the gap information.
const skipLate = { ...base, blisters: [{ start: '2026-10-12', placebo: false }, { start: '2026-11-10', placebo: null }] };
map = buildMap(at(skipLate, '2026-11-20'));
assert.ok(day(map, '2026-11-04').skipend);
assert.deepEqual(day(map, '2026-11-05'), { kind: 'gap', late: 1, proj: false });
assert.deepEqual(day(map, '2026-11-08'), { kind: 'gap', late: 4, proj: false, skippedPeriod: true });
assert.deepEqual(day(map, '2026-11-09'), { kind: 'gap', late: 5, proj: false });
assert.deepEqual([day(map, '2026-11-10').day, day(map, '2026-11-10').start], [1, true]);
// The latest pack recorded with a skipped placebo and no newer pack yet: the skipped period is still marked when it
// falls on the expected (projected) next pack, as it is once that pack is recorded.
const skipLast = { ...base, blisters: [{ start: '2026-10-12', placebo: false }] };
m = at(skipLast, '2026-11-01');
assert.ok(m.periods.some(p => p.skipped && n2d(p.n) === '2026-11-08'));
map = buildMap(m);
assert.ok(day(map, '2026-11-04').skipend);
assert.ok(day(map, '2026-11-05').start && day(map, '2026-11-05').proj);
assert.deepEqual(day(map, '2026-11-08'), { day: 4, n: 4, kind: 'active', start: false, period: false, proj: true, skippedPeriod: true });
assert.ok(!day(map, '2026-12-02').skippedPeriod && day(map, '2026-12-02').period);
map = buildMap(at({ ...skipLast, blisters: [...skipLast.blisters, { start: '2026-11-05', placebo: null }] }, '2026-11-05'));
assert.ok(day(map, '2026-11-08').skippedPeriod);
map = buildMap(at(skipLast, '2026-11-10'));                   // five days late, no new pack yet
assert.deepEqual(day(map, '2026-11-08'), { kind: 'gap', late: 4, proj: false, skippedPeriod: true });
assert.ok(day(map, '2026-11-10').start && day(map, '2026-11-10').proj);

// Reminders for that same state: no period reminder for the skipped pack, and the new-pack question is asked from
// day 25 (as on the Today screen), moves to tomorrow after "No", and then follows the projected packs.
const skipQ = (st, today) => planNotifications(st, d2n(today)).filter(p => p.kind === KIND.BLISTER_Q && p.blisterStart === '2026-10-12')
  .map(p => [n2d(p.n), p.expected === null ? null : n2d(p.expected)]);
plan = planNotifications(skipLast, d2n('2026-11-01'));
assert.ok(!has(plan, KIND.PERIOD, '2026-11-08') && !has(plan, KIND.PLACEBO_Q, '2026-11-05'));
assert.deepEqual(skipQ(skipLast, '2026-11-01'), [['2026-11-05', null], ['2026-11-06', '2026-11-05'], ['2026-11-07', '2026-11-05'], ['2026-11-08', '2026-11-05']]);
assert.deepEqual(skipQ({ ...skipLast, lastNo: '2026-11-05' }, '2026-11-05').map(x => x[0]), ['2026-11-06', '2026-11-07', '2026-11-08', '2026-11-09']);
assert.ok(has(plan, KIND.PLACEBO_Q, '2026-11-29') && has(plan, KIND.PERIOD, '2026-12-02') && has(plan, KIND.BLISTER_Q, '2026-12-03'));
assert.equal(new Set(plan.map(p => p.id)).size, plan.length);

// Reminders stay between today and the horizon; after "No" the new-pack question moves from today to tomorrow
// and keeps pointing at the original expected day.
plan = planNotifications(taken, d2n('2026-11-01'), 10);
assert.ok(plan.length && plan.every(p => p.n >= d2n('2026-11-01') && p.n <= d2n('2026-11-11')));
assert.ok(!has(plan, KIND.RX, '2026-11-29'));
plan = planNotifications(taken, d2n('2026-11-01'));
assert.ok(plan.every(p => p.n >= d2n('2026-11-01') && p.n <= d2n('2026-11-01') + 100));
plan = planNotifications(taken, d2n('2026-11-10'));                  // day 28 (period) is already past
assert.ok(!has(plan, KIND.PERIOD, '2026-11-08') && plan.every(p => p.n >= d2n('2026-11-10')));
const packQ = st => planNotifications(st, d2n('2026-11-09')).filter(p => p.kind === KIND.BLISTER_Q && p.blisterStart === '2026-10-12')
  .map(p => [n2d(p.n), p.expected === null ? null : n2d(p.expected)]);
assert.deepEqual(packQ(taken), [['2026-11-09', null], ['2026-11-10', '2026-11-09'], ['2026-11-11', '2026-11-09'], ['2026-11-12', '2026-11-09']]);
assert.deepEqual(packQ({ ...taken, lastNo: '2026-11-09' }).map(x => x[0]), ['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13']);

// Answers: a new pack on day 25 means the placebo was skipped; answers for another pack, before day 25 or unknown are
// ignored; "No" only remembers the day; the input state is never changed.
const frozen = JSON.stringify(base);
assert.deepEqual(applyAnswer(base, 'yes', '2026-10-12', '2026-11-05').blisters.map(b => [b.start, b.placebo]),
  [['2026-10-12', false], ['2026-11-05', null]]);
assert.equal(applyAnswer(base, 'yes', '2026-10-12', '2026-11-04'), null);
assert.equal(applyAnswer(base, 'placebo', '2026-09-14', '2026-11-05'), null);
assert.equal(applyAnswer(base, 'maybe', '2026-10-12', '2026-11-05'), null);
assert.deepEqual(applyAnswer(base, 'no', '2026-10-12', '2026-11-09'), { ...base, lastNo: '2026-11-09' });
assert.equal(applyAnswer(placebo, 'skip', '2026-10-12', '2026-11-05'), null);
assert.equal(applyAnswer({ ...base, blisters: [] }, 'yes', '2026-10-12', '2026-11-09'), null);
assert.equal(JSON.stringify(base), frozen);

// Backup.
assert.deepEqual(parseBackup(JSON.stringify(skipped)).blisters, skipped.blisters.map(b => ({ ...b, ...YAZ })));
assert.equal(parseBackup(JSON.stringify(moved)).settings.rx, moved.settings.rx);
assert.throws(() => parseBackup('{}'), { message: 'list' });
assert.throws(() => parseBackup('{"blisters":[{"start":"2026-02-30"}]}'), { message: 'date' });   // not a real day
assert.throws(() => parseBackup('{"blisters":[{"start":"2026-10-12"},{"start":"2026-10-12"}]}'), { message: 'dup' });
assert.equal(parseBackup('{"blisters":[],"settings":{"time":"25:00","lang":"fr"}}').settings.time, '09:00');

// Saved data read on startup: broken entries are dropped instead of breaking the calendar, the rest is kept.
let loaded = normalizeState({ blisters: [{ start: '2026-10-12', placebo: true }, null, { start: 'abc' }, { start: '2026-11-09' },
  { start: '2026-11-09', placebo: true }, { placebo: false }], lastNo: 'yesterday', settings: { time: '7:5', rx: '2026-11-29', lang: 'en' } });
assert.deepEqual(loaded.state.blisters, [{ start: '2026-10-12', placebo: true, ...YAZ }, { start: '2026-11-09', placebo: null, ...YAZ }]);
assert.equal(loaded.dropped, 4);
assert.deepEqual(loaded.state.settings, { ...SET, rx: '2026-11-29', lang: 'en' });
assert.equal(loaded.state.lastNo, null);
assert.ok(compute(loaded.state, d2n('2026-11-10')));
loaded = normalizeState(skipped);
assert.deepEqual(loaded, { state: { ...skipped, blisters: skipped.blisters.map(b => ({ ...b, ...YAZ })), settings: SET }, dropped: 0 });
// An empty diary has no pill yet (chosen on the first screen); a diary with packs and no pill was Yaz.
assert.deepEqual(normalizeState(null), { state: { blisters: [], lastNo: null, settings: { ...SET, pill: null } }, dropped: 0 });
assert.equal(normalizeState({ blisters: [], settings: { pill: 'cerazette/28' } }).state.settings.pill, 'cerazette/28');

// Pill catalog: every entry has a usable regimen and a unique id; Yaz (the pill of migrated data) is there as checked on
// its leaflet; a product's link is an AIFA leaflet.
const ids = new Set();
for (const p of [...PRODUCTS, ...GENERIC]) {
  assert.ok(!ids.has(p.id), p.id); ids.add(p.id);
  assert.ok(Number.isInteger(p.active) && p.active >= 1 && p.active <= LIMITS.active[1], p.id);
  assert.ok(Number.isInteger(p.off) && p.off >= 0 && p.off <= LIMITS.off[1], p.id);
  assert.ok(['combined', 'pop'].includes(p.type) && ['withdrawal', 'day26', 'irregular'].includes(p.bleed), p.id);
  assert.ok(p.window === null || [12, 24].includes(p.window), p.id);
  assert.ok(!p.skip || (p.off > 0 && p.type === 'combined' && !p.multi), p.id);   // skipping only for monophasic combined pills
}
for (const p of PRODUCTS) assert.ok(p.name && p.ingredients.length && /^https:\/\/api\.aifa\.gov\.it\/.+ts=FI$/.test(p.fi), p.id);
assert.ok(PRODUCTS.length > 50);
assert.deepEqual(packRegimen(findPill(MIGRATED)), YAZ);
assert.deepEqual([findPill(MIGRATED).name, findPill(MIGRATED).window, findPill(MIGRATED).skip], ['Yaz', 24, true]);
assert.deepEqual(packRegimen(findPill('cerazette/28')), { pill: 'cerazette/28', active: 28, off: 0, pause: false, period: false });
assert.equal(packRegimen(findPill('slinda/24-4')).period, false);                 // progestogen only: irregular bleeding
assert.deepEqual(packRegimen(findPill('loette/21-7-break')).pause, true);
assert.equal(findPill('klaira/26-2').skip, false);                                // multiphasic: no skipping
// Custom regimen: whole numbers within the limits; no tablet-free days means no pause.
assert.deepEqual(validCustom({ active: 21, off: 7, pause: true }), { active: 21, off: 7, pause: true });
assert.deepEqual(validCustom({ active: 28, off: 0, pause: true }), { active: 28, off: 0, pause: false });
for (const bad of [null, {}, { active: 0, off: 4, pause: false }, { active: 6, off: 1, pause: false }, { active: 85, off: 0, pause: false }, { active: 21, off: 8, pause: true },
  { active: 21.5, off: 7, pause: true }, { active: 21, off: 7 }, { active: '21', off: 7, pause: true }]) assert.equal(validCustom(bad), null);
assert.deepEqual(packRegimen(pillOf(CUSTOM, { custom: { active: 21, off: 7, pause: true } })),
  { pill: CUSTOM, active: 21, off: 7, pause: true, period: true });
assert.equal(pillOf(CUSTOM, { custom: null }).id, MIGRATED);                      // custom chosen but never filled in
assert.equal(pillOf('gone/21-7-break', {}, { active: 21, off: 7, pause: true }).active, 21);   // no longer listed: keeps the last pack
assert.equal(currentPill({ pill: null }).id, MIGRATED);
assert.equal(currentPill({ pill: 'loette/21-7-break' }).id, 'loette/21-7-break');

// Migration and mixed histories: packs keep their own pill and regimen; packs saved without one were Yaz.
const mixed = normalizeState({ blisters: [
  { start: '2026-08-17', placebo: true },                                                             // saved by the old app
  { start: '2026-09-14', placebo: true, pill: 'loette/21-7-break' },                                  // id only: from the catalog
  { start: '2026-10-12', placebo: null, pill: CUSTOM, active: 26, off: 2, pause: false, period: true },
  { start: '2026-11-09', placebo: null, pill: 'gone/x', active: 0, off: 4, pause: false },             // bad numbers, unknown id
], settings: { pill: CUSTOM, custom: { active: 26, off: 2, pause: false }, rxPacks: 3 } }).state;
assert.deepEqual(mixed.blisters.map(b => [b.pill, b.active, b.off, b.pause, b.period]), [
  [MIGRATED, 24, 4, false, true], ['loette/21-7-break', 21, 7, true, true], [CUSTOM, 26, 2, false, true], [MIGRATED, 24, 4, false, true]]);
assert.deepEqual([mixed.settings.pill, mixed.settings.custom, mixed.settings.rxPacks], [CUSTOM, { active: 26, off: 2, pause: false }, 3]);
assert.equal(normalizeState({ blisters: [], settings: { rxPacks: 9, custom: { active: 0 } } }).state.settings.rxPacks, 2);
// A backup made by the old app imports as Yaz, with its settings kept.
const oldBackup = parseBackup('{"blisters":[{"start":"2026-10-12","placebo":true},{"start":"2026-11-09","placebo":null}],"lastNo":null,"settings":{"time":"08:30","rx":"2026-11-20","lang":"it"}}');
assert.deepEqual(oldBackup.blisters.map(b => b.pill), [MIGRATED, MIGRATED]);
assert.deepEqual(oldBackup.settings, { ...SET, time: '08:30', rx: '2026-11-20', lang: 'it' });
// A backup made by this version comes back the same.
assert.deepEqual(parseBackup(JSON.stringify(mixed)), mixed);

// ---------- Every regimen: days, phases, questions, periods, reminders, answers (one pack started on 12 Oct) ----------
const one = (pill, extra = {}) => ({ blisters: [{ start: '2026-10-12', placebo: null, ...packRegimen(findPill(pill) || pillOf(pill, extra)) }],
  lastNo: null, settings: { ...SET, pill, ...extra } });
const kinds = (st, from, to) => { const mp = buildMap(at(st, from)); return Array.from({ length: d2n(to) - d2n(from) + 1 }, (_, i) => mp.get(d2n(from) + i).kind); };
const notifPlan = st => planNotifications(st, d2n('2026-11-01'));
const notif = (st, today) => planNotifications(st, d2n(today)).map(p => [n2d(p.n), p.kind, p.actionTypeId || '', p.day || '', p.pause === undefined ? '' : p.pause]);

// 21 + 7 tablet-free days (Yasmin): tablet-free days from day 22, question on day 22 with "Break", period on day 28.
const yasmin = one('yasmin/21-7-break');
m = at(yasmin, '2026-11-01');
assert.deepEqual([m.day, m.phase.kind, m.q, n2d(m.periods[0].n), n2d(m.nextStart)], [21, 'active', null, '2026-11-08', '2026-11-09']);
m = at(yasmin, '2026-11-02');
assert.deepEqual([m.phase.kind, m.q], ['break', { type: 'placebo', day: 22 }]);
assert.deepEqual(kinds(yasmin, '2026-11-01', '2026-11-09'), ['active', 'break', 'break', 'break', 'break', 'break', 'break', 'break', 'active']);
assert.ok(buildMap(m).get(d2n('2026-11-08')).period);
plan = notif(yasmin, '2026-11-01');
assert.deepEqual(plan.filter(p => p[1] <= KIND.PLACEBO_R && p[0] < '2026-11-20'),
  [['2026-11-02', KIND.PLACEBO_Q, 'BREAK', 22, true], ['2026-11-03', KIND.PLACEBO_R, 'BREAK', 22, true], ['2026-11-04', KIND.PLACEBO_R, 'BREAK', 22, true]]);
assert.ok(plan.some(p => p[0] === '2026-11-08' && p[1] === KIND.PERIOD) && plan.some(p => p[0] === '2026-11-09' && p[1] === KIND.BLISTER_Q));
assert.ok(plan.some(p => p[0] === '2026-11-29' && p[1] === KIND.RX));                  // day 21 of the 2nd pack
let ans = applyAnswer(yasmin, 'skip', '2026-10-12', '2026-11-02');                       // skip the break: new pack on day 22
assert.deepEqual(ans.blisters.map(b => [b.start, b.placebo, b.pill]), [['2026-10-12', false, 'yasmin/21-7-break'], ['2026-11-02', null, 'yasmin/21-7-break']]);
assert.deepEqual([n2d(at(ans, '2026-11-02').skipNote.skipped), at(ans, '2026-11-02').day], ['2026-11-08', 1]);
assert.equal(applyAnswer(yasmin, 'yes', '2026-10-12', '2026-11-02').blisters[0].placebo, false);   // new pack the day after the 21st
assert.equal(applyAnswer(yasmin, 'yes', '2026-10-12', '2026-11-01'), null);              // before the last active tablet
// Loette's leaflet does not describe skipping the break: no question there, just the new pack after it.
assert.deepEqual([at(one('loette/21-7-break'), '2026-11-02').phase.kind, at(one('loette/21-7-break'), '2026-11-02').q], ['break', null]);

// 21 + 7 placebo (Lasca 28): same days, placebo tablets instead of a break.
const lasca = one('lasca/21-7-placebo');
assert.deepEqual([at(lasca, '2026-11-02').phase.kind, at(lasca, '2026-11-02').q.type], ['placebo', 'placebo']);
assert.equal(notif(lasca, '2026-11-01').find(p => p[1] === KIND.PLACEBO_Q)[2], 'PLACEBO');

// 24 + 4 whose leaflet does not describe skipping the placebo (Arianna): no question, the period is not "to be confirmed".
const arianna = one('arianna/24-4');
m = at(arianna, '2026-11-05');
assert.deepEqual([m.phase.kind, m.q, m.canSkip, m.periods[0].tentative], ['placebo', null, false, false]);
plan = planNotifications(arianna, d2n('2026-11-01'));
assert.ok(!plan.some(p => p.kind <= KIND.PLACEBO_R));
assert.equal(plan.find(p => p.kind === KIND.PERIOD).confirmed, true);
assert.equal(at(arianna, '2026-11-09').q.type, 'blister');

// 26 + 2 (Klaira): placebo on days 27 and 28, period on day 28, no question.
const klaira = one('klaira/26-2');
assert.deepEqual([at(klaira, '2026-11-06').phase.kind, at(klaira, '2026-11-07').phase.kind, at(klaira, '2026-11-07').q], ['active', 'placebo', null]);
assert.deepEqual([n2d(at(klaira, '2026-11-01').periods[0].n), n2d(at(klaira, '2026-11-01').nextStart)], ['2026-11-08', '2026-11-09']);

// 28 with no break (Cerazette): no placebo, no expected period, a new pack every 28 days.
const cera = one('cerazette/28');
m = at(cera, '2026-11-08');
assert.deepEqual([m.day, m.phase.kind, m.q, m.periods.length, n2d(m.nextStart), n2d(m.proj[1].s)], [28, 'active', null, 0, '2026-11-09', '2026-12-07']);
assert.deepEqual(kinds(cera, '2026-11-07', '2026-11-10'), ['active', 'active', 'active', 'active']);
assert.ok(!buildMap(m).get(d2n('2026-11-08')).period);
plan = planNotifications(cera, d2n('2026-11-01'));
assert.ok(!plan.some(p => [KIND.PLACEBO_Q, KIND.PLACEBO_R, KIND.PERIOD, KIND.SKIPPED].includes(p.kind)));
assert.ok(plan.some(p => p.kind === KIND.BLISTER_Q && n2d(p.n) === '2026-11-09'));
assert.equal(at(cera, '2026-11-09').q.type, 'blister');
assert.equal(applyAnswer(cera, 'yes', '2026-10-12', '2026-11-09').blisters[0].placebo, true);   // not a skipped placebo
assert.equal(applyAnswer(cera, 'skip', '2026-10-12', '2026-11-09'), null);

// 24 + 4 progestogen only (Slinda): placebo days, but bleeding is irregular, so no expected period.
const slinda = one('slinda/24-4');
assert.deepEqual([at(slinda, '2026-11-05').phase.kind, at(slinda, '2026-11-05').q, at(slinda, '2026-11-01').periods.length], ['placebo', null, 0]);
assert.ok(!planNotifications(slinda, d2n('2026-11-01')).some(p => p.kind === KIND.PERIOD));

// Custom 84 + 7 tablet-free: question on day 85, period on day 91, prescription a week before the end of the pack.
const ext = one(CUSTOM, { custom: { active: 84, off: 7, pause: true } });
m = at(ext, '2027-01-04');
assert.deepEqual([m.day, m.phase.kind, m.q, n2d(m.periods[0].n), n2d(m.nextStart)], [85, 'break', { type: 'placebo', day: 85 }, '2027-01-10', '2027-01-11']);
assert.equal(n2d(nextRx({ ...ext, settings: { ...ext.settings, rx: '2026-10-20' } }, at(ext, '2026-11-01'))), '2027-01-03');

// Switching pill: the recorded packs keep theirs, the packs ahead follow the new one.
const sw = { ...yasmin, settings: { ...SET, pill: 'cerazette/28' } };
m = at(sw, '2026-11-01');
assert.deepEqual([n2d(m.periods[0].n), m.periods.length, m.proj[0].pill, m.proj[0].a, m.proj[0].o], ['2026-11-08', 1, 'cerazette/28', 28, 0]);
ans = applyAnswer(sw, 'yes', '2026-10-12', '2026-11-09');
assert.deepEqual(ans.blisters.map(b => [b.pill, b.active, b.off]), [['yasmin/21-7-break', 21, 7], ['cerazette/28', 28, 0]]);
assert.equal(at(ans, '2026-11-20').periods.length, 0);                                  // Cerazette from now on: no periods ahead

// Packs per prescription: with 3, the reminder falls in the 3rd, 6th... pack; "Move" still cycles through them.
const rx3p = { ...base, settings: { ...SET, rxPacks: 3 } };
m = at(rx3p, '2026-11-01');
assert.deepEqual(rxStarts(rx3p, m).slice(0, 2).map(n2d), ['2026-12-07', '2027-03-01']);
assert.equal(n2d(nextRx(rx3p, m)), '2026-12-27');
let mv = rx3p;
for (const want of ['2026-11-01', '2026-11-29', '2026-12-27']) { mv = { ...mv, settings: { ...mv.settings, rx: shiftRx(mv, m) } }; assert.equal(n2d(nextRx(mv, m)), want); }
assert.deepEqual(planNotifications(rx3p, m.t).filter(p => p.kind === KIND.RX).map(p => n2d(p.n)), ['2026-12-27']);

// Overlaps follow the earlier pack's active tablets.
const l21 = [{ start: '2026-10-12', placebo: null, ...packRegimen(findPill('loette/21-7-break')) }];
assert.equal(overlappingPack(l21, '2026-11-01'), '2026-10-12');          // 20 days after a 21-tablet pack
assert.equal(overlappingPack(l21, '2026-11-02'), null);                  // the day after its last active tablet
assert.equal(overlappingPack([{ ...l21[0], ...packRegimen(findPill('cerazette/28')) }], '2026-11-08'), '2026-10-12');
assert.equal(overlappingPack(l21, '2026-09-20', null, 28), '2026-10-12'); // a 28-tablet pack typed 22 days before

// Overlapping packs: a start less than 24 days from another pack is reported (saving is still allowed).
const packs = [{ start: '2026-09-14', placebo: true }, { start: '2026-10-12', placebo: false }, { start: '2026-11-05', placebo: null }];
assert.equal(overlappingPack(packs, '2026-11-06'), '2026-11-05');          // a day after the last pack
assert.equal(overlappingPack(packs, '2026-09-20'), '2026-09-14');          // inside the first pack's active pills
assert.equal(overlappingPack(packs, '2026-10-01'), '2026-10-12');          // overlaps both: the closer one is named
assert.equal(overlappingPack(packs, '2026-10-22'), '2026-10-12');          // closest of the two neighbours
assert.equal(overlappingPack(packs, '2026-11-29'), null);                  // day 25 of the last pack: placebo skipped
assert.equal(overlappingPack(packs, '2026-12-03'), null);                  // a normal new pack
assert.equal(overlappingPack(packs, '2026-08-21'), null);                  // 24 days before the first pack
assert.equal(overlappingPack(packs, '2026-08-22'), '2026-09-14');          // 23 days before: its active pills reach it
assert.equal(overlappingPack(packs, '2026-11-05'), null);                  // same day: refused as a duplicate instead
// History rows: each recorded pack checked against the others flags both sides of an overlap and nothing else.
const typo = [...packs, { start: '2026-10-25', placebo: true }];
assert.deepEqual(typo.map(b => overlappingPack(typo, b.start)), [null, '2026-10-25', '2026-10-25', '2026-11-05']);
assert.deepEqual(packs.map(b => overlappingPack(packs, b.start)), [null, null, null]);
assert.equal(overlappingPack(packs, '2026-11-07', '2026-11-05'), null);    // editing the last pack ignores itself
assert.equal(overlappingPack(packs, '2026-10-20', '2026-10-12'), '2026-11-05');    // moving a pack too close to the next one
assert.equal(overlappingPack(packs, ''), null);
assert.equal(overlappingPack([], '2026-11-06'), null);
// Today hint: counts the packs History flags.
assert.equal(overlapCount(typo), 3);
assert.equal(overlapCount(packs), 0);
assert.equal(overlapCount([]), 0);
// Today's "Open History" hint jumps to the newest flagged pack, the first flagged row in the list.
assert.equal(newestOverlapping(typo), '2026-11-05');
assert.equal(newestOverlapping([{ start: '2026-09-10', placebo: true }, ...packs]), '2026-09-14');   // only the oldest two overlap
assert.equal(newestOverlapping(packs), null);
assert.equal(newestOverlapping([]), null);
assert.equal(newestOverlapping(undefined), null);

// overlapsOf finds in one pass what overlappingPack finds for each pack: 1000 random diaries, with packs of every
// length, the same start twice, ties at equal distance and broken entries.
{
  let seed = 7;
  const rnd = k => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % k; };
  const day0 = d2n('2025-01-01');
  for (let r = 0; r < 1000; r++) {
    const list = Array.from({ length: rnd(25) }, () => {
      const x = rnd(40);
      if (x === 0) return null;
      if (x === 1) return { start: 'bad', placebo: true };
      const b = { start: n2d(day0 + rnd(400)), placebo: true };
      if (x > 3) b.active = [7, 21, 24, 26, 28, 84][rnd(6)];
      return b;
    });
    const map = overlapsOf(list);
    for (const b of list) {
      if (!b || b.start === 'bad') { assert.ok(!map.has(b)); continue; }
      assert.equal(map.get(b), overlappingPack(list, b.start, null, b.active || 24), `diary ${r}, pack ${b.start}`);
    }
    const flagged = list.filter(b => b && overlappingPack(list, b.start, null, b.active || 24));
    assert.equal(overlapCount(list), flagged.length);
    assert.equal(newestOverlapping(list), flagged.length ? flagged.map(b => b.start).sort().pop() : null);
  }
}

// History year groups: newest year first, newest pack first inside each year, bad entries left out.
const byYear = packsByYear([{ start: '2025-11-03', placebo: true }, { start: '2026-01-26', placebo: false }, null,
  { start: '2025-12-01', placebo: true }, { start: 'bad', placebo: true }, { start: '2026-02-23', placebo: null }]);
assert.deepEqual(byYear.map(g => [g.year, g.packs.map(b => b.start)]),
  [['2026', ['2026-02-23', '2026-01-26']], ['2025', ['2025-12-01', '2025-11-03']]]);
assert.deepEqual(packsByYear([{ start: '2026-10-12', placebo: null }]).map(g => g.year), ['2026']);
assert.deepEqual(packsByYear([]), []);
assert.deepEqual(packsByYear(undefined), []);
assert.equal(overlapCount(undefined), 0);
assert.equal(overlapCount([{ start: '2026-09-14' }, { start: '2026-09-20' }]), 2);

// Reminder time field: only a full time of day is saved; a cleared or half-typed field gives '' and is refused.
for (const v of ['00:00', '09:00', '19:45', '23:59']) assert.ok(isTimeOfDay(v), v);
for (const v of ['', '9:00', '24:00', '12:60', '12:5', '09:00:00', null, undefined, 900]) assert.ok(!isTimeOfDay(v), String(v));

// Languages: Italian and English have the same keys; with no choice the phone decides (Italian only if it is in Italian).
const it = strings('it'), en = strings('en');
const keys = o => Object.keys(o).sort().join();
assert.equal(keys(en), keys(it));
assert.equal(it.lang, 'it');                 // the language code must not hide a text with the same name
assert.equal(it.language, 'Lingua');
for (const k of Object.keys(it)) if (it[k] && typeof it[k] === 'object') assert.equal(keys(en[k]), keys(it[k]), k);
assert.equal(pickLang('auto', 'it-IT'), 'it');
assert.equal(pickLang('auto', 'en-US'), 'en');
assert.equal(pickLang('auto', 'fr-FR'), 'en');
assert.equal(pickLang('it', 'en-US'), 'it');
assert.equal(it.weekdays.join(''), 'LMMGVSD');
assert.equal(en.rel(d2n('2026-11-02'), d2n('2026-11-01')), 'tomorrow');
// History summary: singular and plural forms, skipped periods only when there are any.
assert.equal(it.histSummary(1, '12 ottobre 2026', 0), '1 blister dal 12 ottobre 2026');
assert.equal(it.histSummary(5, '1 giugno 2026', 1), '5 blister dal 1 giugno 2026 · 1 ciclo saltato');
assert.equal(it.histSummary(5, '1 giugno 2026', 2), '5 blister dal 1 giugno 2026 · 2 cicli saltati');
assert.equal(en.histSummary(1, 'October 12, 2026', 0), '1 pack since October 12, 2026');
assert.equal(en.histSummary(5, 'June 1, 2026', 1), '5 packs since June 1, 2026 · 1 period skipped');
// Italian articles before a number read with a vowel (otto, undici, ottanta...): "dall'8", "l'11", "gli 84".
assert.equal(it.histSummary(3, '8 marzo 2026', 0), '3 blister dall\'8 marzo 2026');
assert.equal(it.histSummary(3, '11 marzo 2026', 0), '3 blister dall\'11 marzo 2026');
assert.equal(it.histSummary(3, '18 marzo 2026', 0), '3 blister dal 18 marzo 2026');
assert.equal(it.packCount(2, '8 marzo 2026'), 'Blister n. 2 nel diario, dall\'8 marzo 2026');
assert.equal(it.packCount(2, '28 marzo 2026'), 'Blister n. 2 nel diario, dal 28 marzo 2026');
assert.ok(it.overlapWarn('11 marzo 2026').startsWith('Questo blister si sovrappone a quello iniziato l\'11 marzo 2026:'));
assert.ok(it.overlapWarn('1 marzo 2026').startsWith('Questo blister si sovrappone a quello iniziato il 1 marzo 2026:'));
assert.equal(it.packShowAll(84), 'Mostra tutti gli 84');
assert.equal(it.packShowAll(91), 'Mostra tutti i 91');
assert.equal(it.packAllDays(84), 'Tutti gli 84 giorni');
assert.equal(it.packAllDays(110), 'Tutti i 110 giorni');
assert.equal(it.packAllDays(8), 'Tutti gli 8 giorni');
// Calendar legend: "placebo" is feminine plural here, like "pausa".
assert.equal(it.legend.skipEnd, 'Placebo o pausa saltate');
assert.equal(en.histSummary(5, 'June 1, 2026', 3), '5 packs since June 1, 2026 · 3 periods skipped');
// Year headers in History.
assert.equal(it.histYear('2026', 1), '2026 · 1 blister');
assert.equal(it.histYear('2025', 13), '2025 · 13 blister');
assert.equal(en.histYear('2026', 1), '2026 · 1 pack');
assert.equal(en.histYear('2025', 13), '2025 · 13 packs');
for (const L of [it, en]) for (const p of [...plan, ...planNotifications(base, d2n('2026-11-09')), ...planNotifications(skipped, d2n('2026-11-05')), ...planNotifications(skipLast, d2n('2026-11-06'))]) {
  const [title, body] = L.msg[p.kind](p);
  assert.ok(title && body && !body.includes('undefined'), `${L.lang} ${p.kind}`);
}
assert.equal(it.err.time('09:00'), 'Scegli un orario completo. Per ora i promemoria restano alle 09:00.');
assert.equal(en.err.time('21:30'), 'Choose a full time. Reminders stay at 21:30 for now.');
assert.throws(() => parseBackup('hello'));

// Loading saved data: unreadable text is copied aside instead of being lost at the next save.
const fakePrefs = (init = {}, failSet = false) => {
  const m = new Map(Object.entries(init));
  return { m,
    async get({ key }) { return { value: m.has(key) ? m.get(key) : null }; },
    async set({ key, value }) { if (failSet) throw new Error('disk'); m.set(key, value); },
    async remove({ key }) { m.delete(key); } };
};
const EMPTY_ST = () => ({ blisters: [], lastNo: null, settings: { time: '09:00', rx: null, lang: 'auto', pill: null, custom: null, rxPacks: 2 } });
let ld = await loadStored(fakePrefs(), EMPTY_ST);
assert.deepEqual([ld.status, ld.unreadable, ld.state.blisters.length], ['ok', null, 0]);
ld = await loadStored(fakePrefs({ [STORE_KEY]: JSON.stringify(base) }), EMPTY_ST);
assert.deepEqual([ld.status, ld.unreadable, ld.state.blisters[0].start], ['ok', null, '2026-10-12']);
ld = await loadStored(fakePrefs({ [STORE_KEY]: '{"blisters":[{"start":"x"},{"start":"2026-10-12"}]}' }), EMPTY_ST);
assert.deepEqual([ld.status, ld.unreadable, ld.state.blisters.length], ['repaired', null, 1]);
for (const raw of ['{"blisters":[{"start":"2026-10-12"', 'null', '"text"', '{"packs":[]}', '[1,2]']) {
  const pr = fakePrefs({ [STORE_KEY]: raw });
  ld = await loadStored(pr, EMPTY_ST);
  assert.deepEqual([ld.status, ld.unreadable, ld.state.blisters.length], ['unreadable', raw, 0], raw);
  assert.equal(pr.m.get(UNREADABLE_KEY), raw);
  assert.equal(pr.m.get(STORE_KEY), raw);   // the original is not touched while loading
}
// After a later good save the kept copy is still offered, until the user deletes it.
ld = await loadStored(fakePrefs({ [STORE_KEY]: JSON.stringify(base), [UNREADABLE_KEY]: '{bad' }), EMPTY_ST);
assert.deepEqual([ld.status, ld.unreadable], ['ok', '{bad']);
// If the copy can't be written it is still returned for this session.
ld = await loadStored(fakePrefs({ [STORE_KEY]: '{bad' }, true), EMPTY_ST);
assert.deepEqual([ld.status, ld.unreadable], ['unreadable', '{bad']);
// The day of the last copied backup: only a real "YYYY-MM-DD" day is shown; anything else, or a failing read, is never.
assert.equal(await loadBackupDay(fakePrefs({ [BACKUP_DAY_KEY]: '2026-11-15' })), '2026-11-15');
for (const v of [undefined, '', '2026-02-30', '2026-1-5', '15/11/2026', '2026-11-15T10:00', '<b>x</b>'])
  assert.equal(await loadBackupDay(fakePrefs(v === undefined ? {} : { [BACKUP_DAY_KEY]: v })), null, String(v));
assert.equal(await loadBackupDay({ async get() { throw new Error('disk'); } }), null);

// Fingerprint of the backup last copied: stable for the same diary, different after any saved change, blind to the
// daily "not yet" answer; only a well-formed fingerprint is read back.
{
  const st = { blisters: [{ start: '2026-11-01', placebo: true, pill: 'yaz', active: 24, off: 4, pause: false, period: true }], lastNo: null,
    settings: { time: '09:00', rx: null, lang: 'it', pill: 'yaz', custom: null, rxPacks: 2 } };
  const sig = backupSig(st);
  assert.match(sig, /^\d+-[0-9a-f]{8}$/);
  assert.equal(sig.split('-')[0], String(JSON.stringify(st).length));
  assert.equal(backupSig(structuredClone(st)), sig);
  assert.equal(backupSig({ ...st, lastNo: '2026-11-15' }), sig);
  assert.notEqual(backupSig({ ...st, blisters: [{ ...st.blisters[0], placebo: false }] }), sig);
  assert.notEqual(backupSig({ ...st, settings: { ...st.settings, time: '09:01' } }), sig);
  assert.notEqual(backupSig({ ...st, blisters: [] }), sig);
  assert.equal(await loadBackupSig(fakePrefs({ [BACKUP_SIG_KEY]: sig })), sig);
  for (const v of [undefined, '', '12-abc', '12-1A2B3C4D', 'x-1a2b3c4d', '1-1a2b3c4d5', '<b>x</b>'])
    assert.equal(await loadBackupSig(fakePrefs(v === undefined ? {} : { [BACKUP_SIG_KEY]: v })), null, String(v));
  assert.equal(await loadBackupSig({ async get() { throw new Error('disk'); } }), null);
}

// Spoken label of the Today pack follows the phase of the pack, in both languages.
{
  const it = (d, skip) => strings('it').packAria(d, skip, 24, 4, false), en = (d, skip) => strings('en').packAria(d, skip, 24, 4, false);
  assert.equal(it(1, null), 'Blister attuale, giorno 1: compressa attiva 1 di 24, ne restano 23; poi 4 placebo');
  assert.equal(en(12, true), 'Current pack, day 12: active pill 12 of 24, 12 left; placebos skipped, then a new pack');
  assert.equal(en(24, false), 'Current pack, day 24: active pill 24 of 24; then 4 placebos');
  assert.equal(it(26, null), 'Blister attuale, giorno 26: placebo 2 di 4, le 24 attive sono finite');
  assert.equal(en(28, false), 'Current pack, day 28: placebo 4 of 4, all 24 active pills taken');
  assert.equal(en(25, true), 'Pack finished: 24 active pills taken, placebos skipped; waiting for the new pack');
  assert.equal(it(30, false), 'Blister finito: 24 attive prese e 4 placebo; in attesa del blister nuovo');
  // 21 + 7 tablet-free days and 28 with no break.
  assert.equal(strings('it').packAria(23, null, 21, 7, true), 'Blister attuale, giorno 23: pausa, giorno 2 di 7, le 21 attive sono finite');
  assert.equal(strings('en').packAria(3, null, 21, 7, true), 'Current pack, day 3: active pill 3 of 21, 18 left; then 7 days off');
  assert.equal(strings('en').packAria(28, null, 28, 0, false), 'Current pack, day 28: active pill 28 of 28; then a new pack');
  assert.equal(strings('it').packAria(29, null, 28, 0, false), 'Blister finito: 28 attive prese; in attesa del blister nuovo');
}

// Notification texts for every regimen: a title and a body, the right day and word (placebo or break), nothing undefined.
for (const L of [it, en]) {
  for (const st of [yasmin, lasca, arianna, klaira, cera, slinda, ext, sw, rx3p]) {
    for (const p of planNotifications(st, d2n('2026-11-01'), 400)) {
      const [title, body] = L.msg[p.kind](p);
      assert.ok(title && body && !/undefined|NaN|null/.test(title + body), `${L.lang} ${p.kind} ${title} ${body}`);
    }
  }
}
assert.equal(it.msg[KIND.PLACEBO_Q](notifPlan(yasmin).find(p => p.kind === KIND.PLACEBO_Q))[0], 'Giorno 22 · pausa o blister nuovo?');
assert.equal(en.msg[KIND.PLACEBO_Q](notifPlan(lasca).find(p => p.kind === KIND.PLACEBO_Q))[0], 'Day 22 · placebos or a new pack?');
assert.equal(en.msg[KIND.PLACEBO_Q](notifPlan(base).find(p => p.kind === KIND.PLACEBO_Q))[0], 'Day 25 · placebos or a new pack?');
assert.equal(it.msg[KIND.PERIOD](notifPlan(yasmin).find(p => p.kind === KIND.PERIOD))[1], 'Se hai fatto la pausa, oggi è il giorno previsto del ciclo.');

// Changing pill: from the next pack the recorded packs stay as they are and the forecast follows the new pill; from the
// current pack the latest one takes the new regimen and keeps its start and answer.
{
  const st = normalizeState({ blisters: [{ start: '2026-10-15', placebo: true }, { start: '2026-11-12', placebo: null }] }).state;
  const next = choosePill(st, 'yasmin/21-7-break', null, false);
  assert.deepEqual(next.blisters, st.blisters);
  assert.equal(next.settings.pill, 'yasmin/21-7-break');
  let m2 = at(next, '2026-11-20');
  assert.equal(n2d(m2.nextStart), '2026-12-10');                                   // this Yaz pack still ends after 28 days
  assert.deepEqual([m2.proj[0].a, m2.proj[0].o, m2.proj[0].pause], [21, 7, true]);
  const now = choosePill(st, 'yasmin/21-7-break', null, true);
  assert.deepEqual(now.blisters[0], st.blisters[0]);
  assert.deepEqual(now.blisters[1], { start: '2026-11-12', placebo: null, pill: 'yasmin/21-7-break', active: 21, off: 7, pause: true, period: true });
  m2 = at(now, '2026-12-03');
  assert.deepEqual([m2.phase.kind, n2d(m2.nextStart)], ['break', '2026-12-10']);
  assert.deepEqual(st.blisters[1].pill, MIGRATED);                                // the state passed in is not changed
  // Custom: saved with the choice; an invalid one is refused.
  const cu = choosePill(st, CUSTOM, { active: 63, off: 7, pause: true }, false);
  assert.deepEqual([cu.settings.pill, cu.settings.custom], [CUSTOM, { active: 63, off: 7, pause: true }]);
  assert.equal(at(cu, '2026-11-20').proj[0].a, 63);
  assert.equal(choosePill(st, CUSTOM, { active: 99, off: 7, pause: true }, false), null);
  // First screen: no packs yet, only the setting changes.
  assert.deepEqual(choosePill({ blisters: [], lastNo: null, settings: { ...SET, pill: null } }, 'cerazette/28', null, true).blisters, []);
}

// Info sheet texts: every ingredient, pill type and bleeding pattern in the catalog has words in both languages.
for (const L of [it, en]) {
  for (const p of [...PRODUCTS, ...GENERIC]) {
    for (const i of p.ingredients || []) assert.ok(L.ingr[i], `${L.lang} ${i}`);
    assert.ok(L.typeName[p.type] && L.typeShort[p.type], `${L.lang} ${p.type}`);
    if (p.bleed) assert.ok(L.bleed[p.bleed](p.pause), `${L.lang} ${p.bleed}`);
    assert.ok(!/undefined|NaN/.test(L.regLong(p.active, p.off, p.pause) + L.regShort(p.active, p.off, p.pause)));
  }
}
assert.equal(it.regShort(24, 4, false), '24 + 4 placebo');
assert.equal(en.regShort(21, 7, true), '21 + 7 break');
assert.equal(it.regShort(28, 0, false), '28 senza pausa');
assert.equal(en.window(12), 'If you are less than 12 hours late with an active pill, take it as soon as you remember: protection is not reduced. If you are later than that, follow the package leaflet.');

// Today pack window: short packs whole, long ones four rows of seven around today, aligned to the full pack.
assert.equal(FULL_PACK_MAX, 35);
for (const [total, day] of [[28, 1], [28, 28], [28, 40], [35, 20], [0, 1]]) assert.deepEqual(packWindow(total, day), { from: 1, to: total });
assert.deepEqual(packWindow(91, 1), { from: 1, to: 28 });          // first week: no past row yet
assert.deepEqual(packWindow(91, 14), { from: 1, to: 28 });         // second row: the first row stays above
assert.deepEqual(packWindow(91, 15), { from: 8, to: 35 });         // third row: one past row above it
assert.deepEqual(packWindow(91, 50), { from: 43, to: 70 });
assert.deepEqual(packWindow(91, 85), { from: 64, to: 91 });        // break week: the end of the pack, last row shown
assert.deepEqual(packWindow(91, 120), { from: 64, to: 91 });       // pack over, waiting for the next one
assert.deepEqual(packWindow(91, -3), { from: 1, to: 28 });
assert.deepEqual(packWindow(40, 30), { from: 15, to: 40 });        // 6 rows, the last one partial: the window stops at the end
assert.deepEqual(packWindow(40, 40), { from: 15, to: 40 });        // last day: the partial row closes the window
for (let total = 36; total <= 120; total++) {
  for (let day = 1; day <= total; day++) {
    const { from, to } = packWindow(total, day);
    assert.ok(from <= day && day <= to && (from - 1) % 7 === 0 && to - from < 28 && from >= 1 && to <= total, `${total} ${day}`);
  }
}

// Reminders as notifications: the same objects the app built before they moved to reminders.js.
{
  const old = (state, T, nowMs, exact) => {
    const tt = d2n(localTodayOf(new Date(nowMs)));
    const [hh, mm] = state.settings.time.split(':').map(Number);
    return planNotifications(state, tt).map(p => {
      const [y, mo, d] = n2d(p.n).split('-').map(Number);
      return { p, at: new Date(y, mo - 1, d, hh, mm, 0) };
    }).filter(x => x.at.getTime() > nowMs + 15000).slice(0, 60).map(({ p, at }) => {
      const [title, body] = T.msg[p.kind](p);
      return { id: p.id, title, body, largeBody: body, channelId: 'promemoria', actionTypeId: p.actionTypeId, smallIcon: 'ic_stat_notify',
        iconColor: '#962A4B', isExactNotification: exact, extra: { kind: p.kind, date: n2d(p.n), blisterStart: p.blisterStart }, schedule: { at, allowWhileIdle: true } };
    });
  };
  const localTodayOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const yas = { pill: 'yasmin/21-7-break', active: 21, off: 7, pause: true, period: true };
  const st = { lastNo: null, settings: { time: '21:30', rx: null, lang: 'it', pill: yas.pill, custom: null, rxPacks: 3 },
    blisters: [{ ...yas, start: '2026-10-04', placebo: false }, { ...yas, start: '2026-10-25', placebo: null }] };
  const IT = strings('it'), EN = strings('en');
  for (const when of ['2026-11-12T10:00:00', '2026-11-14T21:29:50', '2026-11-14T21:31:00', '2026-12-20T08:00:00']) {
    const now = new Date(when);
    for (const [T, exact] of [[IT, true], [EN, false]]) assert.deepEqual(reminderList(st, T, now, exact), old(st, T, now.getTime(), exact), when);
  }
  const list = reminderList(st, IT, new Date('2026-11-12T10:00:00'), true);
  assert.ok(list.length > 5 && list.length <= 60 && new Set(list.map(n => n.id)).size === list.length);
  assert.ok(list.every(n => n.channelId === CHANNEL && n.smallIcon === LOOK.smallIcon && n.iconColor === LOOK.iconColor));

  // Scheduling: a fake plugin that keeps the pending notifications and counts what is asked of it.
  const fake = () => {
    let pending = [];
    const calls = [];
    return { calls,
      async getPending() { calls.push('getPending'); return { notifications: pending.map(n => ({ id: n.id })) }; },
      async cancel({ notifications }) { calls.push('cancel'); const ids = new Set(notifications.map(n => n.id)); pending = pending.filter(n => !ids.has(n.id)); },
      async schedule({ notifications }) { calls.push(`schedule ${notifications.length}`); pending.push(...notifications); },
      fire(id) { pending = pending.filter(n => n.id !== id); },
      get pending() { return pending; } };
  };
  const now = new Date('2026-11-12T10:00:00'), ln = fake();
  let last = await syncReminders(ln, reminderList(st, IT, now, true), null);
  assert.deepEqual(ln.calls, ['getPending', `schedule ${list.length}`]);
  ln.calls.length = 0;
  last = await syncReminders(ln, reminderList(st, IT, now, true), last);            // back to the app, nothing changed
  assert.deepEqual(ln.calls, ['getPending']);
  ln.calls.length = 0;
  last = await syncReminders(ln, reminderList(st, EN, now, true), last);            // another language: new texts
  assert.deepEqual(ln.calls, ['getPending', 'cancel', `schedule ${list.length}`]);
  ln.calls.length = 0;
  const later = { ...st, settings: { ...st.settings, time: '08:00' } };
  last = await syncReminders(ln, reminderList(later, EN, now, true), last);         // another time
  assert.deepEqual(ln.calls, ['getPending', 'cancel', `schedule ${list.length}`]);
  assert.equal(ln.pending[0].schedule.at.getHours(), 8);
  ln.calls.length = 0;
  ln.fire(ln.pending[0].id);                                                         // gone from Android (fired, or cleared)
  last = await syncReminders(ln, reminderList(later, EN, now, true), last);
  assert.deepEqual(ln.calls, ['getPending', 'cancel', `schedule ${list.length}`]);
  ln.calls.length = 0;
  last = await syncReminders(ln, [], last);                                          // nothing left to remind
  assert.deepEqual(ln.calls, ['getPending', 'cancel']);
  // a failed schedule is not remembered: the next call tries again
  const broken = fake(); broken.schedule = async () => { throw new Error('denied'); };
  await assert.rejects(syncReminders(broken, list, null));
  const ok = fake();
  await syncReminders(ok, list, JSON.stringify(list));
  assert.deepEqual(ok.calls, ['getPending', `schedule ${list.length}`]);              // nothing pending: scheduled again
}

// Channel, buttons and permissions through the plugin: texts in the current language, 'unknown' when a call fails.
{
  const seen = [], T = strings('en');
  await registerTexts({ createChannel: async c => seen.push(c), registerActionTypes: async t => seen.push(t) }, T);
  assert.equal(seen[0].id, CHANNEL); assert.equal(seen[0].name, T.channelName);
  assert.deepEqual(seen[1].types.map(t => t.id), ['PLACEBO', 'BREAK', 'BLISTER']);
  assert.equal(seen[1].types[1].actions[0].title, T.btnBreak);
  await registerTexts({ createChannel: async () => { throw new Error('no'); } }, T);   // must not throw
  assert.deepEqual(await readPermissions({ checkPermissions: async () => ({ display: 'granted' }), checkExactNotificationSetting: async () => ({ exact_alarm: 'denied' }) }),
    { display: 'granted', exact: 'denied' });
  assert.deepEqual(await readPermissions({ checkPermissions: async () => { throw new Error('no'); }, checkExactNotificationSetting: async () => { throw new Error('no'); } }),
    { display: 'unknown', exact: 'unknown' });
}

// The compact catalog: decoding the text written for a list gives the list back, key order included; links in another
// form and missing links are kept.
{
  const { PRODUCTS: P, SOURCE_DATE: D } = await import('../src/catalog.js');
  const load = async list => (await import('data:text/javascript,' + encodeURIComponent(catalogSource(list, D)))).PRODUCTS;
  assert.equal(JSON.stringify(await load(P)), JSON.stringify(P));
  const odd = [{ ...P[0], fi: 'https://example.org/leaflet.pdf' }, { ...P[1], fi: null }, { ...P[2], type: 'pop', multi: true, window: 24, bleed: 'day26' }];
  assert.equal(JSON.stringify(await load(odd)), JSON.stringify(odd));
  assert.throws(() => catalogSource([{ ...P[0], window: 36 }], D));
  assert.throws(() => catalogSource([{ ...P[0], ingredients: ['A+B'] }], D));
}

console.log('All calculation tests passed.');
