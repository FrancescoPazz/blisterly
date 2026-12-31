// Blisterly — Material 3 interface, storage on the phone and reminders.
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { LocalNotifications } from '@capacitor/local-notifications';
import { App } from '@capacitor/app';
// The order of these imports is the order of the code in www/app.js, and it changes how well it compresses: this
// one was the smallest of 480 tried (docs/optimization/05-modules.md).
import { icon } from './icons.js';
import { DAY, d2n, localToday, compute, buildMap, applyAnswer, parseBackup, shiftRx, newPack, choosePill } from './logic.js';
import { strings, pickLang } from './i18n.js';
import { CUSTOM, LIMITS, findPill, validCustom, pillOf, packRegimen } from './pills.js';
import { newestOverlapping, isTimeOfDay } from './checks.js';
import { STORE_KEY, UNREADABLE_KEY, BACKUP_DAY_KEY, BACKUP_SIG_KEY, loadStored, loadBackupDay, loadBackupSig, backupSig } from './store.js';
import { CHANNEL, LOOK, reminderList, syncReminders, registerTexts, readPermissions } from './reminders.js';
import { norm, OTHER, sheetIds, sheetReg, outField, overlapWarn, dialogView } from './dialogs.js';
import { APP_NAME, useContext, esc, pillName, pillShort, VIEWS, setupView, dayCell, dayDetailHtml, historyText } from './views.js';

const NATIVE = Capacitor.isNativePlatform();
// pill: null until the user picks one on the first screen (saved data from before the choice is Yaz, see normalize).
const EMPTY = () => ({ blisters: [], lastNo: null, settings: { time: '09:00', rx: null, lang: 'auto', pill: null, custom: null, rxPacks: 2 } });
const TABS = [['today', 'today'], ['calendar', 'calendarMonth'], ['history', 'history'], ['settings', 'settings']];

let state = null;
let T = strings(pickLang('auto', navigator.language));
let ui = { fresh: true, tab: 'today', month: null, calDay: null, pickDate: false, fullPack: false, dialog: null, opener: null, delStart: null, editStart: null, pending: null, pickFor: null, addExtra: [], addDraft: null };
let shownTab = null;
let shown = { page: null, dialog: null };   // the HTML last put on screen by render()
let unreadable = null;   // kept raw text of saved data the app could not read, shown in the Backup sheet
let backupDay = null;   // the day the backup text was last copied, shown in Settings
let backupSigNow = null;   // fingerprint of that text: Settings says when the diary no longer matches it
let calSlide = null;   // 'next' | 'prev': direction of the month change to animate on the next render
let notif = { display: 'unknown', exact: 'unknown' };

const $ = id => document.getElementById(id);
// Read each time: the setting can change while the app is open.
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOAST_MS = 4500, TOAST_ACTION_MS = 8000;   // a snackbar with a button stays longer, so the button can be reached
const FAB_SHRINK_PX = 24;                        // scrolled further than this, the FAB shrinks to its icon
const SWIPE_PX = 48, SWIPE_MS = 800;             // a month swipe: at least this far, quicker than this

// With a dialog or sheet open the error goes inside it: the rest of the page is under the dark scrim.
function showErr(msg) {
  const e = document.querySelector('dialog[open] .dlg-err') || $('err'); e.textContent = msg || ''; e.hidden = !msg;
  if (!msg) for (const f of document.querySelectorAll('[aria-invalid]')) clearInvalid(f);
  return e;
}
// A wrong value in a field: the message is shown as usual, the field is marked invalid and described by it, and focus
// moves there, so TalkBack reads which field is wrong and why instead of staying silent on the Save button.
function fieldErr(id, msg) {
  const e = showErr(msg), f = $(id);
  if (!f) return;
  f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-describedby', e.id); f.focus();
}
function clearInvalid(f) { f.removeAttribute('aria-invalid'); f.removeAttribute('aria-describedby'); }
let toastTimer = null;
let undo = null;   // packs as they were before the last delete, while the snackbar still offers "Undo"
// An optional action ({ label, a }) adds a text button to the snackbar; it stays a little longer so it can be reached.
function toast(msg, action) {
  const e = $('snackbar'); e.hidden = true; e.textContent = ''; e.classList.toggle('with-action', !!action);
  const t = document.createElement('span'); t.className = 'snack-txt'; t.textContent = msg; e.append(t);
  if (action) {
    const b = document.createElement('button'); b.className = 'snack-btn'; b.dataset.a = action.a; b.textContent = action.label; e.append(b);
  } else undo = null;
  void e.offsetWidth; e.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { e.hidden = true; undo = null; }, action ? TOAST_ACTION_MS : TOAST_MS);
}
// Any other change to the diary makes the saved copy stale: the "Undo" button is removed so it can't overwrite it.
function dropUndo() {
  if (!undo) return;
  undo = null; const e = $('snackbar'), b = e.querySelector('.snack-btn'); if (b) { b.remove(); e.classList.remove('with-action'); }
}

