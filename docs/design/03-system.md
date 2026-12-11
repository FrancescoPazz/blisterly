# Phase 3: design system "Carta e lamina"

All tokens and components live in [`src/styles.css`](../../src/styles.css). [`system.html`](system.html) shows
every component in both themes; it links the real stylesheet, so it cannot drift from the app.
Screenshots: [light](shots/03-design-system/system/system-light.png), [dark](shots/03-design-system/system/system-dark.png).
App screenshots after this phase: [`shots/03-design-system/`](shots/03-design-system/).

## Colour

The Material 3 role names stay (`--md-sys-color-*`): `app.js` classes and the contrast test rely on them, and they
describe roles well. Their values are new. Pink is no longer a surface colour.

| Role | Light | Dark | Used for |
| --- | --- | --- | --- |
| surface | `#f5f1ea` | `#161311` | the page: warm paper / warm charcoal |
| surface-container-lowest | `#fffdf9` | `#211d1a` | raised paper: cards, sheets, dialogs, fields |
| surface-container … highest | `#f0ebe3` → `#ded6cb` | `#1c1815` → `#38322d` | tonal fills: day details, soft notices, placebo tablets |
| on-surface | `#221c18` | `#efe8df` | ink |
| on-surface-variant | `#5e554d` | `#b8ada1` | secondary ink |
| primary | `#962a4b` | `#f0a0b4` | the only accent: today's tablet, the period, main actions, the current section |
| primary-container | `#f6e2e7` | `#5c2034` | small accent tints (period avatar) |
| secondary-container | `#e8e1d7` | `#3a332d` | quiet tonal buttons, avatars, fields at the end of a row |
| tertiary / container | `#7a5200` / `#f3e3c3` | `#e3bf72` / `#53400f` | ochre: skips, overlaps, warnings |
| outline | `#80766c` | `#998e83` | outlines that carry meaning (≥ 3:1) |
| outline-variant | `#d9d0c4` | `#3d362f` | hairlines between rows (decorative only) |
| inverse-surface | `#36302b` | `#efe8df` | snackbar |

Blister tokens (not Material roles): `--foil-1`, `--foil-2`, `--foil-print` (the pack card), `--tablet`,
`--tablet-hi`, `--tablet-edge`, `--tablet-ink` (a tablet and its number), `--pocket` (the empty pocket of a taken pill),
`--shade` (rgb of the warm shadow; black in the dark theme).

Key contrast ratios (all checked by `npm test`):

| Pair | Light | Dark |
| --- | --- | --- |
| on-surface on surface | 15.0:1 | 15.2:1 |
| on-surface-variant on surface | 6.5:1 | 8.4:1 |
| primary on surface | 6.8:1 | 9.2:1 |
| on-primary on primary | 7.7:1 | 7.6:1 |
| on-secondary-container on secondary-container | 11.9:1 | 9.6:1 |
| tertiary on surface | 6.1:1 | 10.5:1 |
| on-tertiary-container on tertiary-container | 10.9:1 | 7.7:1 |
| outline on surface | 3.9:1 | 5.8:1 |
| tablet-ink on tablet | 7.2:1 | 8.1:1 |
| on-surface-variant on pocket | 5.2:1 | 8.2:1 |
| inverse-on-surface on inverse-surface | 11.5:1 | 10.7:1 |

**Contrast test, extended (roadmap item 5).** `scripts/test-contrast.mjs` now also reads the blister tokens, checks
27 pairs (was 16) and computes every `color-mix(in srgb, var(--x) N%, transparent)` over the background listed for
it in `MIXES`; a mix that is used in the stylesheet but missing from `MIXES` fails the test with a message that says
what to add (tried by adding a 40 % primary mix: the test failed as expected). The new pairs caught one real problem
while the palette was being set: the pink period ring would have been 1.3:1 on a light dark-theme tablet; the ring
is only ever drawn on placebo tablets or on the foil, where it measures above 3:1.

## Type

Roboto Flex, one file, four axes in use: weight, width (`font-stretch`), optical size (automatic from the font
size, `font-optical-sizing: auto`) and grade (`--grad`: 0 light, −50 dark, so light ink on dark paper does not look
bolder; no reflow because grade does not change widths).

