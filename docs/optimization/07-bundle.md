# Phase 6: the weight of the bundle

Branch `optimize-06-bundle`.

## What changed

**Icons prepared at build time.** A small esbuild plugin in `scripts/build.mjs` (`svgIcons`) loads each Material
Symbol and:
- removes `xmlns`, `width` and `height`. The icons are inline HTML, where `xmlns` is not needed, and the CSS gives
  every `.i` its size;
- adds `class="i" aria-hidden="true" focusable="false"`.

The app used to add those attributes to all 31 icons at every start. `icon()` is now a lookup. `build.mjs` exports
the bundle options (`APP`), so `scripts/bench.mjs` measures the same file.

**Compact catalog.** `scripts/catalog-format.mjs` writes `src/catalog.js` with one array per pill instead of an
object with named keys:
- the AIFA leaflet link is kept as its two numbers;
- the 13 combinations of active ingredients are written once;
- the flags (progestogen only, multiphasic, break, period can be delayed, 24-hour window) are one number.

The app rebuilds the same objects once when it loads, in the same key order. A link in another form is kept whole,
and a value the format does not know stops the generator with its pill id instead of writing a wrong catalog.

The existing catalog was converted from the file itself, without network. The decoded list was compared with the old
one before the old file was replaced: equal, key order included. `npm run pills` now writes the new format.

**Texts not split.** Evaluating `i18n.js` with both languages costs about 9–30 ms at CPU 4× in a blank page. The
spread between runs is wide, and Italian alone is within that spread: minima of 9.6 against 9.3 ms, 20.8 against
21.0, 16.0 against 13.0. One file per language would add a request and an asynchronous start, for a gain that cannot be
told apart from noise. Not done, as the roadmap allows.

## Declared DOM change

The SVG icons lose `xmlns="http://www.w3.org/2000/svg" width="48" height="48"`. All 34 snapshots were updated in a
separate commit. Their 588 changed lines are identical once those three attributes are removed from the old ones.
The 68 screenshots are **pixel-identical** to Phase 5.

## Before and after

`node scripts/bench.mjs`, bytes in the minified bundle:

| Part | Before | After |
|---|---|---|
| `catalog.js` | 23,300 | 5,547 |
| icons (SVG) + `icons.js` | 20,513 | 20,040 |
| everything else | unchanged | unchanged |

`node scripts/shots.mjs --measure`, old build and new build back to back:

| | Before | After |
|---|---|---|
| `www/app.js` | 135,332 B | 117,106 B (−13%) |
| gzip | 39,635 B | 39,179 B (−456 B) |
| First contentful paint (median of 7) | 320 ms | 320 ms |
| CLS (four pages) | 0 | 0 |

The gzip saving is small because gzip already compressed the repeated keys well. The 18 KB less to parse do not show
in the first paint on desktop with CPU 4×. They may on a slow phone: to check there. Render times
(`shots/06-render.json`) are unchanged within noise.

## Tests

`scripts/test-logic.mjs`:
- decoding the text written for the catalog gives the catalog back, key order included;
- the same for a link in another form, a missing link, and a progestogen-only multiphasic pill with a 24-hour window;
- unknown values (a 36-hour window, an ingredient containing `+`) stop the generator.

Swapping two flags in the decoder makes the test fail.

## Checks

- `npm test`: ok
- `npm run test:e2e`: 34 of 34 snapshots identical (after the declared update), 19 of 19 flows passed
- `node scripts/shots.mjs --a11y`: ok
- Screenshots: no overflow, no console errors, pixel-identical to Phase 5
