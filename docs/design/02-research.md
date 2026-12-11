# Phase 1: research

Web searches run on 11 December 2026. Each finding names its source; where a search found nothing useful, that is
stated, and the point rests on general knowledge, marked *(no source found)*.

## 1. Material 3 Expressive and recent Android guidance

**Material 3 Expressive (M3E)**, announced in May 2025 with Android 16:
- **Shape.** A larger shape library (35 decorative shapes with built-in shape-morph motion) and corner radius
  *variety* used to show distinction and relationships between containers: not every container gets the same
  radius. ([Android Developers, M3E design language](https://developer.android.com/design/ui/wear/guides/get-started/design-language),
  [Dezeen](https://dezeen.com/2025/05/28/google-ushers-in-age-of-expressive-interfaces-with-material-design-update/))
- **Motion.** A physics-based system: *spatial* springs for position and size (they may overshoot), *effects* springs
  for colour and opacity (no overshoot). ([Android Developers](https://developer.android.com/design/ui/wear/guides/get-started/apply))
- **Type.** "Emphasized" type styles to mark hierarchy and key actions; variable axes of Roboto Flex add expression
  to a simpler scale. ([Android Developers](https://developer.android.com/design/ui/wear/guides/get-started/apply),
  [9to5Google](https://9to5google.com/2025/05/13/android-16-material-3-expressive-redesign/))
- **Tactics.** Expression is used to *direct attention* to the most important part of the screen, combining shape,
  colour, type, containers and motion, at three levels (foundational, excellent, transformational).
  ([Android Developers, levels of expression](https://developer.android.com/design/ui/wear/guides/get-started/levels-expression))

*For Blisterly:* the point of M3E is not "more decoration", it is "one hero per screen". The redesign should pick
one emphasised element per screen (today's pill on Today, the month on Calendar) and keep everything else quiet.
Varied radii can separate the hero surface from secondary lists.

**Edge-to-edge, predictive back, dynamic colour**
- Apps targeting API 35 are edge-to-edge by default; from API 36 the opt-out is gone. Matching system bar colours to
  app bars is called an anti-pattern: draw under transparent bars and inset the content.
  ([Android 16 behaviour changes](https://developer.android.com/about/versions/16/behavior-changes-16),
  [Insets handling tips](https://medium.com/androiddevelopers/insets-handling-tips-for-android-15s-edge-to-edge-enforcement-872774e8839b),
  [System bars](https://developer.android.com/design/ui/mobile/guides/foundations/system-bars))
- Predictive back is on by default for apps targeting Android 16; the back gesture is an inward swipe from either
  edge, which can conflict with in-app controls near the edges.
  ([Gesture navigation](https://developer.android.com/guide/navigation/gesturenav))
- Dynamic colour adapts system bar content to what is behind it in gesture mode.
  ([System bars](https://developer.android.com/design/ui/mobile/guides/foundations/system-bars))

*For Blisterly:* the app already draws under the bars (`viewport-fit=cover`, `--safe-*` insets). Keep it. The
calendar's horizontal swipe starts inside the grid, away from the edges; keep 16 px or more of gutter so it does not
fight the back gesture. Dynamic colour (Material You wallpaper colours) is **not** adopted: a WebView cannot read the
wallpaper palette without a native plugin, and a fixed, calm palette is part of the identity the brief asks for.

## 2. Period and health apps

- **Clue** avoids pink on purpose: red as the brand colour ("like periods"), a "tech savvy but human", scientific tone,
  icons without gender stereotypes. ([Input / Inverse](https://www.inverse.com/input/culture/what-it-means-for-app-to-be-for-women))
- **University of Washington study (2017):** users' strongest complaint was the pink styling ("why is my app so
  pink?"); the study recommends dropping pink flowers and stereotypes, and some users want the app to be less
  noticeable on their screen. ([UW News](https://www.washington.edu/news/2017/05/02/period-tracking-apps-failing-users-in-basic-ways-study-finds),
  [Vice](https://vice.com/en/article/the-strange-sexism-of-period-apps))
- **Natural Cycles:** predictions shown as a grey circle with a coloured dot; a designer's critique suggests
  semi-transparency to make clear that predictions are only estimates.
  ([Natural Cycles revamp case study](https://jian-gugu-2120.squarespace.com/natural-cycles-revamp))
- **Stardust:** a ring on the home screen with the next expected period, flat, quirky icons, celestial imagery;
  praised as "pretty", but its redesign confused users.
  ([Fueled review](https://fueled.com/?p=28233), [Bustle](https://www.bustle.com/wellness/stardust-app-review-period-tracking-astrology))
- **Apple Health cycle tracking:** data encrypted on the device, predictions from logged history; no source found on
  the exact visual form. ([Fortune 2019](https://fortune.com/2019/06/03/apple-watch-menstrual-tracking-period-app/),
  [Apple Newsroom 2023](https://www.apple.com/newsroom/2023/03/findings-from-apple-womens-health-study-advance-science-around-menstrual-cycles))

**Do:** one clear "today" fact at the top; predictions visibly different from facts (outline, transparency,
dashed); a neutral, adult tone; discretion (the app should not shout on the home screen or in a notification).

**Avoid:** pink on every surface, flowers, hearts, moons and sparkles, rounded "cute" illustrations, playful copy,
colours that only work as "for women". A diary of a medicine should feel closer to a well-made pharmacy label or a
paper planner than to a lifestyle app.

## 3. Current mobile design trends

- **Variable type.** Roboto Flex has user axes (weight, width, optical size, grade, slant) and seven parametric axes
  (counter width, thin stroke, lowercase and uppercase height, ascender, descender, figure height).
  ([Material blog](https://m2.material.io/blog/roboto-flex), [Google Fonts: parametric axes](https://fonts.google.com/knowledge/using_type/introducing_parametric_axes))
  Optical size adjusts stroke, spacing and kerning by size; grade changes weight without changing width, which is the
  standard way to compensate for light text on dark backgrounds (it looks heavier) without reflowing.
  ([web.dev, variable fonts](https://web.dev/articles/variable-fonts))
- **Tonal surfaces** instead of shadows: elevation shown by a slightly different tone (already in M3); the trend is to
  use *fewer* tones with more contrast between the "hero" and the rest.
- **Micro-interactions:** shape change on press, small confirmations (a tick that draws itself, a pill that
  "pops"), spring motion for position and fades for colour, as in M3E above.
- **Circular and grid data:** rings for cycles (Stardust, Natural Cycles), grids for calendars. A blister is
  physically a grid of 7 columns, so the grid is the honest form for Blisterly; a ring could be a secondary summary.
  *(the trend observation itself: no source found beyond the apps above)*

## 4. Performance of CSS and animation in a WebView

- Animate `transform` and `opacity` only: browsers can run them on the compositor, so they keep going while the main
  thread is busy; animating width, height or position triggers layout and paint and gets janky on low-end phones.
  `will-change` creates layers that cost memory: use it sparingly.
  ([web.dev, animations and performance](https://web.dev/articles/animations-and-performance),
  [web.dev, high-performance CSS animations](https://web.dev/articles/animations-guide))
- **`content-visibility: auto`** skips rendering of off-screen content (7× faster first render in web.dev's demo) and
  keeps it in the accessibility tree; pair it with `contain-intrinsic-size` and do not use it on content in the first
  viewport. ([web.dev](https://web.dev/articles/content-visibility), [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/content-visibility))
  *For Blisterly:* History with 30 packs is 490 nodes and scrolls without dropped frames; worth it only on History
  year groups, if at all.
- **`linear()` easing** (Chrome 113+) draws spring curves as many linear stops; a browser that does not know it
  ignores the declaration, so a `cubic-bezier()` written before it is a natural fallback. Duration must be given.
  ([Chrome for Developers, linear()](https://developer.chrome.com/docs/css-ui/css-linear-easing-function),
  [Physics-based easing](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/physics-based-easing))
- **Fonts:** `fontTools.varLib.instancer` can restrict axis ranges (`wght=400:700`) or pin an axis; `pyftsubset`
  writes WOFF2 with only the needed characters. ([fontTools subset docs](https://fonttools.readthedocs.io/en/latest/_modules/fontTools/subset.html),
  [Slice manual](https://googlefonts.github.io/slice-web/manual/)) The bundled file has 13 axes and weighs 319 KB:
  keeping only `wght`, `wdth`, `opsz` and `GRAD` over Latin should cut most of it.
- **Old WebViews:** on Android 7–9 the WebView updates from the Play Store, but a phone that never updates can keep an
  old Chromium. Chromium's docs say upstream code supports the latest Android only and that provider packages differ
  by OS version. ([WebView providers](https://chromium.googlesource.com/chromium/src/+/HEAD/android_webview/docs/webview-providers.md),
  [Web platform compatibility in WebView](https://chromium.googlesource.com/chromium/src/+/HEAD/android_webview/docs/web-platform-compatibility.md))
  The build already targets `chrome90`; newer CSS must degrade cleanly.
- **`backdrop-filter` and large blurred shadows:** no source found in this search. General knowledge: a backdrop blur
  re-renders what is under it on every frame that changes, and large blurred shadows repaint when animated. Both are
  avoided in the redesign: no blur, small static shadows only on the FAB, sheets and snackbar.
- **SVG icons:** today 31 Material Symbols are bundled as full SVG strings (20 KB). A `<symbol>` sprite injected once,
  referenced with `<use>`, cuts repeated markup in lists; fewer, reused icons cut bytes.

## Conclusions that feed the directions

1. **One hero per screen**, everything else quiet. On Today the hero is the blister, with today's pill as the focus.
2. **Leave pink behind** as the dominant colour. Keep a link to the existing brand (#A92D58) as an accent at most.
3. **Facts solid, predictions outlined or translucent**: a single, consistent rule across Today, Calendar and lists.
4. **Use Roboto Flex for real:** width for compact labels and numbers, optical size for display, grade in dark mode.
5. **Motion with springs** where supported (`linear()`), `cubic-bezier` elsewhere, only `transform` and `opacity`,
   nothing with reduced motion.
6. **Smaller font, sprite icons, no blur.**
