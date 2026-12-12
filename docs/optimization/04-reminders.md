# Phase 3: reminders

Branch `optimize-03-reminders`.

## What changed

**The list of notifications moved to `src/reminders.js`.**
- `reminderList(state, T, now, exact)` gives the notifications to schedule: titles, texts, time, channel, icon,
  colour, buttons. It is a pure function, tested in Node.
- `CHANNEL` (the notification channel) and `LOOK` (status bar icon and colour) live there once. Both scheduling and
  "Test notification" use them; the colour used to be written twice in `app.js`.

**Unchanged reminders are not scheduled again.** Before, every save, every return of the app to the foreground,
the change of day, the permission prompt and the exact-alarm switch did the same thing: cancel every pending
notification and schedule up to 60 again, even if nothing had changed. `syncReminders(plugin, list, last)` now
compares the new list with the one it scheduled last time and with the ids still pending:
- if both match, it does nothing beyond reading the pending ones;
- otherwise it cancels and schedules as before.

If the plugin fails, nothing is remembered, so the next call schedules everything again.

What it remembers lives only in memory, so the first reschedule after a launch is still a full one. Comparing with
what Android returns as pending would avoid that too. But the format the plugin returns for dates can only be
checked on a phone, so it was left out.

## Tests

In `scripts/test-logic.mjs`:
- **Same output as before.** `reminderList` must give exactly the objects the old code in `app.js` built (copied into
  the test as the reference): Italian and English, exact or not, at four moments. These include 10 seconds before a
  reminder (left out) and one minute after it.
- **A fake plugin that counts the calls:**

  | Case | Calls |
  |---|---|
  | first time | read pending, schedule |
  | the same list again (back to the app) | **read pending only** |
  | another language or another time | read, cancel, schedule |
  | a notification gone from Android (fired or cleared) | read, cancel, schedule |
  | nothing left to remind | read, cancel |
  | a failed schedule | the next call schedules again |

The user flows cannot exercise this, because the browser is not a native platform (the app does not schedule there).

## Before and after

| Situation | Before | After |
|---|---|---|
| App back in the foreground, nothing changed | read + cancel up to 60 + schedule up to 60 | read |
| A save that changes neither dates nor texts (for example, saving the same pill again) | read + cancel + schedule | read |
| Language, time, packs, pill or answer changed | read + cancel + schedule | the same |
| `www/app.js` | 131.7 KB (gzip 38.7) | 131.8 KB (gzip 38.8) |

First contentful paint (CPU 4×) was 364 ms, against 360 ms at the end of Phase 2 on the same day: within the spread
between runs.

**To try on a phone before merging into `main`:**
1. Answer a question, close the app and reopen it: the reminders must stay.
2. Change the language: the texts must change.
3. Use "Test notification".

## Checks

- `npm test`: ok, with the new tests
- `npm run test:e2e`: 34 of 34 snapshots identical, 17 of 17 flows passed
- `node scripts/shots.mjs --a11y`: ok
- Screenshots: no overflow, no console errors
