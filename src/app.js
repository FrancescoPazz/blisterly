// Blisterly — Material 3 interface, storage on the phone and reminders.
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { LocalNotifications } from '@capacitor/local-notifications';
import { App } from '@capacitor/app';
import { DAY, d2n, n2d, localToday, compute, buildMap, planNotifications, applyAnswer, parseBackup, nextRx, shiftRx, newPack, choosePill } from './logic.js';
import { PRODUCTS, GENERIC, CUSTOM, LIMITS, PACKS_PER_RX, findPill, validCustom, currentPill, pillOf, packRegimen } from './pills.js';
import { SOURCE_DATE } from './catalog.js';
import { strings, pickLang } from './i18n.js';
import { overlappingPack, overlapsOf, overlapCount, newestOverlapping, packsByYear, isTimeOfDay } from './checks.js';
import { packWindow, FULL_PACK_MAX } from './packview.js';
import { STORE_KEY, UNREADABLE_KEY, loadStored } from './store.js';

// Material Symbols (rounded style): esbuild bundles them as SVG text
import today from '@material-symbols/svg-400/rounded/today.svg';
import todayFill from '@material-symbols/svg-400/rounded/today-fill.svg';
import calendarMonth from '@material-symbols/svg-400/rounded/calendar_month.svg';
import calendarMonthFill from '@material-symbols/svg-400/rounded/calendar_month-fill.svg';
import history from '@material-symbols/svg-400/rounded/history.svg';
import historyFill from '@material-symbols/svg-400/rounded/history-fill.svg';
import settings from '@material-symbols/svg-400/rounded/settings.svg';
import settingsFill from '@material-symbols/svg-400/rounded/settings-fill.svg';
import chevronLeft from '@material-symbols/svg-400/rounded/chevron_left.svg';
import chevronRight from '@material-symbols/svg-400/rounded/chevron_right.svg';
import pill from '@material-symbols/svg-400/rounded/pill.svg';
import prescriptions from '@material-symbols/svg-400/rounded/prescriptions.svg';
import eventRepeat from '@material-symbols/svg-400/rounded/event_repeat.svg';
import eventBusy from '@material-symbols/svg-400/rounded/event_busy.svg';
import snooze from '@material-symbols/svg-400/rounded/snooze.svg';
import schedule from '@material-symbols/svg-400/rounded/schedule.svg';
import notifications from '@material-symbols/svg-400/rounded/notifications.svg';
import notificationsOff from '@material-symbols/svg-400/rounded/notifications_off.svg';
import alarm from '@material-symbols/svg-400/rounded/alarm.svg';
import backup from '@material-symbols/svg-400/rounded/settings_backup_restore.svg';
import translate from '@material-symbols/svg-400/rounded/translate.svg';
import checkCircle from '@material-symbols/svg-400/rounded/check_circle.svg';
import skipNext from '@material-symbols/svg-400/rounded/skip_next.svg';
import del from '@material-symbols/svg-400/rounded/delete.svg';
import edit from '@material-symbols/svg-400/rounded/edit.svg';
import add from '@material-symbols/svg-400/rounded/add.svg';
import check from '@material-symbols/svg-400/rounded/check.svg';
import contentCopy from '@material-symbols/svg-400/rounded/content_copy.svg';
import contentPaste from '@material-symbols/svg-400/rounded/content_paste.svg';
import info from '@material-symbols/svg-400/rounded/info.svg';
import stacks from '@material-symbols/svg-400/rounded/stacks.svg';

const ICONS = { today, todayFill, calendarMonth, calendarMonthFill, history, historyFill, settings, settingsFill, chevronLeft, chevronRight,
  pill, prescriptions, eventRepeat, eventBusy, snooze, schedule, notifications, notificationsOff, alarm, backup, translate,
  checkCircle, skipNext, del, edit, add, check, contentCopy, contentPaste, info, stacks };
const icon = name => ICONS[name].replace('<svg', '<svg class="i" aria-hidden="true" focusable="false"');

