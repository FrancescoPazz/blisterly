# Roadmap

Ideas for the next changes, most useful first. Each one should be a small, reviewable change.

1. **Skipped-period notice for the latest pack** — decide whether a pack recorded with the placebo or break skipped
   and no newer pack should also get the "period skipped" reminder (today it comes only once the next pack is
   recorded).
2. **Capacitor 9 upgrade** — Capacitor 9 and its plugins are out (core 9.2.1, app and preferences 9.0.3,
   local-notifications 9.0.1); 8.7.2 is in. Read the migration guide and update in a dedicated change, checking the
   Android Gradle and SDK requirements carefully since the APK build cannot be run here.
3. **Real-phone checks** — the redesign and optimization were tried on a Galaxy S22 (Android 16); still open: an old
   Android 7 WebView, the open points of `docs/design/REPORT.md` and `docs/optimization/REPORT.md`, the first
   Blisterly build installed next to Diario Yaz with a real backup moved, four rows around today for 84 + 7 and 63 + 7
   packs (and whether "Show all" should be remembered), the always-visible pill field in the pack sheet, the
   crossed-out cells of a skipped placebo or break week, the filled red "Delete" in dark mode, the tappable agenda
   rows (2026-12-21) and History dates (2026-12-22), the calendar keys (2026-12-23) with a Bluetooth keyboard and
   Switch Access, "Copy as text" (2026-12-25, with the next period since 2026-12-29 and the prescription day since 2026-12-30) pasted into WhatsApp or Gmail, the copy button on each History year header (2026-12-31) with TalkBack, the last-backup day in Settings
   (2026-12-26) saved after "Copy" on the phone's WebView, and the "diary has changed" hint (2026-12-27) after a
   restart.
4. **Refresh the pill list** — run `npm run pills` every few months; new products are listed as unchecked and need
   their leaflet read before they go into `scripts/pills-checked.json`.
5. **Dev-only audit chain** — `npm audit` lists 5 issues (high in `domutils` and `css-select`, moderate in `css-what`,
   `node-html-parser` and `@capacitor/assets`), all reached only through `@capacitor/assets`, the icon tool, with no fix
   published. Recheck every dependency day: new advisories in the Capacitor CLI's packages appeared within days and
   were fixed by a plain `npm audit fix` on 2027-01-02. Consider an `overrides` entry if a compatible
   `node-html-parser` appears.
6. **One action menu per History row** — open problem 3 of `docs/design/REPORT.md`: edit and delete repeat on
   every row; a single menu (show on calendar, edit, delete) could replace them, but needs a new interaction.
7. **Rebuild the font subset only with a reason** — Roboto Flex 6.0.1 gives the same glyphs (2026-12-28) and 6.0.2
   ships the same Latin file (2027-01-02); rebuild
   `src/fonts/roboto-flex.woff2` only when a new font version (above 3.200) or a new character is needed.
8. **Calendar month picker** — with several years in the diary, reaching an old month takes many taps or swipes;
   tapping the month title could open a small month and year chooser (view only, no new saved data).
