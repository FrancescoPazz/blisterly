# Roadmap

Ideas for the next changes, most useful first. Each one should be a small, reviewable change.

0. **Redesign (done on the local `redesign` branch, not merged into `main`)**: a new visual identity in eight
   phases, documented in `docs/design/` (summary in `docs/design/REPORT.md`). Next: build the APK and try it on a
   phone, including an old Android 7 WebView. Check the new launcher icon, splash and notification icon. Then merge
   into `main`. The open points are listed in the report.
1. **Code optimization**: a phased plan with the same rules as the redesign, in `docs/optimization/roadmap.md`. It
   starts from `redesign` on a new `optimize` branch. Safety nets come first (DOM snapshots of every scene, user
   flows with Playwright); then the quadratic overlap check, targeted rendering, reminders that are not rescheduled
   when nothing changed, a split of `app.js`, HTML escaping, bundle weight and tooling.
   Done: phase 0 (baseline, DOM snapshots and user flows), 1 (overlap checks and date formatters), 2 (targeted rendering), 3 (reminders), 4 (app.js split), 5 (safe HTML), 6 (bundle), 7 (tools), 8 (report, docs/optimization/REPORT.md). Next: try the optimized build on a phone (list in the report) before merging into main.
2. **First Blisterly build** — check that the GitHub build signs with the new key and publishes `v2.0.N`, install it
   next to Diario Yaz and move a real backup.
3. **Skipped-period notice for the latest pack** — decide whether a pack recorded with the placebo or break skipped
   and no newer pack should also get the "period skipped" reminder (today it comes only once the next pack is
   recorded).
4. **Capacitor 9 upgrade** — Capacitor 9 and its plugins are out (core 9.0.0, app and preferences 9.0.2,
   local-notifications 9.0.0); read the migration guide and update in a dedicated change, checking the Android
   Gradle and SDK requirements carefully since the APK build cannot be run here.
5. **Wording review** — reread Settings, backup and pill texts in both languages for clarity and consistent terms
   ("blister"/"pack", "ciclo"/"period", "pausa"/"break").
6. **Long packs on a real phone** — check that four rows around today feel right for 84 + 7 and 63 + 7 packs, and
   whether the "Show all" choice should be remembered between app launches.
7. **Refresh the pill list** — run `npm run pills` every few months; new products are listed as unchecked and need
   their leaflet read before they go into `scripts/pills-checked.json`.
8. **Pack sheet pill field for one-pill diaries** — check on a real phone whether the always-visible pill field in the
   pack sheet feels useful or noisy for users who only ever take one pill.
9. **Skipped days on a real phone** — check that the crossed-out empty cells for a skipped placebo or break week read
   clearly next to taken pills, and whether the legend-free Today card needs a short hint for them.
