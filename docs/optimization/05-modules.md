# Phase 4: the structure of `app.js`

Branch `optimize-04-modules`.

## What changed

**`app.js` split by responsibility.** The blocks were moved as they were, without rewriting them:

| File | Lines | What it holds |
|---|---|---|
| `src/icons.js` | 39 | the SVG icons, with their attributes added once when the app starts; `icon(name)` |
| `src/views.js` | 298 | the four pages and the first-launch screen as HTML, plus `dayCell` and `dayDetailHtml` for the calendar |
| `src/dialogs.js` | 146 | the sheets and dialogs as HTML, and the helpers of the pack sheet (`sheetReg`, `outField`, `overlapWarn`…) |
| `src/reminders.js` | +18 | now also registers the channel and buttons (`registerTexts`) and reads the permissions (`readPermissions`) |
| `src/app.js` | 974 → 511 | state, events, saving, `render()`, notifications plumbing, startup |

**How the views get their data.** The roadmap asked for views as `ctx => html`. They read instead a context that
`render()` sets with `useContext({ state, ui, T, notif, unreadable, native, slide })` before building. The reason:
the views call each other and the dialog helpers in about 40 places, and passing `ctx` through every call would have
rewritten them instead of moving them. The result is the same for testing: `views.js` and `dialogs.js` have no DOM
access, so they can run in Node after a `useContext` call. Every change to `state` goes through `persist()`, which
calls `render()`, so the handlers that use the sheet helpers always find the current context.

**Cleanups:**
- The two inline styles became CSS rules on existing selectors: `.setup .page-head { padding: 0 }` and
  `gap: 0` in `.cal-head .row`. This is the only change to the DOM (4 snapshots, see below).
- `reducedMotion()` replaces the two copies of the `prefers-reduced-motion` check. It is a function, not a constant:
  the setting can change while the app is open.
- Named constants: `TOAST_MS` and `TOAST_ACTION_MS` (4.5 and 8 s), `FAB_SHRINK_PX` (24), `SWIPE_PX` and `SWIPE_MS`
  (48 px, 800 ms). The 60 reminders and the 15 s were already named in `reminders.js` (Phase 3).
- `calendarView` had an unused `const C = T.cal`: removed. `dialogs.js` used the `$` helper of `app.js`: it now calls
  `document.getElementById` itself.

## Decisions

**`app.js` is at 511 lines, not under 400.** What is left is what the roadmap assigns to it: state, events, saving
and `render()`. The largest block is the `actions` object (126 lines): the handlers of every button. Moving it out
would need `render`, `persist`, `toast` and the dialog functions in another file, so a module that imports from
`app.js` and is imported by it. That is more coupling, not less. The target is not met; the split is.

**The order of the imports in `app.js` is chosen for compression.** After the split, `www/app.js` gzip grew from
39,698 to 40,080 bytes: the same code (+341 bytes minified) in a different order compresses worse. The bundle has the
modules in import order, so the order changes which repeated strings fall in the 32 KB window of gzip. Of 480 orders
tried (random restarts with swaps), the smallest gives 39,635 bytes, 63 under Phase 3. It does not change behaviour:
every module only defines functions and constants when it loads. Phase 6 changes the bundle and will check it again.

## Declared DOM change

The `style="padding:0"` of the setup heading and the `style="gap:0"` of the calendar buttons are gone, and the same
values come from the CSS. The snapshots `it-setup`, `en-setup`, `it-calendar` and `en-calendar` were updated in a
separate commit; their diff is only those two attributes. The 68 screenshots (17 scenes × 4 variants: Italian light,
English dark, 360 px, 200% text) are **pixel-identical** to Phase 3.

## Before and after

Old build and new build measured back to back, CPU 4×, median of 30 (`shots/04-render.json`):

| Action | Before | After |
|---|---|---|
| Today, 6 packs | 3.5 ms | 4.0 ms |
| Today, 130 packs | 4.5 ms | 4.3 ms |
| History, 130 packs | 9.4 ms | 9.6 ms |
| Calendar, tap a day | 2.8 ms | 3.3 ms |
| Calendar, next month | 21.7 ms | 19.7 ms |
| Settings | 3.3 ms | 3.1 ms |
| History 130, open and close the add sheet | 31.2 ms | 33.7 ms |
| Today and History in turn, 130 packs | 34.7 ms | 37.7 ms |

All within the spread between runs (the slowest runs overlap). Also measured (`shots/04-measure.json`):

| | Phase 3 | Phase 4 |
|---|---|---|
| `www/app.js` | 134,991 B (gzip 39,698) | 135,332 B (gzip 39,635) |
| `www/styles.css` | 32,736 B (gzip 7,045) | 32,770 B (gzip 7,055) |
| First contentful paint | 336–388 ms | 268–300 ms |
| CLS (four pages) | 0 | 0 |

## Tests

- `scripts/test-logic.mjs`: `registerTexts` passes the channel id, the texts of the language and the three button
  sets, and does not throw when the plugin fails; `readPermissions` returns the two values, or `unknown` when the
  plugin fails.

## Checks

- `npm test`: ok
- `npm run test:e2e`: 34 of 34 snapshots identical (after the declared update), 17 of 17 flows passed
- `node scripts/shots.mjs --a11y`: 6 settings × 17 scenes, 1542 controls ok
- Screenshots: no overflow, no console errors, pixel-identical to Phase 3