| Class | Size / line | Weight | Width | Use |
| --- | --- | --- | --- | --- |
| `.display` | 64/64 | 720 | 78 % | the big count on Today |
| `.headline-l` | 32/40 | 600 | 100 % | page titles |
| `.headline-s` | 24/32 | 600 | 100 % | sheet and dialog titles |
| `.title-l` | 20/28 | 620 | 100 % | card titles |
| `.title-m` | 14/20 | 650 | 88 % | section labels (sentence case, secondary ink) |
| `.body-l` / `-m` / `-s` | 16/24, 14/20, 12/16 | 400 | 100 % | text |
| `.label-l` / `-m` | 14/20, 12/16 | 600 | 88 % | buttons, chips, nav, dates in lists |

Numbers use `tabular-nums` wherever they line up (counts, dates, "in 6 days").

## Shape

`--shape-s` 8, `-m` 12, `-l` 16, `-xl` 20, `-xxl` 28, `--shape-tablet` 42 %. Rounded squares replace circles for
tablets, day cells, avatars and the nav indicator; capsules remain only for buttons. Radii vary with the role:
28 px for sheets and dialogs, 20 px for cards, 12 px for small containers and fields.

## Space

A 4/8 grid: `--sp-1` 4 … `--sp-8` 32. Paddings and gaps in components use these tokens.

## Elevation

Three warm shadows (`--elev-1` tablets, chip, cards; `--elev-2` FAB, question card, dialog, snackbar; `--elev-3`
sheets). No blur of what is behind (no `backdrop-filter`): it costs paint on every frame on old phones and adds
nothing here.

## Motion

| Token | Value | Use |
| --- | --- | --- |
| `--dur-s` | 150 ms | colour and opacity |
| `--dur-m` | 250 ms | month slide, small moves |
| `--dur-l` | 400 ms | sheets, the pill taken |
| `--ease-emph`, `--ease-emph-dec` | M3 emphasized curves | entering and moving |
| `--spring-fast` | `cubic-bezier(.34, 1.4, .64, 1)`; with `linear()` support, 25 stops of a damped spring (ζ 0.7, 4.6 % overshoot) | press feedback and shape changes |

The spring stops are computed from `x(t) = 1 − e^(−ζωt)(cos ω_d t + ζω/ω_d sin ω_d t)`; the fallback is declared first
and replaced inside `@supports (transition-timing-function: linear(0, 1))`, so WebViews before Chrome 113 keep the
cubic curve.

## Components

| Component | Rules |
| --- | --- |
| Card | raised paper (`surface-container-lowest`, `--elev-1`, 20 px). Only where a group must read as one object. |
| Blister | 7 columns; tablet = rounded square with a 1 px edge and `--elev-1`; taken = empty pocket (inset shade); today = accent tablet with a ring; placebo = tonal tablet; break = dotted outline; period = accent ring. |
| Calendar cell | 48 px tall button; the number in a 36 px rounded square; today = ink ring; selected = accent ring. (Bands are redesigned in phase 4c.) |
| List row | avatar · text · trailing; 64 px minimum; hairline between rows; avatars are 40 px rounded squares, quiet unless they carry a meaning (accent for the period, ochre for skips). |
| Buttons | 48 px minimum height (56 px for the main action); filled = accent, tonal = warm grey, outlined = 1 px outline, text = accent; icon buttons 48 × 48. |
| Pill chip | raised paper, 32 px with a 48 px hit area. |
| FAB | accent, 56 px, `--elev-2`, shrinks to its icon on scroll. |
| Fields | 56 px, 12 px corners, raised paper, 2 px accent on focus, 2 px error when invalid. End-of-row fields (time, selects) are 48 px tonal. |
| Segmented control | grows with its text (no clipping at 200 %); the chosen option is ink on paper inverted. |
| Sheet | raised paper, 28 px top corners, `--elev-3`, a handle. |
| Dialog | raised paper, 28 px, `--elev-2`. |
| Snackbar | inverse ink, 12 px, 48 px action. |
| Nav bar | on paper with a hairline above; the current section is a raised indicator with the accent icon and bold label; the bar grows with its labels. |
| Notices | ochre container for skips and warnings; soft tonal for hints. |
| Empty state / first launch | accent mark, title, one card (redesigned in phase 4g). |

## Effects of this phase alone

Before any screen layout changed, the new tokens and components already fix part of the audit:
- with text at 200 % the Today hero wraps instead of overflowing, the nav bar grows with its labels (its buttons can
  be tapped again), and the segmented control no longer clips its labels;
- every button and icon button is at least 48 px tall (the calendar arrows and History actions were 40 px);
- pink is gone from surfaces, tonal fills and avatars.

Still to do in phase 4: the History FAB is covered with text at 200 %; the calendar bands still look heavy; the
blister's pockets and foil card; the layout of lists and Settings rows.
