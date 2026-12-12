# Phase 0: baseline and safety nets

Branch `optimize-00-baseline`, from `optimize`, itself created from `redesign`. No app code changes in this phase.
The raw numbers are in `shots/00-baseline/`.

## Safety nets

Every later phase must pass both, as the roadmap requires.

| Net | Command | What it checks |
|---|---|---|
| DOM snapshots | `node scripts/shots.mjs --dom --check` | The HTML of the top bar, the page with its open dialog, the nav bar, the snackbar and the error line, for the 15 scenes of `shots.mjs` in Italian and English. 30 files in `scripts/golden/`, one tag per line, compared byte for byte. `--dom` without `--check` writes them again. |
| User flows | `node scripts/test-e2e.mjs` | 15 flows on the built app. Each one checks what is saved, the messages and where focus goes, and fails on any console error. See below. |

`npm run test:e2e` builds the app, then runs both.

The flows:
1. First launch: Start without a pill, then a pill, a date and Start.
2. First launch with a date in the future.
3. Break question: break.
4. Break question: new pack.
5. New pack question: yes, and another day (including one before the end of the active pills).
6. History: add, edit (date and outcome), delete and undo.
7. History: a duplicate or future date is refused.
8. Pill: switch now, and from the next pack.
9. Custom regimen: a wrong one, then a valid one.
10. Reminder time half typed: not saved, and put back on blur; then a valid one.
11. Calendar: arrows (focus and live region), swipe, tap a day.
12. Language switch.
13. Backup: copy, a wrong import, a real import.
14. Saved data that cannot be read: kept, shown and deleted.
15. A dialog closed with Esc gives focus back.

**Do the nets catch a break?** To check, two mistakes were put in the code on purpose, then removed: focus no longer
moving after a delete, and one more class on the page title. The flows caught the first (flow 6 failed) and the
snapshots caught the second (28 of 30 scenes changed, with the line shown).

To make the flows possible, `scripts/shots.mjs` now exports its helpers (`open`, `tap`, the sample diaries) and runs
its command line only when it is the script being run. A diary can also be raw text, for flow 14.

## Measurements

The machine was busier than during the redesign. First contentful paint was 396–448 ms over three runs, against 284–296
ms on 11 December with the same build. Measurements are only compared when they are taken back to back on the same
machine, old build then new build.

### Render time per action

`node scripts/shots.mjs --render`: tap to layout with the CPU slowed down 4×, median of 30 taps. Three runs gave the
same numbers within about 10 %:

| Action | Median |
|---|---|
| Today, 6 packs | 14–17 ms |
| **Today, 130 packs** (ten years of diary) | **59–62 ms** |
| **History, 130 packs** | **381–426 ms** |
| Calendar, tap a day | 38–45 ms |
| Calendar, next month | 37–44 ms |
| Settings | 13–17 ms |

### Where the time goes

CPU profile of an unminified build, 20 renders, no throttling:

| Render | Time | Self time |
|---|---|---|
| History, 130 packs | 71 ms | 48 % in `date()` of `i18n.js`, 16 % in `d2n()` |
| Today, 130 packs | 12 ms | 57 % in `d2n()`, 7 % in `isDay()` |
| Calendar, tap a day | 8 ms | 31 % in `date()` |

- `date()` calls `toLocaleDateString`, which builds a new `Intl` formatter on every call. History formats four or five
  dates per row.
- `d2n()` and `isDay()` are called by the overlap checks of `checks.js`, which compare every pack with every other one.

So **Phase 1 gets a second task:** one `Intl.DateTimeFormat` per format and language, created once in `strings()`.
It is in `i18n.js`, not `logic.js`, so the rules allow it.

### Pure functions

`node scripts/bench.mjs`, ms per call on desktop, median of 7 rounds (`shots/00-baseline/bench.json`):

| Packs | compute | buildMap | planNotifications | History rows (overlappingPack × n) | overlapCount | newestOverlapping |
|---|---|---|---|---|---|---|
| 6 | 0.01 | 0.02–0.03 | 0.05–0.06 | 0.02–0.03 | 0.03–0.04 | 0.03–0.04 |
| 30 | 0.02–0.03 | 0.05–0.06 | 0.05–0.08 | 0.46–0.75 | 0.49–0.78 | 0.45–0.76 |
| 130 | 0.08–0.13 | 0.20–0.21 | 0.10–0.17 | 9–14 | 9–14 | 8–14 |

