# Phase 1: algorithms

Branch `optimize-01-checks`. Two changes, both found by the profile of Phase 0. Neither touches `logic.js`.

## What changed

**Overlap checks in one pass (`src/checks.js`).** The check of overlapping packs compared every pack with every other
one, and did it on every render: the count on Today, each History row, the "Open History" button.
`overlapsOf(blisters)` now finds, in one pass over the packs sorted by date, the pack each one overlaps. It returns a
Map from the pack to that start. The pass relies on two facts:
- an earlier pack can only reach a later one within its own active tablets, so the search back stops after the
  longest run of active tablets in the diary;
- forwards, only the next start can be reached.

`overlapCount` and `newestOverlapping` keep their names and results and use it. History reads the map once per
render instead of calling `overlappingPack` per row. `overlappingPack` stays as it was for the single check of the
pack sheet (one date against the diary).

**Date formatters made once (`src/i18n.js`).** `date()` called `toLocaleDateString`, which builds a new `Intl`
formatter on every call. History formats four or five dates per row. Each format (`fmt`, `fmtLong`, `fmtFull`,
`monthTitle`, the weekdays) now has its own `Intl.DateTimeFormat`, created once when the texts of a language are
built. The output is the same: the snapshots are identical.

## New checks

- `scripts/test-logic.mjs`: 1000 random diaries (up to 24 packs in 400 days, active runs from 7 to 84, missing
  regimens, two packs on the same day, ties at equal distance, broken entries). For each pack, `overlapsOf` must give
  what `overlappingPack` gives, and the count and the newest flagged pack must match the old definitions. Reversing
  the tie rule on purpose makes it fail on the second diary.
- Two new scenes, `overlap-today` and `overlap-history`: the sample diary plus a pack typed with the wrong date. Their
  snapshots were recorded with the **old** code (the changes put aside with `git stash`), then the new code was checked
  against them. Now 34 scenes per language.
- A new flow, "overlap hint opens History on the newest flagged pack": the hint names 3 packs, the button opens
  History with focus on the edit button of 1 November, and there are 3 warnings. It passed on the old code and passes
  on the new one: 16 flows.

## Before and after

Old and new builds measured back to back with `node scripts/shots.mjs --render`. Tap to layout, CPU 4×, median of 30.

| Action | Before | After |
|---|---|---|
| Today, 6 packs | 11.7 ms | 10.7 ms |
| **Today, 130 packs** | **46.6 ms** | **10.7 ms** |
| **History, 130 packs** | **359 ms** | **122 ms** |
| Calendar, tap a day | 35.6 ms | 17.6 ms |
| Calendar, next month | 34.3 ms | 19.2 ms |
| Settings | 12.3 ms | 11.8 ms |

`node scripts/bench.mjs` (desktop, ms per call):

| Packs | All History rows, one check per row | All History rows, `overlapsOf` | `overlapCount` before → after |
|---|---|---|---|
| 6 | 0.02 | 0.004 | 0.03 → 0.004 |
| 30 | 0.50 | 0.02 | 0.78 → 0.03 |
| 130 | 13.3 | 0.10 | 14.0 → 0.10 |

The roadmap's target was under 0.5 ms with 130 packs; the result is 0.10 ms. The bundle grows by 0.5 KB (130.4 →
130.9 KB minified).

History with 130 packs still takes 122 ms: almost 2000 elements are built at each render. Phase 2 looks at it.

## Checks

- `npm test`: ok, with the equivalence test
- `npm run test:e2e`: 34 of 34 snapshots identical, 16 of 16 flows passed
- `node scripts/shots.mjs --a11y`: ok
- Screenshots of 4 variants × 17 scenes (outside the repository): no overflow, no console errors
