# "Carta e lamina" implementation plan

**Goal:** apply the direction chosen in `02-directions.md` to the app, phase by phase, without changing what the app
does.

**Architecture:** the look lives in `src/styles.css`; markup is built by template strings in `src/app.js`. Phase 3
replaces the token layer and the shared components (so the whole app takes the new palette, type and shapes at
once); phase 4 changes the markup and layout of one screen per branch; phase 5 adds motion; phase 6 trims the font,
icons and CSS.

**Tech stack:** vanilla CSS and JS, esbuild, Playwright (screenshots only), Node test scripts.

**Spec:** `docs/design/02-directions.md` (decision), `docs/design/01-audit.md` (problems to fix).

## Global constraints

- `src/logic.js` does not change. No new runtime dependency. Nothing loaded from the network.
- Android 7+ WebView: any CSS newer than Chrome 90 (`linear()`, `:has()`, View Transitions, `@starting-style`,
  container queries, `color-mix()`) needs `@supports` or a fallback declared before it.
- Light and dark, Italian and English. WCAG AA (`npm test`), touch targets ≥ 48 px, TalkBack labels unchanged or better,
  `prefers-reduced-motion` respected, no horizontal overflow at 360 px and with text at 200 %.
- Keep the M3 colour role names (`--md-sys-color-*`): `scripts/test-contrast.mjs` reads them and `app.js` classes map to
  them. New roles get new names.
- Every phase: DEVLOG entry (What / Why / Files / Checks), ROADMAP line updated, screenshots in
  `docs/design/shots/<phase>/`, `npm test` and `npm run build` before the merge.

## Review focus

1. **Text at 200 %:** rows with a control on the right must wrap the control under the text, never squeeze the text.
   Checked by `shots.mjs` (`it-200`: no overflow, every tap reachable).
2. **Long packs (84 + 7)** on Today and in the calendar: the foil card must still fit 4 rows plus the "show all"
   button. Checked by the `long-pack` scene.
3. **Old WebViews:** no layout that only works with `:has()`, `gap` on flex (Chrome 84+, fine), `aspect-ratio` (Chrome
   88+, fine at target `chrome90`). Anything newer gets a fallback; checked by reading the CSS in phase 7.
4. **Dark theme mixed colours** (taken pill numbers, state layers): covered by the `color-mix()` extension of the
   contrast test in phase 3.
5. **Focus visibility** on the new shapes: every interactive element keeps a 3 px focus ring.

## Tasks

1. **Phase 3, tokens and components** (`src/styles.css`, `scripts/test-contrast.mjs`, `docs/design/system.html`,
   `docs/design/03-system.md`): new colour values under the M3 role names plus `--foil-*`, `--tablet-*`; type
   scale with width and grade; shape, space, elevation and motion tokens; restyled buttons (48 px), chips, list rows
   with hairlines and rounded-square avatars, fields, segmented control, sheets, dialogs, snackbar. The contrast test
   computes every `color-mix(in srgb, var(--x) N%, transparent)` used for text over its listed background and fails on
   an unlisted one. `system.html` links `../../src/styles.css`, so it always shows the real components.
2. **Phase 4a, nav:** top bar with a wordmark and the pill chip; nav bar on paper with a hairline and an ink
   indicator; nav height grows with the text.
3. **Phase 4b, Today:** status line (number + text, wraps at 200 %), foil pack with printed weekdays and pockets,
   upcoming dates as an agenda; question card as a raised sheet.
4. **Phase 4c, Calendar:** bars under day numbers, period ring, today as an ink square, compact legend, upcoming
   periods as an agenda.
5. **Phase 4d, History:** rows with hairlines, one overflow of actions per row kept as two 48 px icon buttons with
   quieter delete; year headers in the type scale.
6. **Phase 4e, Settings:** rows whose control wraps under the text when space is short; one control style per kind.
7. **Phase 4f, sheets and dialogs:** sheet header, field styles, the "when" dialog with stacked full-width choices.
8. **Phase 4g, setup:** first launch with the foil pack as the illustration.
9. **Phase 5, motion:** section cross-fade (View Transitions where present), spring on press, "taken" pill animation,
   sheet entry, FAB shrink; all transform/opacity, off with reduced motion.
10. **Phase 6, performance:** Roboto Flex subset (Latin, `wght` `wdth` `opsz` `GRAD`) committed as a build input; one SVG
   sprite; unused CSS removed; re-measure.
11. **Phase 7, polish:** full check, icon and splash colours, README screenshots, `REPORT.md`.
