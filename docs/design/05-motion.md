# Phase 5: motion and micro-interactions

Rule: only `transform` and `opacity` are animated, so every animation can run on the compositor; everything below is
off with `prefers-reduced-motion: reduce` (the two scroll-linked fades of the top bar stay: they follow the user's own
scrolling and change only opacity).

| What | How | Fallback |
| --- | --- | --- |
| Section change | View Transitions (`document.startViewTransition`, Chrome 111+): the old page fades out in 120 ms, the new one fades up 12 px in 300 ms; the top bar and the nav bar have their own `view-transition-name`, so they do not fade | older WebViews: the page's children fade up (`.screen.enter`) as before |
| The pill of the day | at the first Today of a launch, after answering the question (in the app or from a notification) and when the diary starts, today's tablet pops into place with the spring (`tablet-pop`, 550 ms) and yesterday's pocket settles (`pocket-in`, 400 ms) | spring: `cubic-bezier(.34, 1.4, .64, 1)` before Chrome 113 |
| Press | buttons, icon buttons, FAB and pill chip scale to 0.95 with the spring; the old corner-radius morph is gone (it repainted on every frame) | — |
| FAB | the label is tucked under the icon's left side; when History scrolls, it slides 24 px under the icon and fades; it stays in the DOM, so TalkBack still reads "Add", and tapping the label still adds a pack. Before, the FAB animated its width, padding and gap (layout on every frame) | — |
| Sheets | slide up 450 ms with the emphasized decelerate curve (no overshoot: a sheet that bounces would show a gap at the bottom) | — |
| Dialogs | scale from 0.92 and fade with the spring | — |
| Calendar | month slide as before; the selection ring fades in (it used to animate its shadow) | — |
| History row flash | the highlight is an overlay that fades (it used to animate background colour and shadows) | colour only, so it also runs with reduced motion, as before |
| Top bar | the hairline under the bar fades in when the page scrolls (scroll-driven animation where supported) | no hairline |

## Checks

A Playwright run with motion on and off (`reducedMotion`), real date, 12 packs:
- motion on: `tablet-pop` runs on today's tablet at launch, not after a later section change; the section change
  uses View Transitions; the FAB label goes to opacity 0 and `translateX(24px)` after scrolling, comes back at the top,
  the FAB's name stays "Aggiungi", a tap on the label opens the pack sheet;
- reduced motion: no animation on the tablet, no transition on press, the FAB label hides instantly;
- no page or console errors.

`node scripts/shots.mjs --measure`: the section changes, the month slide, the sheet and the scroll keep the same frame
times as in phase 0. "Tap to frame" drops from 40–80 ms to 10–17 ms, but that is the View Transition taking the
snapshot first and rendering in its callback: it is not a speed-up of the render itself (phase 6 measures the
render).
