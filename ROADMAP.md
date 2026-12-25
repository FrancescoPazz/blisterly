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
3. **Capacitor 9 upgrade** — Capacitor 9 and its plugins are out (core 9.2.1, app and preferences 9.0.3,
   local-notifications 9.0.1); 8.7.2 is in. Read the migration guide and update in a dedicated change, checking the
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
   whether the calendar keys (new on 2026-12-23) work with a Bluetooth keyboard and with Switch Access, and whether
   "Copy as text" in History (new on 2026-12-25) copies on the phone's WebView and pastes well into WhatsApp or Gmail.
7. **Dev-only audit chain** — `npm audit` lists 5 issues (high in `domutils` and `css-select`, moderate in `css-what`,
   `node-html-parser` and `@capacitor/assets`), all reached only through `@capacitor/assets`, the icon tool, with no fix
   published. Recheck when a new `@capacitor/assets` comes out, or consider an `overrides` entry if a compatible
   `node-html-parser` appears.
8. **One action menu per History row** — open problem 3 of `docs/design/REPORT.md`: edit and delete repeat on
   every row; a single menu (show on calendar, edit, delete) could replace them, but needs a new interaction.
9. **Next expected period in the copied text** — the History text could end with the next expected period and the
   prescription reminder, if real use shows that people send it to their doctor before a visit.