function applyLang() {
  T = strings(pickLang(state.settings.lang, navigator.language));
  document.documentElement.lang = T.lang;
  $('nav').setAttribute('aria-label', T.sections);
  buildNav();
}

/* ---------- storage on the device ---------- */
async function load() {
  try {
    // Damaged packs are skipped so the rest of the diary still opens; the user is told to check History.
    // Unreadable data is copied aside first, so it can still be recovered from the Backup sheet.
    const r = await loadStored(Preferences, EMPTY);
    unreadable = r.unreadable;
    backupDay = await loadBackupDay(Preferences);
    backupSigNow = await loadBackupSig(Preferences);
    if (r.status === 'repaired') showErr(T.err.repaired);
    if (r.status === 'unreadable') showErr(T.err.load);
    return r.state;
  } catch (e) {
    showErr(T.err.load);
    return EMPTY();
  }
}

let saveQueue = Promise.resolve();
function persist() {
  dropUndo();
  state.blisters.sort((a, b) => (a.start < b.start ? -1 : 1));
  const snap = JSON.stringify(state);
  render();
  saveQueue = saveQueue
    .then(() => Preferences.set({ key: STORE_KEY, value: snap }))
    .then(() => showErr(''))
    .catch(() => showErr(T.err.save))
    .then(() => reschedule());
}

/* ---------- reminders (local notifications) ---------- */
// The notification channel and buttons carry texts: they are registered again when the language changes.
const registerNotificationTexts = () => NATIVE && registerTexts(LocalNotifications, T);

async function setupNotifications() {
  if (!NATIVE) return;
  await registerNotificationTexts();
  try { await LocalNotifications.addListener('localNotificationActionPerformed', onNotificationAction); } catch (e) { /* nothing to do */ }
  await refreshPermissions();
}

async function refreshPermissions() {
  if (NATIVE) notif = await readPermissions(LocalNotifications);
}

async function askPermission() {
  if (!NATIVE) return;
  try { notif.display = (await LocalNotifications.requestPermissions()).display; } catch (e) { /* nothing to do */ }
  if (notif.display !== 'granted') showErr(T.err.notifOff);
  await reschedule();
  render();
}

// With isExactNotification true (the default) the plugin opens the "Alarms & reminders" page on every schedule()
// while the permission is missing: exact timing is used only once it is granted. Settings has an "Allow" button for it.
const exact = () => notif.exact === 'granted';

let schedQueue = Promise.resolve();
let scheduled = null;   // what syncReminders last scheduled: unchanged reminders are not scheduled again
function reschedule() {
  schedQueue = schedQueue.then(doReschedule).catch(() => {});
  return schedQueue;
}
async function doReschedule() {
  if (!NATIVE || !state || notif.display !== 'granted') return;
  scheduled = await syncReminders(LocalNotifications, reminderList(state, T, new Date(), exact()), scheduled);
}

function onNotificationAction(ev) {
  const id = ev.actionId, x = (ev.notification && ev.notification.extra) || {};
  ui.tab = 'today'; ui.dialog = null;
  if (!state || !T.answered[id]) { render(); return; }      // a plain tap on the notification: opens the app on the question
  const b = state.blisters.find(p => p.start === x.blisterStart), next = applyAnswer(state, id, x.blisterStart, x.date);
  if (!next) { toast(T.alreadyAnswered); render(); return; }
  next.settings = state.settings;
  state = next; ui.fresh = true; persist(); toast(answeredMsg(id, b));
}
// "Placebo" also answers for tablet-free days: the confirmation names the break for those packs.
const answeredMsg = (kind, b) => T.answered[kind === 'placebo' && b && b.pause ? 'break' : kind];

