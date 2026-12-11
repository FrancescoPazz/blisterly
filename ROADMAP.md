# Roadmap

Ideas for the next changes, most useful first. Each one should be a small, reviewable change.

0. **Redesign (in progress on the `redesign` branch)** — new visual identity in eight phases, documented in
   `docs/design/`. Done: phase 0 (audit), 1 (research), 2 (direction "Carta e lamina"). Next: design system, screens, motion, performance,
   polish.
1. **First Blisterly build** — check that the GitHub build signs with the new key and publishes `v2.0.N`, install it
   next to Diario Yaz and move a real backup.
2. **Skipped-period notice for the latest pack** — decide whether a pack recorded with the placebo or break skipped
   and no newer pack should also get the "period skipped" reminder (today it comes only once the next pack is
   recorded).
3. **Capacitor 9 upgrade** — Capacitor 9 and its plugins are out (core 9.0.0, app and preferences 9.0.2,
   local-notifications 9.0.0); read the migration guide and update in a dedicated change, checking the Android
   Gradle and SDK requirements carefully since the APK build cannot be run here.
4. **Wording review** — reread Settings, backup and pill texts in both languages for clarity and consistent terms
   ("blister"/"pack", "ciclo"/"period", "pausa"/"break").
5. **Contrast check for mixed colours** — `scripts/test-contrast.mjs` covers plain theme tokens; extend it to the
   `color-mix()` colours (taken pill numbers, calendar bands, row flash) by computing the mix over its background.
6. **Long packs on a real phone** — check that four rows around today feel right for 84 + 7 and 63 + 7 packs, and
   whether the "Show all" choice should be remembered between app launches.
7. **Refresh the pill list** — run `npm run pills` every few months; new products are listed as unchecked and need
   their leaflet read before they go into `scripts/pills-checked.json`.
8. **Pack sheet pill field for one-pill diaries** — check on a real phone whether the always-visible pill field in the
   pack sheet feels useful or noisy for users who only ever take one pill.
