# Phase 2: three visual directions

Each direction has static mockups of Today and Calendar, built on the same sample day as the audit (Yasmin 21 + 7,
day 15 of the pack started on Sunday 1 November 2026). They are not wired to the app.

| Direction | Mockups | Screenshots |
| --- | --- | --- |
| A. Lamina | [`directions/lamina/`](directions/lamina/) | [light](directions/lamina/shots/today-light.png) · [dark](directions/lamina/shots/today-dark.png) · [calendar light](directions/lamina/shots/calendar-light.png) · [calendar dark](directions/lamina/shots/calendar-dark.png) |
| B. Quaderno | [`directions/quaderno/`](directions/quaderno/) | [light](directions/quaderno/shots/today-light.png) · [dark](directions/quaderno/shots/today-dark.png) · [calendar light](directions/quaderno/shots/calendar-light.png) · [calendar dark](directions/quaderno/shots/calendar-dark.png) |
| C. Orbita | [`directions/orbita/`](directions/orbita/) | [light](directions/orbita/shots/today-light.png) · [dark](directions/orbita/shots/today-dark.png) · [calendar light](directions/orbita/shots/calendar-light.png) · [calendar dark](directions/orbita/shots/calendar-dark.png) |

Open a mockup straight from disk after `npm ci` (they load Roboto Flex from `node_modules`). Regenerate the
screenshots with `node scripts/shots.mjs --pages docs/design/directions/<name> docs/design/directions/<name>/shots`.

## A. Lamina (foil)

**Concept.** The blister pack is a physical object, and the app draws it as one: a foil card with the weekdays
printed above the pockets, like a real pack, and tablets with a little depth. A taken pill leaves an empty pocket,
today's tablet is the only coloured one. Everything else (lists, calendar) is quiet and flat.

**Palette** (contrast measured with the WCAG formula):

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#e9ecef` | `#0f1215` |
| Surface | `#f6f7f8` | `#161a1e` |
| Ink (text) | `#15191e`, 14.9:1 on background | `#e8ecef`, 15.8:1 |
| Ink 2 (secondary text) | `#4f5761`, 6.8:1 on surface | `#a3acb6`, 7.6:1 |
| Accent (berry, from the old `#A92D58`) | `#9e2a4f`, 6.1:1 | `#f08ba9`, 8.0:1 |
| Text on accent | `#ffffff`, 7.3:1 | `#3a0716`, 7.3:1 |
| Hairline | `#c2c8cf`, 1.6:1 (decorative only) | `#3c444d`, 1.8:1 |

**Type.** Roboto Flex condensed (`wdth` 75–90) for labels and numbers, so dates and counts stay compact; a heavy,
condensed display number with optical size 144.
**Shapes.** Asymmetric radii for the pack (28 px top, 20 px bottom, like a card with a printed header), tablets as
rounded squares (42 %), date "leaves" of 12 px.
**Motion.** A tablet that presses into its pocket when the day is answered; spring on press.
**Signature.** The foil card with printed weekdays.
**Risks.** Skeuomorphism can look dated or gimmicky if overdone; cool greys are cold for a personal diary; 28
radial gradients and shadows cost a little paint (static, so not per frame).

## B. Quaderno (planner)

**Concept.** A paper planner. No cards: warm paper, ink, hairline rules. Type carries the hierarchy: a large, light
day number with optical size 144, sentence-case section labels, an agenda in two columns (when · what). The pack is a
grid of square cells, with a tick drawn for every pill taken and hatched cells for the break.

**Palette:**

| Role | Light | Dark |
| --- | --- | --- |
| Paper | `#f5f1ea` | `#161311` |
| Sheet (cells) | `#fbf9f5` | `#1e1a17` |
| Ink | `#221c18`, 15.0:1 | `#efe8df`, 15.2:1 |
| Ink 2 | `#5e554d`, 6.9:1 | `#b3a89c`, 7.4:1 |
| Accent (oxblood) | `#8c2a3c`, 7.4:1 | `#e8919c`, 7.9:1 |
| Text on accent | `#ffffff`, 8.4:1 | `#2b0b10`, 7.7:1 |
| Rule | `#d6ccc0`, 1.5:1 (decorative only) | `#3d362f`, 1.5:1 |

**Type.** Wide (`wdth` 110–112) and light for display, normal width for text, `GRAD` −50 in dark mode so light text
does not look bolder.
**Shapes.** Almost none: square cells, rules, a 3 px accent bar for the current section.
**Motion.** Ticks drawn with a short stroke animation; cross-fades between sections.
**Signature.** The agenda and the ticked grid: it looks like something written by hand in a good notebook.
**Risks.** Few tap affordances (no containers, controls must still look tappable); small corner numbers in cells;
the hatched pattern and hairlines are low contrast by design, so meaning must never depend on them alone; can look
austere.

