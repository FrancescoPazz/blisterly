# Roadmap

Ideas for the next changes, most useful first. Each one should be a small, reviewable change.

1. **First Blisterly build** — after the merge to `main`, check that the GitHub build signs with the new key and
   publishes `v2.0.N`, install it next to Diario Yaz and move a real backup; then delete the old `DIARIOYAZ_*`
   secrets.
2. **Refresh the pill list** — run `npm run pills` every few months; new products are listed as unchecked and need
   their leaflet read before they go into `scripts/pills-checked.json`.
3. **Skipped-period notice for the latest pack** — decide whether a pack recorded with the placebo or break skipped
   and no newer pack should also get the "period skipped" reminder (today it comes only once the next pack is
   recorded).
4. **Any pill in the add sheet** — the sheet offers only the pills already in the diary; adding an older pack of a
   pill never recorded needs the full picker there.
5. **Long custom packs on Today** — an 84 + 7 pack draws 91 circles; consider a compact view above a few weeks.
6. **Capacitor 9 upgrade** — Capacitor 9 and its plugins are out (core 9.0.0, app and preferences 9.0.2,
   local-notifications 9.0.0); read the migration guide and update in a dedicated change, checking the Android
   Gradle and SDK requirements carefully since the APK build cannot be run here.
7. **Wording review** — reread Settings, backup and pill texts in both languages for clarity and consistent terms
   ("blister"/"pack", "ciclo"/"period", "pausa"/"break").
8. **Collapsible years in History** — if very long histories still feel heavy, let older year groups collapse.
9. **Notification time field** — check that an invalid or cleared reminder time gives feedback like the date fields.
10. **History row contrast** — check the History avatars and overlap notes with the same 3:1 measure used for the
   calendar bands, in light and dark.