const NATIVE = Capacitor.isNativePlatform();
const APP_NAME = 'Blisterly';
// Android keeps the user's sound and vibration choices under the channel id: a new id would leave a second channel.
const CHANNEL = 'promemoria';
// pill: null until the user picks one on the first screen (saved data from before the choice is Yaz, see normalize).
const EMPTY = () => ({ blisters: [], lastNo: null, settings: { time: '09:00', rx: null, lang: 'auto', pill: null, custom: null, rxPacks: 2 } });
const TABS = [['today', 'today'], ['calendar', 'calendarMonth'], ['history', 'history'], ['settings', 'settings']];

let state = null;
let T = strings(pickLang('auto', navigator.language));
let ui = { fresh: true, tab: 'today', month: null, calDay: null, pickDate: false, fullPack: false, dialog: null, opener: null, delStart: null, editStart: null, pending: null, pickFor: null, addExtra: [], addDraft: null };
let shownTab = null;
let shown = { page: null, dialog: null };   // the HTML last put on screen by render()
let unreadable = null;   // kept raw text of saved data the app could not read, shown in the Backup sheet
let calSlide = null;   // 'next' | 'prev': direction of the month change to animate on the next render
let notif = { display: 'unknown', exact: 'unknown' };

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = id => document.getElementById(id);

// Names of a pill (or of a pack's pill): the full one in sheets and settings, the short one on the chip and in History
// (the brand, or just the regimen for generic and custom pills).
const regShort = r => T.regShort(r.active, r.off, r.pause);
function pillName(id, reg) {
  const p = findPill(id);
  return p ? p.name || T.genericName(p.type, regShort(p)) : id === CUSTOM ? T.customName(regShort(reg)) : T.pillGone(regShort(reg));
}
const pillShort = (id, reg) => { const p = findPill(id); return p && p.name ? p.name : regShort(p || reg); };
const norm = v => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();   // search ignores case and accents
const BY_NAME = PRODUCTS.slice().sort((a, b) => a.name.localeCompare(b.name, 'it'));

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
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { e.hidden = true; undo = null; }, action ? 8000 : 4500);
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
    // Damaged packs are skipped so the rest of the diary still opens; the user is told to check the history.
    // Unreadable data is copied aside first, so it can still be recovered from the Backup sheet.
    const r = await loadStored(Preferences, EMPTY);
    unreadable = r.unreadable;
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
async function registerNotificationTexts() {
  if (!NATIVE) return;
  try {
    await LocalNotifications.createChannel({ id: CHANNEL, name: T.channelName, description: T.channelDesc, importance: 4, visibility: 1, vibration: true });
    await LocalNotifications.registerActionTypes({ types: [
      { id: 'PLACEBO', actions: [{ id: 'placebo', title: T.btnPlacebo }, { id: 'skip', title: T.btnNewPack }] },
      { id: 'BREAK', actions: [{ id: 'placebo', title: T.btnBreak }, { id: 'skip', title: T.btnNewPack }] },
      { id: 'BLISTER', actions: [{ id: 'yes', title: T.yes }, { id: 'no', title: T.no }] },
    ] });
  } catch (e) { /* notifications stay off, the app still works */ }
}

async function setupNotifications() {
  if (!NATIVE) return;
  await registerNotificationTexts();
  try { await LocalNotifications.addListener('localNotificationActionPerformed', onNotificationAction); } catch (e) { /* nothing to do */ }
  await refreshPermissions();
}

