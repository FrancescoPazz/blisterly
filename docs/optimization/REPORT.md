# Optimization of Blisterly's code: final report

The roadmap in `roadmap.md` was carried out in nine phases (0–8), without stopping for questions, as it asked. Every
phase has its own branch and its own document in this folder. The work was done on the branch `optimize`, created
from `redesign`. It was tried on a phone and merged into `main` through `redesign` (PR #6, then PR #5). To see the
whole change: `git diff redesign..optimize --stat`.

The rule over everything was **the same behaviour**. Two safety nets were built first:
- DOM snapshots of 15 scenes in two languages (17 by the end), compared byte for byte;
- 15 user flows in Chromium (19 by the end).

Every phase passed both. The DOM changed only twice, and on purpose, each time in a separate commit:
- Phase 4: two inline styles became CSS;
- Phase 6: icons without `xmlns`, `width` and `height`.

In both cases the screenshots stayed pixel-identical.

## What was done

| Phase | Result | Document |
|---|---|---|
| 0. Baseline | The DOM snapshots and the user flows (`scripts/test-e2e.mjs`). Render times with CPU 4× (`shots.mjs --render`). Module sizes and timings of the calculations (`scripts/bench.mjs`). A profile: dates were half of History's time, overlap checks most of Today's. | `01-baseline.md` |
| 1. Algorithms | Overlap checks in one sorted pass (`overlapsOf`) instead of one scan per pack, tested against the old function on 1000 random diaries. Date formatters made once per language instead of at every call. | `02-checks.md` |
| 2. Targeted rendering | An unchanged page is not built again, and an open sheet is not rebuilt with its page. A calendar tap updates two cells in place. History rows use `content-visibility` with `@supports`. | `03-render.md` |
| 3. Reminders | The list of notifications moved to `src/reminders.js`, tested in Node. Unchanged reminders are not cancelled and scheduled again. | `04-reminders.md` |
| 4. Modules | `app.js` (974 lines) split into `views.js`, `dialogs.js`, `icons.js` and the rest of `reminders.js`. Named constants. Inline styles moved to CSS. | `05-modules.md` |
| 5. Safe HTML | Every interpolation classified; no hole. Two flows import data built to inject HTML, and they fail when an `esc()` is removed. | `06-escaping.md` |
| 6. Bundle | Icons prepared by an esbuild plugin. The pill catalog in a compact form, converted without network and checked equal. The texts not split (no measurable gain). | `07-bundle.md` |
| 7. Tools | `npm run check` runs every check. `scripts/unused.mjs` finds unused exports and texts. The READMEs list the new files. | `08-tooling.md` |
| 8. Report | This file. | |

## Main decisions and why

- **Old and new builds measured back to back.** The same measurement varied by up to 50% between runs hours apart,
  so every before/after pair in these documents comes from two builds measured one right after the other. The old
  build is made from `git stash`. A single number on its own is not compared with one from another day.
- **`content-visibility` only on History rows.** On Settings it caused a layout shift (CLS 0.041). Without
  `overflow-clip-margin` it clipped focus rings and the row flash, so it is used only where the browser supports that
  property.
- **The views read a context set by `render()`** (`useContext`), instead of the `ctx => html` functions the roadmap
  described. They call each other in about 40 places; passing `ctx` through all of them would have rewritten the code
  instead of moving it. They still have no DOM access.
- **`app.js` stays at 513 lines** instead of under 400. What is left is state, button handlers, saving and drawing.
  Moving the handlers out would make two modules import each other.
- **The order of the imports in `app.js` is chosen for compression.** The split had made gzip 382 bytes larger with
  the same code. Of 480 orders tried, the one in use was the smallest. It was tried again at the end with the new
  catalog, and was still the smallest.
- **No escaping added in Phase 5.** Dates, time, language and the custom regimen are checked by `normalize` before
  any use. The only free text, the pill id, was already escaped everywhere. The tests now hold that.
- **Texts not split by language.** One language alone was not measurably faster to load, and it would have added a
  request and an asynchronous start.
- **The GitHub workflow is unchanged.** The browser checks download a browser on every run. They run locally with
  `npm run check`.
- **`logic.js` was not touched**, as the roadmap required.

## Before and after

`redesign` and `optimize` built and measured back to back on 2026-12-12, CPU 4×, median of 30 taps
(`shots/08-final-render.json`):

| Action | `redesign` | `optimize` |
|---|---|---|
| Today and History in turn, 130 packs (a full page build each time) | 320.5 ms | 35.3 ms |
| History 130 packs, open and close the add sheet | 368.1 ms | 30.9 ms |
| Calendar, tap a day | 35.6 ms | 3.3 ms |
| Calendar, next month | 35.9 ms | 22.0 ms |
| Tap on the tab already open: Today 6 packs / Today 130 / History 130 / Settings | 13.7 / 59.2 / 373 / 13.1 ms | 3.3 / 4.3 / 10.5 / 3.3 ms |

The last row taps the tab of the page on screen. Since Phase 2 an unchanged page is not built again, so for
`optimize` it measures the computing and the comparison, not the DOM. The first row is the fair measure of a full
build of History.

`shots/08-final-measure.json`, `shots/08-final-bench.json`:

| | `redesign` | `optimize` |
|---|---|---|
| `www/app.js` | 133,533 B | 117,106 B (−12%) |
| `www/app.js` gzip | 39,114 B | 39,179 B (+65 B) |
| `www/styles.css` gzip | 6,987 B | 7,055 B (+68 B) |
| First contentful paint, median of 7 | 416 ms | 348 ms |
| CLS, four pages | 0 | 0 |
| DOM nodes per page | the same | the same |
| Overlap checks for Today, 130 packs (Node, desktop) | 14.0 ms | 0.10 ms |
| Overlap flags for all of History, 130 packs (Node, desktop) | 14.3 ms | 0.07 ms |
| `app.js` | 974 lines | 513 lines, plus `views.js` 298, `dialogs.js` 146, `icons.js` 38 |
| User flows / snapshot scenes | none | 19 / 17 × 2 languages |

The compressed size is the one number that did not go down: +65 bytes. The compact catalog saved 456 bytes, but the
code added for the targeted rendering and the reminder comparison cost a little more. The uncompressed bundle, which
the WebView parses, is 16 KB smaller. The CSS grew by the `content-visibility` rule.

## Open problems

- **Tried on one phone only.** A debug build was installed on a Galaxy S22 with Android 16 and tried there before
  the merge. The measurements come from desktop Chromium with CPU throttling; the numbers of a real Android 7
  WebView will be different.
- **`overflow-clip-margin` with `content-visibility`.** It could not be confirmed from which Chrome version the margin
  also applies to the paint containment of `content-visibility`. Where it does not, a focus ring on a History row
  could be clipped at the row's edge. The rule is inside `@supports (overflow-clip-margin: 1px)`, so WebViews without
  the property get no `content-visibility` at all.
- **Reminders:**
  - the first reschedule after a launch is still a full one, because what was scheduled is remembered only in
    memory;
  - `getPending` is still called at every check.

  Comparing with what Android returns as pending would avoid both, but the date format the plugin returns can only be
  checked on a phone.
- **The compressed bundle is 65 bytes larger than at the start** (see above). Of everything measured, it is the only
  number that went up.
- **`app.js` above the 400-line target** (see decisions).
- Nothing was reverted after failed attempts, so there is no `KNOWN-ISSUES.md` for this work.

## What to try on a phone

1. **History with many packs:** import a long backup, scroll History, and move with TalkBack or a keyboard through
   the rows. Focus rings must not be cut off. Look for any jump while scrolling.
2. **Calendar:** tap days, change month with the arrows and with a swipe. TalkBack must stay on the tapped day.
3. **Reminders:**
   - answer a question, close the app and reopen it: the reminders must stay;
   - change language and reminder time: the notifications must follow;
   - use "Test notification".
4. **Pill picker:** open it and search. The list now comes from the compact catalog: names, ingredients and the
   leaflet link of a few pills must be right.
5. **Start time:** the first screen should appear as quickly as before or quicker.

## Branches and commits

All merged with `--no-ff` into `optimize` after the checks passed. The phase branches stayed local; only `optimize`
was pushed, for PR #6:

| Branch | Content |
|---|---|
| `optimize-roadmap` | the roadmap (merged into `redesign` before this work began) |
| `optimize-00-baseline` | snapshots, user flows, measurements |
| `optimize-01-checks` | overlap checks in one pass, cached date formatters |
| `optimize-02-render` | targeted rendering |
| `optimize-03-reminders` | `reminders.js`, reminders scheduled only when they change |
| `optimize-04-modules` | the split of `app.js` |
| `optimize-05-escaping` | tests with hostile data |
| `optimize-06-bundle` | icons at build time, compact catalog |
| `optimize-07-tooling` | `npm run check`, `unused.mjs`, READMEs |
| `optimize-08-report` | this report |

Count the commits with `git rev-list --count redesign..optimize`. List them with
`git log --oneline redesign..optimize`.
