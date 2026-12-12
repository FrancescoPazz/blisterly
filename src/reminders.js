// The reminders as Android notifications: what to schedule, and keeping the scheduled ones in line with it.
// No DOM; the plugin is passed in (Capacitor LocalNotifications, or a fake in the tests).
import { d2n, n2d, localToday, planNotifications } from './logic.js';

// Android keeps the user's sound and vibration choices under the channel id: a new id would leave a second channel.
export const CHANNEL = 'promemoria';
// The status bar icon and its colour (the accent of the app), the same for every notification.
export const LOOK = { smallIcon: 'ic_stat_notify', iconColor: '#962A4B' };
const MAX = 60;           // notifications scheduled at once: the next ~3 packs fit
const AHEAD_MS = 15000;   // a reminder due in the next 15 seconds is left out: it would fire while it is being scheduled

/**
 * The notifications to schedule at `now` (a Date): those of planNotifications from today, at the reminder time, with
 * the texts of `T`. `exact` is whether Android allows exact alarms.
 */
export function reminderList(state, T, now, exact) {
  const [hh, mm] = state.settings.time.split(':').map(Number);
  return planNotifications(state, d2n(localToday(now))).map(p => {
    const [y, mo, d] = n2d(p.n).split('-').map(Number);
    return { p, at: new Date(y, mo - 1, d, hh, mm, 0) };
  }).filter(x => x.at.getTime() > now.getTime() + AHEAD_MS).slice(0, MAX).map(({ p, at }) => {
    const [title, body] = T.msg[p.kind](p);
    return {
      id: p.id, title, body, largeBody: body,
      channelId: CHANNEL, actionTypeId: p.actionTypeId, ...LOOK, isExactNotification: exact,
      extra: { kind: p.kind, date: n2d(p.n), blisterStart: p.blisterStart },
      schedule: { at, allowWhileIdle: true },
    };
  });
}

/**
 * Makes the pending notifications those of `list`. `last` is what the previous call returned. When the list is the
 * one scheduled last time and the same notifications are still pending (coming back to the app, a change that moves
 * no date and no text), nothing is cancelled or scheduled again. Otherwise every pending one is cancelled and the list
 * scheduled, as before. Returns the value to pass as `last` next time; if the plugin fails, the error is thrown and
 * the next call schedules everything again.
 */
export async function syncReminders(plugin, list, last) {
  const sig = JSON.stringify(list);
  const pending = (await plugin.getPending()).notifications;
  const ids = new Set(pending.map(n => n.id));
  if (sig === last && pending.length === list.length && list.every(n => ids.has(n.id))) return sig;
  if (pending.length) await plugin.cancel({ notifications: pending.map(n => ({ id: n.id })) });
  if (list.length) await plugin.schedule({ notifications: list });
  return sig;
}

/** The channel and the notification buttons, with the texts of `T`. A failure leaves notifications off; the app works. */
export async function registerTexts(plugin, T) {
  try {
    await plugin.createChannel({ id: CHANNEL, name: T.channelName, description: T.channelDesc, importance: 4, visibility: 1, vibration: true });
    await plugin.registerActionTypes({ types: [
      { id: 'PLACEBO', actions: [{ id: 'placebo', title: T.btnPlacebo }, { id: 'skip', title: T.btnNewPack }] },
      { id: 'BREAK', actions: [{ id: 'placebo', title: T.btnBreak }, { id: 'skip', title: T.btnNewPack }] },
      { id: 'BLISTER', actions: [{ id: 'yes', title: T.yes }, { id: 'no', title: T.no }] },
    ] });
  } catch (e) { /* notifications stay off */ }
}

/** Whether notifications and exact alarms are allowed: 'granted', 'denied', 'prompt'… or 'unknown' if the plugin fails. */
export async function readPermissions(plugin) {
  const read = async (f, key) => { try { return (await f())[key]; } catch (e) { return 'unknown'; } };
  return { display: await read(() => plugin.checkPermissions(), 'display'), exact: await read(() => plugin.checkExactNotificationSetting(), 'exact_alarm') };
}
