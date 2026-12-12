# Phase 2: targeted rendering

Branch `optimize-02-render`. After Phase 1, most of the time left was in the DOM itself: History with 130 packs builds
about 1900 elements. A profile without throttling measured 6.6 ms of script (mostly parsing the HTML) and 12.8 ms of
style and layout. Three changes deal with it, and the DOM on screen stays the same.

## What changed

**`render()` puts on screen only what changed (`src/app.js`).** It keeps the HTML it last put on screen, for the page
and for the dialog.
- If the page is unchanged, it is not built again. Opening or closing a sheet over 130 packs no longer rebuilds the
  list, and tapping the tab already open does nothing.
- If only the dialog changed, the old one is removed and the new one appended. The result is the same as building
  the page and the dialog together: the snapshots check it.
- A closed dialog is always built again (after Esc, for example), so a sheet opened again starts empty as before.

Something did change, on purpose: a page that is not rebuilt keeps what the user typed in it and its focus.

**A tapped calendar day is updated in place.** `dayCell()` now holds the classes and the spoken description of one
day, and both `calendarView` and the new `selectDay()` use it. A tap changes the two cells and the details under the
grid, and removes the month-slide class, which a render would also drop. The end result is what a full render would
draw: a flow checks it after four taps. This changes one behaviour, on purpose: **focus stays on the tapped day**.
Before, the whole grid was rebuilt and focus fell back to the page, so a TalkBack or keyboard user lost their place.
The details paragraph is a live region, and it is now updated instead of being replaced, so its announcement is
more reliable.

**History lays out only the rows near the screen (`src/styles.css`).** `.has-fab .ruled > .li` (the History rows)
gets `content-visibility: auto` with an estimated height of 80 px, which the browser replaces with the real height
once a row has been drawn.
- `content-visibility` clips whatever spills out of a row. Without a margin, the screenshots showed the focus ring of
  the delete button cut and the row flash narrowed. `overflow-clip-margin: 24px` leaves room for both. The rule sits
  inside `@supports (overflow-clip-margin: 1px)`, so a WebView that does not support the margin lays out every row as
  before.
- It is not applied to Settings, which uses the same lists: there it raised the layout shift from 0 to 0.041.
- A test scrolled History with 130 packs down and back up: no layout shift, and the same page height.

## New checks

- **Calendar flow.** After four taps (today, a past day, the expected period, another day), the calendar card must
  be the same HTML that a full render draws, and focus must stay on the tapped day.
- **New flow, "a sheet opens over the page without building it again, and opens empty again".** A mark set on a
  History row survives opening the sheet. A date typed in the sheet is gone after Esc and opening it again. Cancel
  removes the dialog and gives focus back to the FAB.
- **Screenshots.** The 68 screenshots of this phase (4 variants × 17 scenes) were compared pixel by pixel with those
  of Phase 1: all identical.
- **Focus ring and flash.** Compared with and without `content-visibility` in both themes: the ring is whole, with
  only anti-aliasing differences.

## Before and after

Phase 1 build and this phase's build, back to back, `node scripts/shots.mjs --render` (tap to layout, CPU 4×, median
of 30). Two actions were added to the script in this phase; the old build was measured with them too.

| Action | Before | After |
|---|---|---|
| Today, 6 packs (tap the open tab) | 11.6 ms | 3.5 ms |
| Today, 130 packs (tap the open tab) | 12.4 ms | 4.3 ms |
| History, 130 packs (tap the open tab) | 125.2 ms | 10.2 ms |
| **Calendar, tap a day** | **19.5 ms** | **3.5 ms** |
| Calendar, next month | 19.6 ms | 20.9 ms (a full render, as before; within the spread between runs) |
| Settings (tap the open tab) | 12.7 ms | 3.4 ms |
| **History with 130 packs, open or close the add sheet** | **133.1 ms** | **30.3 ms** |
| **Today and History in turn, 130 packs** | **107.3 ms** | **38.2 ms** |

The roadmap's target was a calendar tap under 15 ms: it is 3.5 ms.

Page measurements (`shots/02-measure.json`):
- layout shift 0 in all four sections;
- scrolling History with 30 packs, 0 frames dropped;
- the bundle grows by 1.3 KB minified (131.7 KB, gzip 38.7 KB), for `dayCell` and `selectDay`;
- the CSS grows by 0.2 KB.

## Checks

- `npm test`: ok
- `npm run test:e2e`: 34 of 34 snapshots identical, 17 of 17 flows passed
- `node scripts/shots.mjs --a11y`: 1542 controls, ok
- Screenshots: no overflow, no console errors, identical to Phase 1
