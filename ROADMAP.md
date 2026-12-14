# Roadmap

Ideas for the next changes, most useful first. Each one should be a small, reviewable change.

0. **Redesign and code optimization (done, merged into `main` with PR #5 and #6)**: notes in `docs/design/`
   and `docs/optimization/`, summaries in their `REPORT.md`. Tried on a Galaxy S22 with Android 16. Still open: an
   old Android 7 WebView on real hardware, and the open points of the two reports.
1. **First Blisterly build** — check that the GitHub build signs with the new key and publishes `v2.0.N`, install it
   next to Diario Yaz and move a real backup.
2. **Skipped-period notice for the latest pack** — decide whether a pack recorded with the placebo or break skipped
   and no newer pack should also get the "period skipped" reminder (today it comes only once the next pack is
   recorded).
3. **Capacitor 9 upgrade** — Capacitor 9 and its plugins are out (core 9.0.0, app and preferences 9.0.2,
   local-notifications 9.0.0); read the migration guide and update in a dedicated change, checking the Android
   Gradle and SDK requirements carefully since the APK build cannot be run here.
4. **Wording review** — the Italian articles before numbers and dates are fixed; still to reread: Settings, backup and
   pill texts in both languages for clarity and consistent terms ("blister"/"pack", "ciclo"/"period",
   "pausa"/"break"), English "the history" vs the "History" tab, and the Italian "Se cambia anche lui" in the pill
   change dialog.
5. **Long packs on a real phone** — check that four rows around today feel right for 84 + 7 and 63 + 7 packs, and
   whether the "Show all" choice should be remembered between app launches.
6. **Refresh the pill list** — run `npm run pills` every few months; new products are listed as unchecked and need
   their leaflet read before they go into `scripts/pills-checked.json`.
7. **Pack sheet pill field for one-pill diaries** — check on a real phone whether the always-visible pill field in the
   pack sheet feels useful or noisy for users who only ever take one pill.
8. **Skipped days on a real phone** — check that the crossed-out empty cells for a skipped placebo or break week read
   clearly next to taken pills, and whether the legend-free Today card needs a short hint for them.
