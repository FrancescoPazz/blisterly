# Phase 6: performance

Branch `redesign-06-performance`. Measured with `node scripts/shots.mjs --measure <file>`, the same script and the
same settings as in phase 0. Headless Chromium, Pixel 7 profile, CPU slowed 4×, fixed date 15 November 2026,
diary of 6 packs. The raw numbers are in `shots/00-audit/measure.json`, `shots/05-motion/measure.json` and
`shots/06-performance/measure.json`.

## What changed

| Change | How |
|---|---|
| Font subset | `scripts/subset-font.py` (Python, fonttools + brotli) builds `src/fonts/roboto-flex.woff2` from the full Roboto Flex in `node_modules`. It keeps the axes the app moves, in the ranges it uses: wght 400–750, wdth 75–100 % (`--condensed` 78 %, `--narrow` 88 %), GRAD −50–0 (dark theme), opsz whole range (automatic, text zoom can reach 128 px). It pins slnt and the eight parametric axes (XOPQ, YOPQ, XTRA, YTUC, YTLC, YTAS, YTDE, YTFI) at their defaults. It keeps Basic Latin, Latin-1 and the punctuation of the strings (– — ‘ ’ “ ” • … ‹ › € −); it also asks for Latin Extended-A, but the package's Latin file does not contain it, and Italian and English do not need it. The file is committed, so `npm run build` does not need Python. `@font-face` now declares `font-weight: 400 750; font-stretch: 75% 100%`. |
| Minified build | `scripts/build.mjs` minifies `app.js` (esbuild, as before but with `minify: true`) and also passes `styles.css` through esbuild with `minify` and **no target**, so nothing modern gets rewritten. Checked on the output: `linear()`, `color-mix()`, `@supports`, the View Transitions rules, `animation-timeline`, `font-stretch`, `font-variation-settings` and `prefers-reduced-motion` are all still there. |
| Icons | The SVGs were already inline, imported one by one, so the bundle only carries imported icons. One of them, `water_drop`, was no longer used after phase 4 and is gone: 31 icons, all used. A `<symbol>` sprite would save little, because the bundled paths compress well. The only icons repeated in the DOM are edit and delete in History (two per row), so a sprite was not worth adding. |
| Unused CSS | `.card.high`, `.li-t` and `.loading` were removed (not used since the redesign). Durations and radii that were written in numbers now use their tokens (`--dur-m` for the month slide, `--dur-l` for the pocket, `--shape-xs` for the legend). The tokens `--shape-s`, `--md-sys-color-on-secondary` and `on-tertiary` stay: they are part of the scale shown in `system.html`, and the minified file is smaller than the phase 0 one anyway. |
| Selectors | 349 selectors. All use classes, with at most one child or sibling combinator. The only `:has()` is the red field label, and without it the label just stays grey (the field still shows the error). There are no descendant chains to rewrite. |
| Layout thrashing | `render()` no longer forces a layout (the `void app.offsetWidth` was removed in phase 5). The two layout reads left are outside rendering: `toast()` reads `offsetWidth` once, between hiding and showing the snackbar, so that TalkBack announces it again and its entry animation restarts. The `ResizeObserver` on the bar reads `offsetHeight` inside its callback, when the layout has already been computed. Scrolling reads only `scrollY`. |

## Before and after

| Metric | Phase 0 (before the redesign) | Phase 5 (before this phase) | Phase 6 |
|---|---|---|---|
| `app.js` | 187.1 KB (gzip 44.7) | 189.4 KB (gzip 45.5) | **130.4 KB (gzip 38.2)** |
| `styles.css` | 33.4 KB (gzip 7.2) | 40.2 KB (gzip 9.1) | **31.7 KB (gzip 6.8)** |
| Font | 318.8 KB | 318.8 KB | **95.8 KB** |
| Total of `www/` | 540 KB | 549 KB | **259 KB** (−52 %) |
| First contentful paint (median of 7) | 360 ms | 356 ms | **284–296 ms** (3 runs) |
| DOM nodes: Today / Calendar / History / Settings | 132 / 212 / 149 / 128 | 137 / 200 / 149 / 134 | 137 / 200 / 149 / 134 |
| DOM nodes, History with 30 packs | 490 | 490 | 490 |
| Layout shift | 0 | 0 | 0 |
| Tap to next frame: Calendar / History / Settings | 78 / 39 / 46 ms | 17 / 11 / 10 ms | 20–25 / 11–13 / 10 ms |
| Tab change, frames dropped | 0 | 0 | 0 |
| Scrolling History with 30 packs, frames dropped | 0 | 0 | 0 |
| Month slide: worst frame, frames dropped | 33 ms, 1 | 33 ms, 1 | 33–50 ms, 1–2 |
| Sheet opening: worst frame, frames dropped | 50 ms, 1 | 50 ms, 1 | 50–67 ms, 1–2 |

The total of `www/` does not count the Capacitor files that Android adds. Tap-to-frame has been low since phase 5
because the tab change goes through a View Transition: the first frame after the tap is the old picture, kept while
the new page is ready, so the number is not comparable with phase 0's. The worst frames of the month slide and of the sheet vary
between runs. To check that they did not get worse, the phase 5 build and the phase 6 build were measured two
times each, one after the other on the same machine. Phase 5 gave 33 / 33 ms and 67 / 50 ms; phase 6 gave
33 / 33 ms and 67 / 50 ms. These frames are the first one of each animation, the one that builds the new content, and
they are the same with and without this phase's changes. No metric got worse, so nothing was reverted.

## Checks

- `npm test` and `npm run build` pass.
- Screenshots of the minified build with the subset font, 4 variants × 15 scenes, in `shots/06-performance/`: no
  horizontal overflow, no console errors. A pixel comparison with phase 5 gives the same sizes for every page. The
  only differences are a few hundred pixels at the edges of some large glyphs (the instanced font rounds a few
  points differently); the text is the same and wraps the same, also at 200 %.

## Regenerate the font

```sh
pip install fonttools brotli
python scripts/subset-font.py
```

Run it again if a string gets a character outside the list above (for example a new language) or if the CSS uses a weight
or a width outside the ranges kept.
