# Phase 0: audit of the current interface

Baseline: `main` at `d33cdb8` (Blisterly 2.0.0). Everything below was measured on the built app (`npm run build`,
`www/index.html`) with `scripts/shots.mjs`, which seeds a sample diary and fixes the date, so later phases can repeat
the same runs.

## How to repeat it

```
npm run build
node scripts/shots.mjs docs/design/shots/<phase>            # 15 scenes x 4 variants, overflow and console checks
node scripts/shots.mjs --measure docs/design/shots/<phase>/measure.json
```

- **Sample diary:** Yaz 24 + 4 from 21 June 2026, then Yasmin 21 + 7 break, one break skipped in August, the current pack
  started on 1 November. The date is fixed at 15 November 2026 (day 15). Other scenes use 22 November (break question),
  29 November (new pack question), a custom 84 + 7 pack, and 30 back-to-back packs for the scroll test.
- **Variants:** `it-light` (Pixel 7, 412×915, Italian, light), `en-dark` (Pixel 7, English, dark), `it-360` (360×640,
  Italian, light), `it-200` (Pixel 7 with every px font size and line height doubled, which approximates Android's
  font size at 200%: WebView text zoom scales text, not boxes).
- **Scenes:** setup, today, question-break, question-pack, long-pack, calendar, history, settings, sheet-add,
  sheet-picker, sheet-info, sheet-backup, dialog-when, dialog-delete, snackbar.
- Screenshots are saved at 1× density. Layout in CSS pixels is the same as at the Pixel 7's 2.625×, and 60 images take
  4.5 MB instead of 14 MB, which matters because every phase commits its screenshots.

Reference screenshots: [`shots/00-audit/`](shots/00-audit/).

## Measurements

CPU slowed down 4× through the Chrome DevTools Protocol, headless Chromium 160, Pixel 7 emulation, Italian light.

| Metric | Value |
| --- | --- |
| `www/app.js` | 187.1 KB (44.7 KB gzip) |
| `www/styles.css` | 33.4 KB (7.2 KB gzip) |
| `www/fonts/roboto-flex.woff2` | 318.8 KB (every axis of Roboto Flex, Latin) |
| `www/index.html` | 0.8 KB |
| **Total `www/`** | **540 KB** |
| First contentful paint (median of 7) | 360 ms |
| DOM nodes: Today / Calendar / History / Settings | 132 / 212 / 149 / 128 |
| DOM nodes: History with 30 packs | 490 |
| Cumulative layout shift (load and every section) | 0 |
| Tap on a section to the next frame: Calendar / History / Settings | 78 / 39 / 46 ms |
| Section change animation, frames over 25 ms | 0 of ~24 |
| Month slide in Calendar | 1 frame over 25 ms (33 ms) |
| Opening the pack sheet | 1 frame over 25 ms (50 ms, the render that builds the sheet) |
| Scrolling History with 30 packs | 0 of 90 frames over 25 ms |

What goes into `app.js` (esbuild metafile, bytes in the output): `app.js` 51.8 KB, `i18n.js` 34.8 KB, Capacitor
34.3 KB, `catalog.js` 28.0 KB, **Material Symbols SVG 20.0 KB (31 icons as full SVG strings)**, `logic.js` 10.4 KB.

The font is the biggest file: 59% of `www/`. It carries all 13 axes of Roboto Flex (`opsz`, `slnt`, `GRAD`, `XOPQ`,
`YOPQ`, `YTAS`, …) while the CSS uses only `wght` and, through `font-optical-sizing: auto`, `opsz`. `wdth` is declared
(`font-stretch: 25% 151%`) but never used.

Performance is not a problem today: no layout shift, no slow frames while scrolling, and the only long frames are the
renders that rebuild a whole screen (`innerHTML` of `#app`) on a tap. The redesign must keep these numbers, and phase 6
should shrink the font.

## Accessibility baseline

- `npm test`: WCAG contrast of 25 rules and 16 token pairs passes in both themes.
- Touch targets under 48 dp: the calendar arrows and History edit/delete buttons (`.icon-btn`, 40×40, no
  extended hit area), the Settings buttons and the time and select fields (40 px tall). The pill chip is 32 px tall but
  has a 48 px hit area (`::after`).