/* ---------- actions ---------- */
const lastB = () => state.blisters[state.blisters.length - 1];
function answer(kind, date) {
  const b = lastB(), next = applyAnswer(state, kind, b.start, date || localToday());
  if (!next) return showErr(T.err.answer);
  next.settings = state.settings; state = next; ui.pickDate = false; ui.fresh = true; persist(); toast(answeredMsg(kind, b));
}
// The sections cross-fade as one picture where the WebView has View Transitions (Chrome 111+); older ones use the
// fade on the page's children (.screen.enter). `animate` false renders at once, for callers that need the new DOM now.
let viewT = false;
function setTab(tab, animate = true) {
  const go = () => { ui.tab = tab; render(); window.scrollTo(0, 0); };
  if (!animate || !document.startViewTransition || reducedMotion()) return go();
  viewT = true;
  document.startViewTransition(go).finished.finally(() => { viewT = false; });
}
// The screen is rebuilt on every change, so the button that opened a sheet is a new element once the sheet closes.
// It is found again by its action (and pack date), so keyboard and TalkBack focus goes back where it was.
const btnSel = (a, start) => `[data-a="${a}"]` + (start ? `[data-start="${start}"]` : '');
function refocus(...sels) {
  for (const s of sels) { const t = s && document.querySelector(s); if (t) return t.focus(); }
}
function openDialog(name, from) { ui.dialog = name; ui.opener = from ? btnSel(from.dataset.a, from.dataset.start) : null; render(); }
function closeDialog() {
  if (ui.pickFor === 'pack' && ui.dialog === 'pill') return backToAdd();
  ui.dialog = null; render(); refocus(ui.opener);
}

