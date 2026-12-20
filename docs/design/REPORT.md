# Redesign of Blisterly: final report

The redesign was done in eight phases, without stopping for questions, as the brief asked. Every phase has its own
branch and its own document in this folder. The work was done on the branch `redesign`, from `main` at `d33cdb8`. It
was tried on a phone and merged into `main` with PR #5, together with the code optimization (PR #6). To see the
whole change: `git diff d33cdb8..redesign --stat`.

## What was done

| Phase | Result | Document |
|---|---|---|
| 0. Audit | Screenshots of every screen, sheet and dialog in 4 variants. Size and speed measurements. The accessibility baseline. Ten visual problems. A screenshot and measurement script (`scripts/shots.mjs`, Playwright). | `01-audit.md` |
| 1. Research | Material 3 Expressive, Roboto Flex, Android WebView limits, health and period-tracking apps, data visualisation for cycles, accessibility. With sources. | `02-research.md` |
| 2. Directions | Three directions with working mockups of Today and Calendar: Lamina, Quaderno and Orbita. A score table and a choice. | `02-directions.md`, `directions/` |
| 3. Design system | "Carta e lamina" tokens (colour, type, shape, space, elevation, motion) and components in `src/styles.css`. A component page (`system.html`). The contrast test extended to `color-mix()` (ROADMAP item 5). | `03-system.md`, `system.html` |
| 4a–4g. Screens | Navigation, Today (the pack drawn as a foil blister), Calendar (bars under the days, facts solid and predictions dashed), History, Settings in three groups, sheets and dialogs, first launch and empty states. | DEVLOG entries, `shots/04*/` |
| 5. Motion | View Transitions where available, a tablet "pop" with a spring, a FAB label that slides, transform and opacity only, everything off with reduced motion. | `05-motion.md` |
| 6. Performance | Roboto Flex cut to Latin and the axes used, minified build, unused icon and rules removed. | `06-performance.md` |
| 7. Polish | Launcher icon, splash and notification icon redrawn with the new mark and palette. Notification colour aligned. Fallbacks for older WebViews. An accessibility pass over every scene. README screenshots, logo and text updated. | this report |

## Main decisions and why

- **"Carta e lamina" (paper and foil).** It combines the calm tone and information design of Quaderno (warm paper and
  ink neutrals, hairline lists, an agenda for upcoming dates) with Lamina's blister. The pack is the one object
  the user looks at every day, so it is the only raised, shaded element. Scores: Lamina 25, Quaderno 26, Orbita 19.
- **One berry accent, `#962a4b`** (dark `#f0a0b4`), in the family of the old `#A92D58` so that the app still feels
  like itself. Pink is no longer a surface colour. A muted ochre marks skips and warnings.
- **Material 3 structure kept, Material 3 look dropped.** The `--md-sys-color-*` role names, the bars, sheets and
  dialogs stay, so the code and the contrast test did not have to change shape. The values and shapes are new.
- **Roboto Flex used for real.** Condensed width for numbers and labels, automatic optical size, negative grade in
  the dark theme. No second font, because each font file costs offline weight.
- **Facts solid, predictions dashed.** This holds in the calendar, on Today and in History, so an expected date never
  looks like a recorded one.
- **Motion only where it explains something**: the section change, today's tablet, the sheet and the FAB. Everything
  is transform and opacity, with feature detection for View Transitions and `linear()`.
- **Branch names `redesign-NN-name` instead of `redesign/NN-name`.** Git cannot have a branch `redesign` and a branch
  `redesign/00-audit` at the same time, because one would be a file and the other a folder of the same name. The brief
  asked for both the integration branch `redesign` and branches `redesign/<fase>`, so the phase branches use a dash.
- **New dev dependency: `playwright`**, needed for the screenshots, measurements and checks the brief requires. No
  runtime dependency was added. The font and icon tools are Python scripts run by hand (fonttools, Pillow), and their
  output is committed, so `npm run build` does not need Python.
- `src/logic.js` and the calculation rules were not touched. Capacitor stays on 8.

## Before and after

| | Before (main) | After (redesign) |
|---|---|---|
| `www/` total | 540 KB | 259 KB |
| Font | 319 KB (all of Roboto Flex) | 96 KB (subset) |
| `app.js` | 187 KB, gzip 45 | 130 KB, gzip 38 (minified) |
| `styles.css` | 33 KB, gzip 7.2 | 32 KB, gzip 6.8 (minified) |
| First contentful paint, CPU 4× | 360 ms | 284–296 ms |
| DOM nodes Today / Calendar / History / Settings | 132 / 212 / 149 / 128 | 137 / 200 / 149 / 134 |
| Layout shift | 0 | 0 |
| Frames dropped while scrolling 30 packs | 0 | 0 |
| Contrast checks (`npm test`) | 25 rules, 16 pairs | 24 rules, 35 pairs, 3 `color-mix()` colours |
| Touch targets under 48 px | calendar arrows, History edit/delete, Settings buttons and fields | none (checked over 15 scenes × 6 settings, 1386 controls) |
| Text at 200 % | Today's hero 29 px off screen, nav buttons covered, clipped segmented control, cramped calendar and Settings rows | no overflow, every control reachable |

Measurements are made with `node scripts/shots.mjs --measure`, and the accessibility pass with
`node scripts/shots.mjs --a11y`. Details are in `01-audit.md` and `06-performance.md`. Screenshots of every phase,
taken in the same variants, are in `shots/`.

## Open problems

No change had to be reverted, so there is no `KNOWN-ISSUES.md`. Things that remain open:

1. **Tried on one phone only.** A debug build with the code optimization was installed on a Galaxy S22 with
   Android 16, next to the release app, and tried there before the merge. Old Android WebViews (before Chrome 111)
   were not tested on real hardware. Their fallbacks are in place: no View
   Transitions, `cubic-bezier` instead of `linear()`, a plain fill for the History row flash and `100vh` before
   `100dvh`.
2. **The measurements come from desktop Chromium with the CPU slowed down 4×,** not from a real low-end phone. The
   worst frames of the month slide and the sheet opening vary between 33 and 67 ms from run to run, both before and
   after the redesign.
3. **History still repeats edit and delete on every row.** They are quieter now, but a single action menu per row
   would need a new interaction, which this brief did not cover.
4. **"Elimina" in the error colour is close to the berry accent.** It passes contrast, but in the delete dialog the
   difference between "danger" and "primary" relies more on the label than on the colour.
   *Addressed on 2026-12-20:* the confirm that deletes is now a filled error-colour button with a bin icon.
5. **The time field follows the WebView's locale.** In the English screenshots it shows "09:30 PM". This is native
   behaviour of `<input type="time">` and did not change.
6. **The README screenshots were reduced to 256 colours with Pillow** after `shots.mjs --readme`, to keep the
   repository light. This step is not in the script.
## Branches and commits

Every phase branch was merged into `redesign` with `--no-ff` after `npm test` and `npm run build` passed. The phase
branches stayed local; only `redesign` was pushed, for PR #5:

`redesign-00-audit`, `redesign-01-research`, `redesign-02-directions`, `redesign-03-design-system`,
`redesign-04a-nav`, `redesign-04b-today`, `redesign-04c-calendar`, `redesign-04d-history`, `redesign-04e-settings`,
`redesign-04f-sheets-dialogs`, `redesign-04g-empty-onboarding`, `redesign-05-motion`, `redesign-06-performance`,
`redesign-07-polish`.

To list every commit with its merge: `git log --oneline --graph main..redesign`.