## C. Orbita (dial)

**Concept.** The pack as a dial: 28 arcs around a centre that shows the day. Evergreen for the pills, coral for the
period, cards in a horizontal row for the upcoming dates.

**Palette:**

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#f2f5f3` | `#0c1412` |
| Surface | `#ffffff` | `#13201c` |
| Ink | `#10201c`, 15.4:1 | `#e3eee9`, 15.7:1 |
| Ink 2 | `#4b5d57`, 7.0:1 | `#9db3ab`, 7.6:1 |
| Primary (evergreen) | `#1f5c4e`, 7.1:1 | `#7fcbb5`, 9.9:1 |
| Text on primary | `#ffffff`, 7.8:1 | `#06201a`, 9.0:1 |
| Coral (period) | `#b8462a`, 5.3:1 on surface | `#f2956f`, 7.4:1 |

**Type.** Standard width, a big condensed numeral in the centre of the dial.
**Shapes.** Circles everywhere (dial, days, nav indicator), 24–32 px cards.
**Motion.** The dial turns by one segment each day; segments fill on answer.
**Signature.** The dial.
**Risks.** Rings are the cliché of cycle apps (Stardust, Natural Cycles; see the research); a ring of 28 arcs is
hard to read and to tap, a ring of 91 days (84 + 7) is unreadable; the horizontal cards hide content off screen;
green + coral moves away from the brand entirely.

## Scores

1 = poor, 5 = excellent.

| Criterion | A. Lamina | B. Quaderno | C. Orbita |
| --- | :-: | :-: | :-: |
| Originality | 4 | 4 | 2 |
| Calm and trust | 4 | 5 | 3 |
| Readability | 4 | 4 | 3 |
| Accessibility (targets, contrast, not colour alone) | 4 | 3 | 3 |
| Feasibility on old WebViews | 5 | 5 | 4 |
| Performance cost | 4 | 5 | 4 |
| **Total** | **25** | **26** | **19** |

## Decision: "Carta e lamina", B's paper with A's blister

**Winner: a combination of Quaderno and Lamina.** Neither alone is right:
- Quaderno has the calmest, most adult tone and the cleanest information design (agenda, rules instead of cards,
  type for hierarchy). Its weakness is that the pack, the one thing the user looks at every day, becomes a table of
  cells, and the whole interface has few tap affordances.
- Lamina has the strongest, most ownable element: the blister drawn as the real object, with printed weekdays and
  empty pockets for taken pills. Its cool greys and repeated raised cards are its weak part.

So:
1. **Palette from Quaderno**: warm paper and ink neutrals, one accent. The accent stays in the berry family of the old
   `#A92D58` (Lamina's `#9e2a4f` light, `#f08ba9` dark is close to Quaderno's oxblood and keeps continuity with the
   app icon). Pink is gone as a surface colour: it appears only on today's pill, the expected period and primary
   actions. A muted ochre takes the role of the old burnt orange for skips and warnings.
2. **The blister from Lamina** is the hero of Today: a warm "foil" card with printed weekdays, rounded-square tablets
   with a little depth, empty pockets for taken pills, today's tablet in the accent. It is the only raised, shaded
   object in the app.
3. **Lists and Settings from Quaderno**: no card per section, hairline rules between rows, agenda layout for upcoming
   dates (when on the left in tabular numerals, what on the right). Containers only where they group controls.
4. **Calendar**: Lamina's thin bars under the day numbers (solid for active pills, dashed for the break) instead of
   filled bands; the period as an accent ring, dashed when it is only expected; today as a filled ink square.
   *Facts solid, predictions dashed*, as the research recommends.
5. **Type**: Roboto Flex used for real: condensed width for numbers, dates and labels, optical size 144 on display
   numbers, `GRAD` −50 in the dark theme.
6. **Shapes**: rounded squares (not circles) for tablets, day cells and avatars; varied radii (28/20 px for the pack,
   16 px for sheets' inner groups, 12 px for small containers); capsule shape only for buttons.
7. **Not taken from Orbita**: the dial. The ring would be the third cliché the research warns against, and it does
   not scale to long packs.

**Why this is safe for health data:** the palette is neutral enough to be discreet on the screen; the accent marks
only what needs attention; facts and predictions are visually different; nothing is decorative for its own sake.