const actions = {
  tab(el) { setTab(el.dataset.tab); },
  // From the Today hint: open History on the newest flagged pack, centred above the FAB and bar, with focus on its
  // Edit button so keyboard and TalkBack users land on the row to fix.
  overlapGo() {
    setTab('history', false);
    const start = newestOverlapping(state.blisters), btn = start && document.querySelector(btnSel('edit', start));
    if (!btn) return;
    const smooth = !reducedMotion();
    const li = btn.closest('li');
    li.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
    btn.focus({ preventScroll: true });
    // A short colour flash marks the row for sighted touch users, who do not see the focus ring.
    li.classList.add('flash');
    li.addEventListener('animationend', e => { if (e.target === li) li.classList.remove('flash'); }, { once: true });
  },
  async setup() {
    if (!state.settings.pill) return fieldErr('setup-pill', T.err.setupPill);
    const v = $('setup-date').value;
    if (!v) return fieldErr('setup-date', T.err.setupDate);
    if (d2n(v) > d2n(localToday())) return fieldErr('setup-date', T.err.future);
    state.blisters = [newPack(state, v)]; state.lastNo = null; ui.tab = 'today'; ui.fresh = true; persist();
    if (NATIVE && notif.display !== 'granted') await askPermission();
  },
  placebo() { answer('placebo'); },
  skip() { answer('skip'); },
  yes() { answer('yes'); },
  no() { answer('no'); },
  pick() { ui.pickDate = true; render(); },
  packAll() { ui.fullPack = !ui.fullPack; render(); refocus(btnSel('packAll')); },
  pickSave() {
    const v = $('pick-date').value;
    if (!v) return fieldErr('pick-date', T.err.pickDate);
    if (d2n(v) > d2n(localToday())) return fieldErr('pick-date', T.err.future);
    const a = compute(state, d2n(localToday())).last.a;
    if (d2n(v) < d2n(lastB().start) + a) return fieldErr('pick-date', T.err.afterActive(a));
    answer('yes', v);
  },
  monthPrev() { goMonth(-1, 'monthPrev'); },
  monthNext() { goMonth(1, 'monthNext'); },
  monthToday() { ui.month = null; ui.calDay = null; render(); monthChanged('monthToday'); },
  calDay(el) { selectDay(el); },
  // From an upcoming date (Today, or the next periods under the calendar): the calendar on that day's month with the
  // day selected and its details shown. Focus goes to the day, so TalkBack reads what the calendar knows about it.
  calShow(el) { showDay(Number(el.dataset.n), 'center'); },
  // History as plain text on the clipboard, or one year of it from a year header. Older WebViews without the Clipboard
  // API copy from a hidden text field.
  async histCopy(el) {
    const year = el.dataset.year, done = year ? T.histCopiedYear(year) : T.histCopied;
    const txt = historyText(compute(state, d2n(localToday())), year);
    try { await navigator.clipboard.writeText(txt); return toast(done); } catch (e) { /* try the old way */ }
    const ta = document.createElement('textarea');
    ta.value = txt; ta.setAttribute('readonly', ''); ta.className = 'sr-only'; document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* not copied */ }
    ta.remove(); el.focus(); toast(ok ? done : T.histCopyErr);
  },
  closeDialog,
  addOpen(el) { ui.editStart = null; resetAdd(); openDialog('add', el); },
  // The same sheet adds a new pack or, with ui.editStart set, changes the start date and placebo outcome of a recorded one.
  edit(el) { ui.editStart = el.dataset.start; resetAdd(); openDialog('add', el); },
  addSave() {
    // Without placebo or tablet-free days there is no choice to make: the pack just ends.
    const reg = sheetReg(), v = $('add-date').value, r = document.querySelector('[name=add-out]:checked'), o = reg.off && r ? r.value : 'placebo';
    if (!v) return fieldErr('add-date', T.err.addDate);
    if (state.blisters.some(b => b.start === v && b.start !== ui.editStart)) return fieldErr('add-date', T.err.dup);
    if (d2n(v) > d2n(localToday())) return fieldErr('add-date', T.err.future);
    const pack = { ...reg, start: v, placebo: o === 'placebo' ? true : o === 'skip' ? false : null };
    if (ui.editStart) state.blisters = state.blisters.map(b => (b.start === ui.editStart ? pack : b));
    else state.blisters.push(pack);
    const edited = ui.editStart; ui.dialog = null; ui.editStart = null; persist();
    // An edited pack may have moved in the list: focus follows it to its new date.
    if (edited) { refocus(btnSel('edit', v), ui.opener); toast(T.edited); } else refocus(ui.opener);
  },
  del(el) { ui.delStart = el.dataset.start; openDialog('del', el); },
  delYes() {
    const before = state.blisters.map(b => ({ ...b }));
    // The deleted row's button is gone: focus moves to the row that takes its place (the next older pack),
    // or the newer one if it was the oldest (the first-pack date field when none is left).
    const starts = before.map(b => b.start).sort(), i = starts.indexOf(ui.delStart);
    const near = starts[i - 1] || starts[i + 1];
    state.blisters = state.blisters.filter(b => b.start !== ui.delStart); ui.dialog = null;
    const l = lastB(); if (l && l.placebo === false) l.placebo = null;
    persist(); refocus(near ? btnSel('del', near) : '#setup-date');
    undo = before; toast(T.deleted, { label: T.undo, a: 'undoDel' });
  },
  undoDel() {
    if (!undo) return;
    const before = undo; $('snackbar').hidden = true; clearTimeout(toastTimer);
    state.blisters = before; persist(); refocus(btnSel('del', ui.delStart)); toast(T.restored);   // the snackbar button is gone
  },
  // From the info sheet the picker takes its place, so focus still goes back to what opened the info sheet.
  pillsOpen(el) { if (ui.dialog) { ui.dialog = 'pill'; render(); } else openDialog('pill', el); },
  pillInfo(el) { openDialog('info', el); },
  pillPick(el) { if (ui.pickFor === 'pack') packPick(el.dataset.id); else pickPill(el.dataset.id); },
  customUse() {
    const a = Number($('cu-a').value), o = Number($('cu-o').value);
    const c = validCustom({ active: a, off: o, pause: document.querySelector('[name=cu-p]:checked').value === 'break' });
    if (!c) return fieldErr(validCustom({ active: a, off: 0, pause: false }) ? 'cu-o' : 'cu-a', T.err.custom(LIMITS.active, LIMITS.off));
    if (ui.pickFor === 'pack') packPick(CUSTOM, c); else pickPill(CUSTOM, c);
  },
  pillNow() { setPill(true); },
  pillNext() { setPill(false); },
  rxShift() { state.settings.rx = shiftRx(state, compute(state, d2n(localToday()))); persist(); },
  notifOn() { askPermission(); },
  async exactOn() {
    try { notif.exact = (await LocalNotifications.changeExactNotificationSetting()).exact_alarm; } catch (e) { /* nothing to do */ }
    await reschedule(); render();
  },
  async testNotif() {
    if (notif.display !== 'granted') return askPermission();
    try {
      await LocalNotifications.schedule({ notifications: [{ id: 999999, title: APP_NAME, body: T.testBody(state.settings.time), channelId: CHANNEL, ...LOOK, isExactNotification: exact(), schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true } }] });
      toast(T.testIn5);
    } catch (e) { showErr(T.err.test); }
  },
  backupOpen(el) { openDialog('backup', el); },
  // The snackbar would be hidden behind the sheet: the confirmation goes on the button itself.
  async copyBackup(el) {
    const ta = $(el.dataset.src || 'backup-out');
    try { await navigator.clipboard.writeText(ta.value); el.innerHTML = icon('check') + T.copied; }
    catch (e) { ta.focus(); ta.select(); el.textContent = T.copyManual; return; }
    // Only a copy of the diary counts as a backup. Settings shows the day once the sheet closes: drawing it now would
    // rebuild the open sheet and lose the "Copied" on the button.
    if (el.dataset.src) return;
    backupDay = localToday(); backupSigNow = backupSig(state);
    Preferences.set({ key: BACKUP_DAY_KEY, value: backupDay }).catch(() => { /* still shown in this session */ });
    Preferences.set({ key: BACKUP_SIG_KEY, value: backupSigNow }).catch(() => { /* still compared in this session */ });
  },
  importAsk() {
    try { parseBackup($('backup-in').value); swapConfirm('imp', true); }
    catch (e) { fieldErr('backup-in', T.backupErr[e.message] || T.backupErr.json); }
  },
  unreadableAsk() { swapConfirm('unr', true); },
  unreadableNo() { swapConfirm('unr', false); },
  async unreadableYes() {
    try {
      await Preferences.remove({ key: UNREADABLE_KEY }); unreadable = null; render();   // the section disappears from the open sheet
      ($('restore-t') || $('dlg-t')).focus();   // the focused button is gone: go on to the next heading
    } catch (e) { showErr(T.err.save); }
  },
  importNo() { swapConfirm('imp', false); },
  importYes() {
    try { state = parseBackup($('backup-in').value); ui.dialog = null; applyLang(); registerNotificationTexts(); persist(); refocus(ui.opener); toast(T.imported); }
    catch (e) { showErr(T.backupErr[e.message] || T.backupErr.json); }
  },
};
// A pill picked in the sheet. With a pack in progress the user says whether it switches too; otherwise only the next
// packs follow the new pill (on the first screen there are no packs yet).
function pickPill(id, custom = null) {
  if (id === state.settings.pill && id !== CUSTOM) return closeDialog();
  ui.pending = { id, custom };
  const m = compute(state, d2n(localToday()));
  if (m && m.phase.kind !== 'waiting') { ui.dialog = 'when'; render(); } else setPill(false);
}
function setPill(fromCurrent) {
  const { id, custom } = ui.pending, next = choosePill(state, id, custom, fromCurrent);
  if (!next) return;
  state = next; ui.dialog = null; persist(); refocus(ui.opener);
  if (state.blisters.length) toast(T.pillSet(pillName(id, custom)));
}