async function refreshPermissions() {
  if (!NATIVE) return;
  try { notif.display = (await LocalNotifications.checkPermissions()).display; } catch (e) { notif.display = 'unknown'; }
  try { notif.exact = (await LocalNotifications.checkExactNotificationSetting()).exact_alarm; } catch (e) { notif.exact = 'unknown'; }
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
function reschedule() {
  schedQueue = schedQueue.then(doReschedule).catch(() => {});
  return schedQueue;
}
async function doReschedule() {
  if (!NATIVE || !state || notif.display !== 'granted') return;
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map(n => ({ id: n.id })) });
  const t = d2n(localToday());
  const [hh, mm] = state.settings.time.split(':').map(Number);
  const now = Date.now();
  const list = planNotifications(state, t).map(p => {
    const [y, mo, d] = n2d(p.n).split('-').map(Number);
    return { p, at: new Date(y, mo - 1, d, hh, mm, 0) };
  }).filter(x => x.at.getTime() > now + 15000).slice(0, 60);
  if (!list.length) return;
  await LocalNotifications.schedule({ notifications: list.map(({ p, at }) => {
    const [title, body] = T.msg[p.kind](p);
    return {
      id: p.id, title, body, largeBody: body,
      channelId: CHANNEL, actionTypeId: p.actionTypeId, smallIcon: 'ic_stat_notify', iconColor: '#962A4B', isExactNotification: exact(),
      extra: { kind: p.kind, date: n2d(p.n), blisterStart: p.blisterStart },
      schedule: { at, allowWhileIdle: true },
    };
  }) });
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
  if (!animate || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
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
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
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
      await LocalNotifications.schedule({ notifications: [{ id: 999999, title: APP_NAME, body: T.testBody(state.settings.time), channelId: CHANNEL, smallIcon: 'ic_stat_notify', iconColor: '#962A4B', isExactNotification: exact(), schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true } }] });
      toast(T.testIn5);
    } catch (e) { showErr(T.err.test); }
  },
  backupOpen(el) { openDialog('backup', el); },
  // The snackbar would be hidden behind the sheet: the confirmation goes on the button itself.
  async copyBackup(el) {
    const ta = $(el.dataset.src || 'backup-out');
    try { await navigator.clipboard.writeText(ta.value); el.innerHTML = icon('check') + T.copied; }
    catch (e) { ta.focus(); ta.select(); el.textContent = T.copyManual; }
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
  if (dt < 800 && Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5) goMonth(dx < 0 ? 1 : -1);
}, { passive: true });
document.addEventListener('touchcancel', () => { swipe = null; }, { passive: true });
// Material 3: the extended FAB shrinks to its icon while the list is scrolled down and extends again near the top.
// The label stays in the DOM, so TalkBack still reads "Add"; the class lives on <body> to survive re-renders.
// Large text makes the nav bar taller: the FAB, the snackbar and the page padding follow its real height (--nav-space).
// The observer runs only when the bar changes size, never during a render.
if (window.ResizeObserver) {
  new ResizeObserver(() => { const n = $('nav'); if (!n.hidden) document.documentElement.style.setProperty('--nav-space', n.offsetHeight + 'px'); }).observe($('nav'));
}
const syncFab = () => document.body.classList.toggle('fab-small', window.scrollY > 24);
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
  const [title, body] = m ? VIEWS[tab](m) : [APP_NAME, setupView()];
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