- **Text at 200% (`it-200`):**
  - Today's hero overflows the screen by 29 px: the big count and the title sit in a row that does not wrap.
  - The same happens on the long-pack screen and in the pill details sheet.
  - The nav bar has a fixed height of 80 px: its labels grow out of it and the content covers the buttons
    (Playwright cannot tap them).
  - Settings rows give the subtitle a narrow middle column (one or two words per line), because the controls on the
    right do not move under the text.
  - The segmented control in the pack sheet clips its labels ("Fatta", "Saltata", "Non ancora") inside its fixed
    40 px height.
  - The calendar header squeezes the month into two lines next to the arrows.
- Reduced motion is honoured: every animation sits in `prefers-reduced-motion: no-preference`, except the History row
  flash, which only changes colour.

## Visual problems

### 1. One colour for everything
Pink is the primary, secondary *and* surface tint (`#fff8f7`, `#fff0f2`, `#ffe9ec`…). Active pills, calendar bands,
avatars, nav indicator, chips and the time field are all `secondary-container` pink. The result reads as
"pink app" rather than as a diary, and nothing stands out because everything is tinted the same way. The tertiary
(burnt orange) appears only for skips and is the only contrasting hue. In the dark theme the surfaces become a heavy
wine-brown (`#1b1013`) and the pink bands on Calendar become muddy mauve.

### 2. Weak hierarchy on Today
- The page title is the date in 32 px, the hero number is 57 px and the pills are 48 px circles: three competing
  focal points. The most important fact (today's pill, taken or not) is a small ring around one circle.
- Fourteen taken pills are drawn as dashed outlines: the past is the noisiest part of the blister. Dashed (taken),
  dotted (break) and outlined (placebo) look almost the same at a glance.
- The current pill has a double ring (3 + 5 px box-shadow), the expected period another ring: two different meanings
  with the same shape.
- "Blister n. 6 nel diario, dal 21 giugno 2026" is metadata that sits inside the hero.

### 3. Every container is the same card
Hero, upcoming dates, calendar, upcoming periods, history, settings, notices: all are `surface-container-low`
rectangles with 28 px corners and 20 px padding. The question of the day is the only one with its own colour. There
is no difference between "the thing you look at every day" and "a list of settings".

### 4. Repetition in lists
- History: every row has the same avatar, an edit and a delete icon. Ten packs mean twenty identical icon buttons;
  delete is as prominent as edit.
- Upcoming dates and Upcoming periods: 40 px pink circles with an icon on every row, the same "in N days" in small
  caps on the right.
- Pill picker: 70+ rows, each with the same pill icon in a pink circle.

### 5. Inconsistent controls in Settings
One list mixes a text button + outlined button (Pill), a pink filled time field, outlined buttons, filled select
fields, a tonal button. Each row has a different right-hand shape. Two rows share the same prescription icon.

### 6. Calendar density
- Seven different marks: filled band (active), grey band (placebo), dashed band (break), filled circle (period),
  dashed circle (expected period), dot (pack start), orange dot (skip end), orange circle (period skipped), plus the
  today ring and the selected ring.
- The legend takes three lines on a phone. Bands have 1 px edges to reach 3:1, which looks like outlined pills.
- In dark mode the bands are mauve with pink edges: lots of fill for information that is mostly "pill days".

### 7. Top bar and navigation
- The top bar holds only the pill chip, right-aligned; on Today the large title sits below a mostly empty bar.
- The nav bar is a pink-tinted strip (`surface-container`) with a pink pill indicator; standard M3, nothing to
  recognise the app by.

### 8. Shapes and type
- Shapes: 28 px cards, capsule buttons, circle pills, circle avatars, 4 px text fields, a 4 px snackbar. The
  M3 defaults, with no shape that belongs to Blisterly.
- Type: Roboto Flex is loaded with all its axes but used like plain Roboto (weights 400–700). No use of width,
  optical size for display, or grade for dark mode.
- Spacing: mostly 4/8 multiples, but with exceptions (6 px gaps in fields and chips, 14 px snackbar padding, 20 px
  card padding, negative margins under the blister).

### 9. Sheets and dialogs
- The "When do you start Yaz?" dialog stacks two tonal buttons of different widths under a text button: the
  choice looks accidental.
- The pack sheet uses an outlined date field, an outlined select and a segmented control with a different radius.
- The backup sheet is three textareas in a row of headings: functional, but dense.

### 10. Setup screen
Plain: a pink square with a pill icon, a title, and a card with two questions. It is the first impression of the app
and says nothing about it.

## What works and must stay
- Information architecture: four sections, the question of the day at the top of Today, the sheets.
- Clear wording in both languages, spoken labels for the blister and calendar cells, focus management after every
  action.
- No layout shift, fast renders, small DOM.
- The blister as a 7-column grid: it maps to the physical pack and to weeks. It is the natural signature element.