`compute`, `buildMap` and `planNotifications` stay under 0.25 ms even with ten years of diary: no cache for them.

### Bundle by module

Minified, from the esbuild metafile:

| Module | KB |
|---|---|
| `src/app.js` | 36.5 |
| `src/i18n.js` | 27.9 |
| `src/catalog.js` | 22.8 |
| icons (SVG) | 19.5 |
| Capacitor (core and three plugins) | 15.0 |
| `src/logic.js` | 6.0 |
| `pills.js`, `checks.js`, `store.js`, `packview.js` | 2.6 |
| **`www/app.js`** | **130.4 (gzip 38.2)** |

`www/styles.css` is 31.8 KB (gzip 6.8). The font is 95.8 KB.

### Page measurements

`shots/00-baseline/measure.json`, the first of three runs:
- DOM nodes, Today / Calendar / History / Settings: 137 / 200 / 149 / 134; History with 30 packs: 490.
- Layout shift: 0.
- No frames dropped when changing tab.
- Scrolling History with 30 packs: 0–1 frames dropped.

## Map of `app.js`

963 lines, in this order: imports and icons, helpers (names, escaping, errors, snackbar), storage, reminders, actions,
event listeners, `render()`, the four pages, the pack sheet helpers, the dialogs, startup.

Its 13 mutable module variables:

| Variable | Holds | Written by | Read by |
|---|---|---|---|
| `state` | the diary | `boot`, answers, actions, import | almost everything |
| `T` | the texts of the language | `applyLang` | every view and message |
| `ui` | tab, month, selected day, open dialog, sheet draft, pending pill, … (14 fields) | actions, `render` (`fresh`) | views, dialogs, actions |
| `shownTab` | the last tab drawn | `render` | `render` (page fade) |
| `unreadable` | raw text of unreadable saved data | `load`, `unreadableYes` | Backup sheet |
| `calSlide` | direction of the month animation | `goMonth` | `calendarView` (reads and clears) |
| `notif` | notification permissions | permission checks | Settings, reminders |
| `toastTimer`, `undo` | snackbar timer, packs before the last delete | `toast`, `delYes`, `dropUndo` | snackbar, `undoDel` |
| `saveQueue`, `schedQueue` | chains of saves and of reschedules | `persist`, `reschedule` | the same |
| `viewT` | a View Transition is running | `setTab` | `render` |
| `swipe` | the touch start on the calendar | touch events | touch events |

The views read `state`, `ui`, `T`, `notif` and `unreadable` directly. Phase 4 passes them in a context, so the
views can run in Node.

## HTML built from strings

`app.js` has 148 `${…}` interpolations, and all of them end in `innerHTML`. They come from four sources:

| Source | Examples | How it gets in |
|---|---|---|
| Texts of the app | `T.*` | as they are (they are in the code) |
| Numbers | days, counts, day numbers | as they are |
| Dates formatted from numbers | `T.fmt(n)` and the like | as they are |
| **Data from storage or a pasted backup** | pack starts, pill ids, reminder time, language, unreadable text, the backup JSON | pill names and ids, time, JSON and unreadable text through `esc()`. **Pack starts (`data-start="${b.start}"`, `ui.delStart`) go in without `esc()`.** |

The pack starts are safe today only because `normalizeState` in `logic.js` keeps only packs whose start is a date
(`YYYY-MM-DD`). Phase 5 tests this with a crafted backup.

## Checks

- `npm test`: ok
- `npm run build`: ok
- `npm run test:e2e`: 30 of 30 snapshots identical, 15 of 15 flows passed
- `node scripts/shots.mjs --a11y`: every control has a name and a 48 px target, no overflow, no errors
- `node scripts/shots.mjs <scratch folder>`: 4 variants × 15 scenes, no overflow, no console errors

**Screenshots are not committed in this work.** Every phase keeps the DOM byte-identical, checked by the snapshots, so
its screenshots would be the same as the redesign's (`docs/design/shots/07-polish/`). The screenshot run is still done
in every phase, for overflow and console errors, into a folder outside the repository. A phase that changes the
DOM on purpose commits its screenshots.