const VIEWS = {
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

function buildNav() {
  $('nav').innerHTML = TABS.map(([id, ic]) => `<button class="nav-item" data-a="tab" data-tab="${id}">
    <span class="nav-ind"><span class="off">${icon(ic)}</span><span class="on">${icon(ic + 'Fill')}</span></span>
    <span class="nav-label label-m">${T.tabs[id]}</span></button>`).join('');
}

function setupView() {
  const p = state.settings.pill && currentPill(state.settings);
  return `<section class="setup">
    <div class="foil setup-pack" aria-hidden="true"><div class="blister">${Array.from({ length: 14 }, (_, i) => `<span class="pill${i ? '' : ' now'}"></span>`).join('')}</div></div>
    <div class="page-head" style="padding:0"><h1 class="headline-l">${APP_NAME}</h1><p class="body-l muted">${T.setupSub}</p></div>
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
    `<li class="ag${accent ? ' accent' : ''}"><span class="ag-when"><span class="ag-rel">${T.rel(n, t)}</span><span class="li-s">${T.fmt(n)}</span></span><span class="ag-what"><span class="li-h">${head}</span>${extra ? `<span class="li-s">${extra}</span>` : ''}</span></li>`).join('')}</ul></section>`;
}

function calendarView(m) {
  const slide = calSlide; calSlide = null;
  const now = new Date();
  const [y, mo] = ui.month || [now.getFullYear(), now.getMonth()];
  const map = buildMap(m);
  const first = d2n(`${y}-${String(mo + 1).padStart(2, '0')}-01`);
  const daysIn = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
  const lead = (new Date(first * DAY).getUTCDay() + 6) % 7;
  const away = y !== now.getFullYear() || mo !== now.getMonth();
  const C = T.cal;
  const sel = ui.calDay !== null && ui.calDay >= first && ui.calDay < first + daysIn ? ui.calDay
    : (first <= m.t && m.t < first + daysIn ? m.t : null);
  let detail = null;
  let cells = T.weekdays.map(d => `<div class="dow" aria-hidden="true">${d}</div>`).join('');
  for (let i = 0; i < lead; i++) cells += '<div></div>';
  for (let k = 0; k < daysIn; k++) {
    const n = first + k, { cls, tip, mark } = dayCell(m, map, n, k, (lead + k) % 7, daysIn);
    if (n === sel) { cls.push('sel'); detail = tip; }
    cells += `<button class="${cls.join(' ')}" data-a="calDay" data-n="${n}" aria-pressed="${n === sel}" aria-label="${esc(tip.join(', '))}"><span class="n">${k + 1}</span>${mark ? '<i class="mk"></i>' : ''}</button>`;
  }
  const dayDetail = `<p class="cal-detail body-m" aria-live="polite">${dayDetailHtml(detail)}</p>`;
  // The legend lists what this diary can show: placebo and break bands, periods and skips only for pills that have them.
  const all = [...map.values()], has = k => all.some(i => i.kind === k), per = all.some(i => i.period);
  const skips = m.pill.skip || all.some(i => i.skipend || i.skippedPeriod), lg = T.legend;
  const legend = [['a', lg.active], has('placebo') && ['p', lg.placebo], has('break') && ['b', lg.break], per && ['dot c', lg.period],
    per && ['dot cp', lg.periodProj], ['mk st', lg.start], skips && ['mk ps', lg.skipEnd], skips && ['dot cs', lg.skipped]];
  return `<section class="card cal-card">
    <div class="card-head cal-head"><h2 class="title-l" tabindex="-1">${T.monthTitle(first)}</h2>
      <div class="row" style="gap:0">${away ? `<button class="btn text" data-a="monthToday">${T.todayBtn}</button>` : ''}<button class="icon-btn" data-a="monthPrev" aria-label="${T.prevMonth}">${icon('chevronLeft')}</button><button class="icon-btn" data-a="monthNext" aria-label="${T.nextMonth}">${icon('chevronRight')}</button></div>
    </div>
    <div class="cal${slide ? ' slide-' + slide : ''}">${cells}</div>
    ${dayDetail}
    <div class="legend">${legend.filter(Boolean).map(([c, l]) => `<span><i class="${c}"></i>${l}</span>`).join('')}</div>
  </section>`;
}

// The classes and the spoken description of the calendar cell of day n (the k-th of its month, in column col)
function dayCell(m, map, n, k, col, daysIn) {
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
function dayDetailHtml(detail) {
  if (!detail) return `<span class="muted">${T.cal.hint}</span>`;
  const [dHead, ...dInfo] = detail, dText = dInfo.join(', ') || T.cal.noInfo;
  return `<strong>${esc(dHead)}</strong><span>${esc(dText.charAt(0).toUpperCase() + dText.slice(1))}</span>`;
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
    if (!on && !c.classList.contains('sel')) continue;
    const k = n - first, { cls, tip } = dayCell(m, map, n, k, (lead + k) % 7, cells.length);
    if (on) { cls.push('sel'); cal.parentNode.querySelector('.cal-detail').innerHTML = dayDetailHtml(tip); }
    c.className = cls.join(' '); c.setAttribute('aria-pressed', String(on));
  }
  shown.page = null;   // the page on screen is no longer the one last built: the next render builds it again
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
    return `<li class="ag ${cls}"><span class="ag-when"><span class="ag-rel">${T.rel(p.n, m.t)}</span></span><span class="ag-what"><span class="li-h">${T.fmtLong(p.n)}</span>${sub ? `<span class="li-s">${sub}</span>` : ''}</span></li>`;
  }).join('')}</ul></section>`;
}

// "N packs since <first start> · K periods skipped" under the History title; skipped = packs with the placebo skipped.
function historySummary(m) {
  return T.histSummary(m.B.length, T.fmtFull(m.B[0].s), m.B.filter(b => b.p === false).length);
}

function historyView() {
  const many = new Set(state.blisters.map(b => b.pill)).size > 1;
  const flags = overlapsOf(state.blisters);   // one pass for every row
  const row = b => {
    // The period is the last placebo or tablet-free day; pills without one (progestogen only) just say how the pack went.
    const s = d2n(b.start), period = T.fmt(s + b.active + b.off - 1), per = b.period;
    const [ic, tone, how] = b.placebo === true ? ['checkCircle', '', per ? T.histTaken(period, b.pause) : T.histDone]
      : b.placebo === false ? ['skipNext', 'tertiary', per ? T.histSkipped(period, b.pause) : T.histDone]
        : ['pill', 'primary', per ? T.histOpen(period) : T.histNow];
    // Packs that start before the active pills of another one are over are flagged, so old typos are easy to spot.
    const o = flags.get(b);
    const sub = many ? `${esc(pillShort(b.pill, b))} · ${how}` : how;   // the pill is named once the diary has more than one
    const warn = o ? `<div class="li-s li-warn">${icon('info')}<span>${T.histOverlap(T.fmt(d2n(o)))}</span></div>` : '';
    return `<li class="li"><span class="av ${tone}">${icon(ic)}</span>
      <div><div class="li-h">${T.fmtFull(s)}</div><div class="li-s">${sub}</div>${warn}</div>
      <div class="li-acts"><button class="icon-btn" data-a="edit" data-start="${b.start}" aria-label="${T.editAria(T.fmt(s))}">${icon('edit')}</button>
      <button class="icon-btn quiet" data-a="del" data-start="${b.start}" aria-label="${T.delAria(T.fmt(s))}">${icon('del')}</button></div></li>`;
  };
  // Long histories get a small header per year (newest first); a history within one year stays a plain list.
  const groups = packsByYear(state.blisters);
  const body = groups.length > 1
    ? groups.map(g => `<h2 class="list-sub">${T.histYear(g.year, g.packs.length)}</h2><ul class="list ruled">${g.packs.map(row).join('')}</ul>`).join('')
    : `<ul class="list ruled">${state.blisters.slice().reverse().map(row).join('')}</ul>`;
  return `<section class="sec">${body}</section>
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
    ${!NATIVE ? item('notificationsOff', 'neutral', T.notif, T.notifWeb)
      : granted ? item('notifications', '', T.notif, T.notifOn, `<button class="btn outlined" data-a="testNotif">${T.test}</button>`)
        : item('notificationsOff', 'neutral', T.notif, T.notifOff, `<button class="btn filled" data-a="notifOn">${T.enable}</button>`)}
    ${NATIVE && granted && notif.exact !== 'granted' && notif.exact !== 'unknown' ? item('alarm', '', T.exact, T.exactSub, `<button class="btn outlined" data-a="exactOn">${T.allow}</button>`) : ''}`)
  + group(T.groupRx, `
    ${item('prescriptions', '', T.rx, T.rxSub(k, T.fmt(rx), T.rel(rx, m.t)), `<button class="btn outlined" data-a="rxShift" aria-label="${T.moveAria}">${T.move}</button>`)}
    ${item('stacks', '', T.rxPacks, T.rxPacksSub, rxSel)}`)
  + group(T.groupApp, `
    ${item('translate', '', T.language, T.langSub, langSel)}
    ${item('backup', '', T.backup, T.backupSub, `<button class="btn outlined" data-a="backupOpen">${T.open}</button>`)}`);
}

// Regimen of the pack in the add/edit sheet: the pack being edited keeps its own, a new one follows the pill chosen in
// the settings. With more than one pill in the diary the sheet lets the user pick among them.
// "Another pill…" adds any pill from the full picker, kept in ui.addExtra until the sheet closes (a custom regimen
// typed there replaces the custom one of the diary for this pack).
const regOf = b => ({ pill: b.pill, active: b.active, off: b.off, pause: b.pause, period: b.period });
const OTHER = '-other';   // value of the "Another pill…" option, never a pill id
const sheetOwn = () => (ui.editStart && state.blisters.find(b => b.start === ui.editStart)) || newPack(state, null);
const sheetIds = () => [...new Set([sheetOwn().pill, ...state.blisters.map(b => b.pill), state.settings.pill])];
function regFor(id) {
  const own = sheetOwn();
  const extra = ui.addExtra.find(r => r.pill === id);
  if (extra) return regOf(extra);
  return regOf(id === own.pill ? own : id === state.settings.pill ? newPack(state, null) : state.blisters.find(b => b.pill === id));
}
function sheetReg() {
  const f = $('add-pill'), id = f && f.value !== OTHER ? f.value : ui.addDraft ? ui.addDraft.sel : sheetOwn().pill;
  return regFor(id);
}
// The placebo or break outcome of the pack in the sheet; pills without days off have nothing to choose.
const outField = (reg, sel) => (reg.off ? `<fieldset class="seg" id="add-out"><legend>${T.offLegend(reg.pause)}</legend><div class="seg-row">${
  [['placebo', T.optTaken(reg.pause)], ['skip', T.optSkipped(reg.pause)], ['open', T.optOpen]].map(([v, l]) =>
    `<label><input type="radio" name="add-out" value="${v}"${v === sel ? ' checked' : ''}><span class="seg-in">${icon('check')}${l}</span></label>`).join('')}</div></fieldset>`
  : '<div id="add-out"></div>');

// Gentle warning under the date in the pack sheet: a start before the active pills of another pack are over is almost always a typo.
function overlapWarn(v) {
  const o = overlappingPack(state.blisters, v, ui.editStart, sheetReg().active);
  return o ? `${icon('info')}<span>${T.overlapWarn(T.fmtFull(d2n(o)))}</span>` : '';
}

function dialogView(m) {
  if (ui.dialog === 'add') {
    const cur = ui.editStart && state.blisters.find(b => b.start === ui.editStart), reg = sheetReg(), d = ui.addDraft;
    const ids = [...new Set([...sheetIds(), ...ui.addExtra.map(r => r.pill)])];
    const pillSel = `<label class="field"><span>${T.pill}</span><select class="input" id="add-pill" data-prev="${esc(reg.pill)}">${ids.map(id =>
      `<option value="${esc(id)}"${id === reg.pill ? ' selected' : ''}>${esc(pillName(id, regFor(id)))}</option>`).join('')}<option value="${OTHER}">${T.otherPill}</option></select></label>`;
    const date = d ? d.date : cur ? cur.start : '';
    const sel = d && d.out ? d.out : !cur ? 'placebo' : cur.placebo === true ? 'placebo' : cur.placebo === false ? 'skip' : 'open';
    return `<dialog id="dlg" class="sheet" aria-labelledby="dlg-t"><div><div class="handle"></div><div class="dlg-body">
      <h2 id="dlg-t" class="headline-s">${cur ? T.editTitle : T.addTitle}</h2>
      <label class="field"><span>${T.firstPill}</span><input type="date" class="input" id="add-date" max="${localToday()}"${date ? ` value="${esc(date)}"` : ''}></label>
      <p class="dlg-warn" id="add-warn" aria-live="polite">${overlapWarn(date)}</p>
      ${pillSel}${outField(reg, sel)}
      <p class="dlg-err" id="dlg-err" role="alert" hidden></p>
      <div class="actions-end"><button class="btn text" data-a="closeDialog">${T.cancel}</button><button class="btn filled" data-a="addSave">${cur ? T.save : T.add}</button></div>
    </div></div></dialog>`;
  }
  if (ui.dialog === 'pill') {
    // Opened from the pack sheet, the picker chooses the pill of that pack only.
    const forPack = ui.pickFor === 'pack', cur = forPack ? ui.addDraft.sel : state.settings.pill;
    const row = p => `<li data-q="${esc(norm(`${p.name || ''} ${(p.ingredients || []).join(' ')}`))}"><button class="li pick-row" data-a="pillPick" data-id="${esc(p.id)}"${p.id === cur ? ' aria-current="true"' : ''}>
      <span><span class="li-h">${esc(pillName(p.id, p))}</span><span class="li-s">${p.name ? `${regShort(p)} · ${T.typeShort[p.type]}` : T.regLong(p.active, p.off, p.pause)}</span></span>${p.id === cur ? `<span class="av primary">${icon('check')}</span>` : ''}</button></li>`;
    const extra = forPack && ui.addExtra.find(r => r.pill === CUSTOM);
    const c = extra || state.settings.custom || { active: 21, off: 7, pause: true };
    return `<dialog id="dlg" class="sheet" aria-labelledby="dlg-t"><div><div class="handle"></div><div class="dlg-body">
      <h2 id="dlg-t" class="headline-s" tabindex="-1" autofocus>${forPack ? T.pickPackTitle : T.pickTitle}</h2>
      ${forPack ? `<p class="body-m muted">${esc(T.pickPackWhy(pillName(state.settings.pill, newPack(state, null))))}</p>` : ''}
      <label class="field"><span>${T.pickSearch}</span><input type="search" class="input" id="pill-q" autocomplete="off" spellcheck="false"></label>
      <ul class="list" id="pill-list">${BY_NAME.map(row).join('')}</ul>
      <p class="body-m muted" id="pill-none" hidden>${T.pickNone}</p>
      <h3 class="title-m">${T.pickGeneric}</h3><p class="body-m muted">${T.pickGenericWhy}</p>
      <ul class="list">${GENERIC.map(row).join('')}</ul>
      <h3 class="title-m">${T.customTitle}</h3>
      <div class="row cu"><label class="field"><span>${T.customActive}</span><input type="number" inputmode="numeric" class="input" id="cu-a" min="${LIMITS.active[0]}" max="${LIMITS.active[1]}" value="${c.active}"></label>
        <label class="field"><span>${T.customOff}</span><input type="number" inputmode="numeric" class="input" id="cu-o" min="${LIMITS.off[0]}" max="${LIMITS.off[1]}" value="${c.off}"></label></div>
      <fieldset class="seg"><legend>${T.customPause}</legend><div class="seg-row two">${[['placebo', T.customPlacebo], ['break', T.customBreak]].map(([v, l]) =>
        `<label><input type="radio" name="cu-p" value="${v}"${(v === 'break') === c.pause ? ' checked' : ''}><span class="seg-in">${icon('check')}${l}</span></label>`).join('')}</div></fieldset>
      <div class="row"><button class="btn tonal" data-a="customUse">${cur === CUSTOM ? icon('check') : ''}${T.customUse}</button></div>
      <p class="dlg-err" id="dlg-err" role="alert" hidden></p>
      <div class="actions-end"><button class="btn text" data-a="closeDialog">${T.cancel}</button></div>
    </div></div></dialog>`;
  }
  if (ui.dialog === 'info') {
    // Type, ingredients and regimen for every pill; bleeding and the missed-pill window only as the leaflet of a listed
    // pill states them. The disclaimer is always shown.
    const p = m ? m.pill : currentPill(state.settings), listed = !!p.fi;
    const rows = [
      p.type && [T.infoType, T.typeName[p.type] + (p.multi ? ', ' + T.multi : '')],
      p.ingredients && [T.infoIngr, p.ingredients.map(i => T.ingr[i] || i.toLowerCase()).join(', ')],
      [T.infoReg, T.regLong(p.active, p.off, p.pause)],
      listed && p.bleed && [T.infoCycle, T.bleed[p.bleed](p.pause)],
      listed && p.window && [T.infoMissed, T.window(p.window)],
    ].filter(Boolean);
    return `<dialog id="dlg" class="sheet" aria-labelledby="dlg-t"><div><div class="handle"></div><div class="dlg-body">
      <h2 id="dlg-t" class="headline-s" tabindex="-1" autofocus>${esc(pillName(p.id, p))}</h2>
      <dl class="info">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      ${!listed || !p.bleed || !p.window ? `<p class="body-m">${T.infoLeaflet}</p>` : ''}
      ${listed ? `<div><a class="btn tonal" href="${esc(p.fi)}" target="_blank" rel="noopener">${T.leaflet}</a></div>
      <p class="body-s muted">${T.leafletWhy} ${T.source(T.fmtFull(d2n(SOURCE_DATE)))}</p>` : ''}
      <p class="disclaimer body-m">${icon('info')}<span>${T.disclaimer}</span></p>
      <div class="actions-end"><button class="btn text" data-a="pillsOpen">${T.change}</button><button class="btn filled" data-a="closeDialog">${T.close}</button></div>
    </div></div></dialog>`;
  }
  if (ui.dialog === 'when') {
    const { id, custom } = ui.pending;
    return `<dialog id="dlg" class="dlg" aria-labelledby="dlg-t" aria-describedby="dlg-d"><div class="dlg-body">
      <h2 id="dlg-t" class="headline-s">${esc(T.whenTitle(pillName(id, custom)))}</h2>
      <p class="body-m muted" id="dlg-d">${T.whenWhy(T.fmtLong(d2n(lastB().start)))}</p>
      <div class="choices"><button class="btn tonal wide" data-a="pillNext">${T.whenNext}</button><button class="btn tonal wide" data-a="pillNow">${T.whenNow}</button></div>
      <div class="actions-end"><button class="btn text" data-a="closeDialog">${T.cancel}</button></div>
    </div></dialog>`;
  }
  if (ui.dialog === 'del') {
    return `<dialog id="dlg" class="dlg" aria-labelledby="dlg-t"><div class="dlg-body">
      <h2 id="dlg-t" class="headline-s">${T.delTitle}</h2>
      <p class="body-m muted">${T.delWhy(T.fmtLong(d2n(ui.delStart)))}</p>
      <div class="actions-end"><button class="btn text" data-a="closeDialog">${T.cancel}</button><button class="btn text danger" data-a="delYes">${T.delete}</button></div>
    </div></dialog>`;
  }
  if (ui.dialog === 'backup') {
    const out = state.blisters.length ? `<p class="body-m muted">${T.backupCopyWhy}</p>
      <textarea id="backup-out" class="input" readonly aria-label="${T.backupAria}">${esc(JSON.stringify(state))}</textarea>
      <div class="row"><button class="btn tonal" data-a="copyBackup">${icon('contentCopy')}${T.copy}</button></div>