// "Another pill…" in the pack sheet opens the full picker for that pack only: the pill in use does not change. The date
// and the placebo or break answer typed so far are kept while the picker is open and come back with the sheet.
function resetAdd() { ui.pickFor = null; ui.addExtra = []; ui.addDraft = null; }
function packPickerOpen(prev) {
  const r = document.querySelector('[name=add-out]:checked');
  ui.addDraft = { date: $('add-date').value, out: r ? r.value : null, sel: prev };
  ui.pickFor = 'pack'; ui.dialog = 'pill'; render();
}
function packPick(id, custom = null) {
  // A pill already offered in the sheet is just selected; a new one (or a custom regimen) is added to its list.
  if (id === CUSTOM || !sheetIds().includes(id)) {
    ui.addExtra = [...ui.addExtra.filter(r => r.pill !== id), packRegimen(id === CUSTOM ? pillOf(CUSTOM, { custom }) : findPill(id))];
  }
  ui.addDraft.sel = id;
  backToAdd();
}
function backToAdd() {
  ui.pickFor = null; ui.dialog = 'add'; render(); ui.addDraft = null;
  const f = $('add-pill'); if (f) f.focus();
}

// Inline confirmations in the Backup sheet swap the action row for a question row. The focused button is hidden by
// the swap, so focus follows it: to "Cancel" when the question appears (the question is its description), back to
// the action that asked when it is dismissed.
function swapConfirm(id, ask) {
  $(id + '-ask').hidden = ask; $(id + '-confirm').hidden = !ask;
  const to = ask ? $(id + '-confirm').querySelector('button') : $(id + '-ask').querySelector('button:last-child');
  if (to) to.focus();
}
// The calendar on day n's month with the day selected, scrolled into view (block: 'center' or 'nearest') and focused.
// Returns whether the month changed.
function showDay(n, block) {
  const d = new Date(n * DAY), to = [d.getUTCFullYear(), d.getUTCMonth()];
  const [y, mo] = shiftMonth(ui.month, 0), k = (to[0] - y) * 12 + to[1] - mo;
  ui.month = to; ui.calDay = n;
  if (ui.tab === 'calendar') { if (k) calSlide = k > 0 ? 'next' : 'prev'; render(); } else setTab('calendar', false);
  const cell = document.querySelector(`.cal [data-n="${n}"]`); if (!cell) return k !== 0;
  cell.scrollIntoView({ block, behavior: reducedMotion() ? 'auto' : 'smooth' });
  cell.focus({ preventScroll: true });
  return k !== 0;
}
// Keys on a calendar day, as in a date picker: the arrows move one day or one week, Home and End go to the start and
// end of the week, Page Up and Page Down to the same day of the previous or next month. The new day is selected as by
// a tap; in another month the calendar moves there and the month is announced.
function calKey(e) {
  const el = e.target.closest && e.target.closest('.cal [data-a="calDay"]');
  if (!el || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const n = Number(el.dataset.n), d = new Date(n * DAY), col = (d.getUTCDay() + 6) % 7;
  const month = k => {   // the same day k months away, or the last day of that month if it is shorter
    const y = d.getUTCFullYear(), mo = d.getUTCMonth() + k;
    return Date.UTC(y, mo, Math.min(d.getUTCDate(), new Date(Date.UTC(y, mo + 1, 0)).getUTCDate())) / DAY;
  };
  const to = { ArrowLeft: n - 1, ArrowRight: n + 1, ArrowUp: n - 7, ArrowDown: n + 7, Home: n - col, End: n + 6 - col,
    PageUp: month(-1), PageDown: month(1) }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  const cell = document.querySelector(`.cal [data-n="${to}"]`);
  if (cell) { selectDay(cell); cell.focus(); } else if (showDay(to, 'nearest')) monthChanged();
}
function goMonth(k, from) { ui.month = shiftMonth(ui.month, k); ui.calDay = null; calSlide = k > 0 ? 'next' : 'prev'; render(); monthChanged(from); }
// After a month change the calendar is rebuilt: the new month is announced to screen readers and, when a button
// was used, focus goes back to that button (or to the month title if the button is gone, like "Today").
// A swipe passes no button, so focus is left alone.
function monthChanged(from) {
  const live = $('live'), title = document.querySelector('.cal-head h2');
  if (live && title) { live.textContent = ''; setTimeout(() => { live.textContent = title.textContent; }, 50); }
  if (!from) return;
  const target = document.querySelector(`.cal-head [data-a="${from}"]`) || title;
  if (target) target.focus({ preventScroll: true });
}
function shiftMonth(m, k) { const t = new Date(); let [y, mo] = m || [t.getFullYear(), t.getMonth()]; mo += k; y += Math.floor(mo / 12); mo = ((mo % 12) + 12) % 12; return [y, mo]; }

document.addEventListener('click', e => {
  if (e.target.id === 'dlg') return closeDialog();      // tap on the dark scrim outside the dialog
  const el = e.target.closest('[data-a]'); if (!el) return;
  e.preventDefault(); showErr('');
  actions[el.dataset.a] && actions[el.dataset.a](el);
});
document.addEventListener('input', e => {
  if (e.target.getAttribute('aria-invalid')) showErr('');   // the wrong value is being fixed: drop the error
  if (e.target.id === 'add-date') $('add-warn').innerHTML = overlapWarn(e.target.value);
  if (e.target.id === 'pill-q') {
    const q = norm(e.target.value.trim());
    let shown = 0;
    for (const li of $('pill-list').children) { li.hidden = !li.dataset.q.includes(q); if (!li.hidden) shown++; }
    $('pill-none').hidden = shown > 0;
  }
});
document.addEventListener('change', async e => {
  if (e.target.id === 'notif-time') {
    // A cleared or half-typed time is not saved: the field says so, and the reminders keep the saved time.
    if (!isTimeOfDay(e.target.value)) return fieldErr('notif-time', T.err.time(state.settings.time));
    state.settings.time = e.target.value; persist(); toast(T.remindAt(e.target.value));
  }
  if (e.target.id === 'rx-packs') { state.settings.rxPacks = Number(e.target.value); persist(); }
  // Another pill for the pack in the sheet: its placebo or break choice follows (none for pills without days off).
  if (e.target.id === 'add-pill') {
    if (e.target.value === OTHER) return packPickerOpen(e.target.dataset.prev);
    e.target.dataset.prev = e.target.value;
    const r = document.querySelector('[name=add-out]:checked');
    $('add-out').outerHTML = outField(sheetReg(), r ? r.value : 'placebo');
    $('add-warn').innerHTML = overlapWarn($('add-date').value);
  }
  if (e.target.id === 'lang') {
    state.settings.lang = e.target.value; applyLang();
    await registerNotificationTexts(); persist();     // persist schedules the notifications again with the new texts
  }
});
// Leaving the reminder time field while it is still empty puts the saved time back, so the field never shows a time
// that the reminders do not use. The error line stays, telling which time is still in use.
document.addEventListener('focusout', e => {
  if (e.target.id !== 'notif-time' || isTimeOfDay(e.target.value)) return;
  e.target.value = state.settings.time; clearInvalid(e.target);
});
document.addEventListener('keydown', calKey);
// Horizontal swipe on the calendar grid changes month (left = next, right = previous)
let swipe = null;
document.addEventListener('touchstart', e => {
  const cal = e.target.closest && e.target.closest('.cal');
  swipe = cal && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null;
}, { passive: true });
document.addEventListener('touchend', e => {
  if (!swipe) return;
  const p = e.changedTouches[0], dx = p.clientX - swipe.x, dy = p.clientY - swipe.y, dt = Date.now() - swipe.t;
  swipe = null;
  if (dt < SWIPE_MS && Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) goMonth(dx < 0 ? 1 : -1);
}, { passive: true });
document.addEventListener('touchcancel', () => { swipe = null; }, { passive: true });
// Material 3: the extended FAB shrinks to its icon while the list is scrolled down and extends again near the top.
// The label stays in the DOM, so TalkBack still reads "Add"; the class lives on <body> to survive re-renders.
// Large text makes the nav bar taller: the FAB, the snackbar and the page padding follow its real height (--nav-space).
// The observer runs only when the bar changes size, never during a render.
if (window.ResizeObserver) {
  new ResizeObserver(() => { const n = $('nav'); if (!n.hidden) document.documentElement.style.setProperty('--nav-space', n.offsetHeight + 'px'); }).observe($('nav'));
}
const syncFab = () => document.body.classList.toggle('fab-small', window.scrollY > FAB_SHRINK_PX);
window.addEventListener('scroll', syncFab, { passive: true });
// Closed with Esc (or the back gesture): the pack picker goes back to its sheet, anything else just closes.
document.addEventListener('close', e => {
  if (e.target.id !== 'dlg' || !ui.dialog) return;
  if (ui.pickFor === 'pack' && ui.dialog === 'pill') return backToAdd();
  ui.dialog = null; refocus(ui.opener);
}, true);

/* ---------- interface ---------- */
function render() {
  if (!state) return;
  const app = $('app');
  // Typed values that a re-render would lose: the pasted backup, and the first-pack date while the pill is being chosen.
  const keep = ['backup-in', 'setup-date'].map(id => [id, $(id) && $(id).value]);
  const m = compute(state, d2n(localToday()));
  const tab = m ? ui.tab : 'setup';
  useContext({ state, ui, T, notif, unreadable, backupDay, backupSig: backupSigNow, native: NATIVE, slide: calSlide });
  const [title, body] = m ? VIEWS[tab](m) : [APP_NAME, setupView()];
  calSlide = null;
  document.body.classList.toggle('no-nav', !m);
  $('nav').hidden = !m;
  for (const b of $('nav').children) b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  $('top-title').textContent = title;
  // The pill being taken stays in the top bar on every screen; tapping it opens its details.
  const chip = $('pill-chip'); chip.hidden = !m;
  if (m) { chip.innerHTML = icon('pill') + `<span>${esc(pillShort(m.pill.id, m.pill))}</span>`; chip.setAttribute('aria-label', T.chipAria(pillName(m.pill.id, m.pill))); }
  app.className = 'screen' + (m ? '' : ' bare') + (tab === 'history' ? ' has-fab' : '');
  // The page's children are new elements on every render, so adding the class is enough to run their fade.
  if (tab !== shownTab) { if (!viewT) app.classList.add('enter'); shownTab = tab; }
  // Only what changed is put on screen again: a page whose HTML is the same stays (long History lists are slow to
  // build), and an open dialog whose HTML is the same stays open. A closed dialog is always built again.
  const dialog = dialogView(m), old = $('dlg');
  if (body !== shown.page) app.innerHTML = body + dialog;
  else if (dialog !== shown.dialog || (old && !old.open)) { if (old) old.remove(); app.insertAdjacentHTML('beforeend', dialog); }
  shown = { page: body, dialog };
  ui.fresh = false;   // the tablet animation runs once: at the first Today of a launch and after an answer
  for (const [id, v] of keep) if (v && $(id)) $(id).value = v;
  const d = $('dlg'); if (d && !d.open) d.showModal();
}

function buildNav() {
  $('nav').innerHTML = TABS.map(([id, ic]) => `<button class="nav-item" data-a="tab" data-tab="${id}">
    <span class="nav-ind"><span class="off">${icon(ic)}</span><span class="on">${icon(ic + 'Fill')}</span></span>
    <span class="nav-label label-m">${T.tabs[id]}</span></button>`).join('');
}

// A tapped day changes only two cells and the details under the grid: they are updated in place, so the month is not
// built again and focus stays on the tapped day. The result is what calendarView would draw.
function selectDay(el) {
  const cal = el.closest('.cal'), cells = [...cal.querySelectorAll('.d')], first = Number(cells[0].dataset.n);
  const m = compute(state, d2n(localToday())), map = buildMap(m), lead = (new Date(first * DAY).getUTCDay() + 6) % 7;
  ui.calDay = Number(el.dataset.n);
  cal.className = 'cal';   // the month slide has run: a new render would draw the grid without it
  for (const c of cells) {
    const n = Number(c.dataset.n), on = n === ui.calDay;
    c.tabIndex = on ? 0 : -1;   // the selected day is the grid's Tab stop
    if (!on && !c.classList.contains('sel')) continue;
    const k = n - first, { cls, tip } = dayCell(m, map, n, k, (lead + k) % 7, cells.length);
    if (on) { cls.push('sel'); cal.parentNode.querySelector('.cal-detail').innerHTML = dayDetailHtml(tip); }
    c.className = cls.join(' '); c.setAttribute('aria-pressed', String(on));
  }
  shown.page = null;   // the page on screen is no longer the one last built: the next render builds it again
}

/* ---------- startup ---------- */
async function boot() {
  state = await load();
  applyLang();
  await setupNotifications();
  render();
  reschedule();
  if (NATIVE) {
    App.addListener('resume', async () => { await refreshPermissions(); render(); reschedule(); });
    // Android Back: closes the open dialog, then goes back to Today, then minimises the app
    App.addListener('backButton', () => {
      if (ui.dialog) return closeDialog();
      if (ui.tab !== 'today' && state.blisters.length) return setTab('today');
      App.minimizeApp();
    });
  }
  let shownDay = localToday();
  setInterval(() => { if (localToday() !== shownDay) { shownDay = localToday(); render(); reschedule(); } }, 60000);
}
boot();
