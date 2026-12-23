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
3. **Capacitor 9 upgrade** — Capacitor 9 and its plugins are out (core 9.2.0, app and preferences 9.0.2,
   local-notifications 9.0.0); 8.7.1 is in. Read the migration guide and update in a dedicated change, checking the
   Android Gradle and SDK requirements carefully since the APK build cannot be run here.
4. **Long packs on a real phone** — check that four rows around today feel right for 84 + 7 and 63 + 7 packs, and
   whether the "Show all" choice should be remembered between app launches.
5. **Refresh the pill list** — run `npm run pills` every few months; new products are listed as unchecked and need
   their leaflet read before they go into `scripts/pills-checked.json`.
6. **Real-phone checks** — whether the always-visible pill field in the pack sheet feels useful or noisy for users
   who only ever take one pill, and whether the crossed-out empty cells for a skipped placebo or break week read
   clearly next to taken pills (and if the legend-free Today card needs a short hint for them), and whether the new
   filled red "Delete" in the delete dialog stands apart enough from the pink accent in dark mode, and whether the
   tappable agenda rows (new on 2026-12-21) and History dates (new on 2026-12-22) are found without a hint, and
   whether the calendar keys (new on 2026-12-23) work with a Bluetooth keyboard and with Switch Access.
7. **Dev tool bumps and the last audit chain** — Roboto Flex 5.3.2 and Material Symbols 0.51.0 change the bundled
   font and icons, so check the snapshots. `npm audit` still lists 4 moderate issues from `@capacitor/assets` →
   `node-html-parser` → `css-what` with no fix published; recheck when a new `@capacitor/assets` comes out.
8. **One action menu per History row** — open problem 3 of `docs/design/REPORT.md`: edit and delete repeat on
   every row; a single menu (show on calendar, edit, delete) could replace them, but needs a new interaction.