` : '';
    const lost = unreadable ? `<h3 class="title-m">${T.unreadableTitle}</h3>
      <p class="body-m muted">${T.unreadableWhy}</p>
      <textarea id="unreadable-out" class="input" readonly aria-label="${T.unreadableTitle}">${esc(unreadable)}</textarea>
      <div class="row" id="unr-ask"><button class="btn tonal" data-a="copyBackup" data-src="unreadable-out">${icon('contentCopy')}${T.copy}</button><button class="btn text" data-a="unreadableAsk">${T.delete}</button></div>
      <div class="row" id="unr-confirm" hidden><span class="body-m grow" id="unr-q">${T.unreadableQ}</span><button class="btn text" data-a="unreadableNo" aria-describedby="unr-q">${T.cancel}</button><button class="btn filled" data-a="unreadableYes">${T.delete}</button></div>
` : '';
    return `<dialog id="dlg" class="sheet" aria-labelledby="dlg-t"><div><div class="handle"></div><div class="dlg-body">
      <h2 id="dlg-t" class="headline-s" tabindex="-1">${T.backup}</h2>${out}${lost}${out || lost ? `<h3 id="restore-t" class="title-m" tabindex="-1">${T.restore}</h3>` : ''}
      <p class="body-m muted">${T.restoreWhy}</p>
      <textarea id="backup-in" class="input" aria-label="${T.pasteAria}" placeholder='{"blisters":[...]}'></textarea>
      <p class="dlg-err" id="dlg-err" role="alert" hidden></p>
      <div class="row" id="imp-ask"><button class="btn outlined" data-a="importAsk">${icon('contentPaste')}${T.import}</button></div>
      <div class="row" id="imp-confirm" hidden><span class="body-m grow" id="imp-q">${T.replaceQ}</span><button class="btn text" data-a="importNo" aria-describedby="imp-q">${T.cancel}</button><button class="btn filled" data-a="importYes">${T.replace}</button></div>
      <div class="actions-end"><button class="btn text" data-a="closeDialog">${T.close}</button></div>
    </div></div></dialog>`;
  }
  return '';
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
