# Roadmap

Ideas for the next changes, most useful first. Each one should be a small, reviewable change.

1. **Skipped-period notice for the latest pack** — decide whether a pack recorded with the placebo or break skipped
   and no newer pack should also get the "period skipped" reminder (today it comes only once the next pack is
   recorded).
2. **Real-phone checks** — the redesign and optimization were tried on a Galaxy S22 (Android 16); still open: an old
   Android 8 WebView, the open points of `docs/design/REPORT.md` and `docs/optimization/REPORT.md`, the first
   Blisterly build installed next to Diario Yaz with a real backup moved, four rows around today for 84 + 7 and 63 + 7
   packs (and whether "Show all" should be remembered), the always-visible pill field in the pack sheet, the
   crossed-out cells of a skipped placebo or break week, the filled red "Delete" in dark mode, the tappable agenda
   rows (2026-12-21) and History dates (2026-12-22), the calendar keys (2026-12-23) with a Bluetooth keyboard and
   Switch Access, "Copy as text" (2026-12-25) pasted into WhatsApp or Gmail, the last-backup day in Settings
   (2026-12-26) saved after "Copy" on the phone's WebView, and the "diary has changed" hint (2026-12-27) after a
   restart.
3. **Refresh the pill list** — run `npm run pills` every few months; new products are listed as unchecked and need
   their leaflet read before they go into `scripts/pills-checked.json`.
4. **One action menu per History row** — open problem 3 of `docs/design/REPORT.md`: edit and delete repeat on
   every row; a single menu (show on calendar, edit, delete) could replace them, but needs a new interaction.
5. **Next expected period in the copied text** — the History text could end with the next expected period and the
   prescription reminder, if real use shows that people send it to their doctor before a visit.
