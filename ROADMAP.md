# Roadmap

Ideas for the next changes, most useful first. Each one should be a small, reviewable change.

1. **Calendar legend contrast** — the bar swatches for active pills and placebos are very pale against the card in
   both themes (about 1.2–1.6:1); consider a thin outline on the swatches and calendar cells, checked in light and dark.
2. **Skipped-period notice for the latest pack** — decide whether a pack recorded with the placebo skipped and no newer
   pack should also get the "period skipped" reminder on day 28 (today it comes only once the next pack is recorded).
3. **Capacitor 9 upgrade** — Capacitor 9 and its plugins are out (core 9.0.0, app and preferences 9.0.2,
   local-notifications 9.0.0); read the migration guide and update in a dedicated change, checking the Android
   Gradle and SDK requirements carefully since the APK build cannot be run here.
4. **Settings wording review** — reread the Settings and backup texts in both languages for clarity and consistent
   terms ("blister"/"pack", "ciclo"/"period").
5. **Collapsible years in History** — if very long histories still feel heavy, let older year groups collapse.
6. **Notification time field** — check that an invalid or cleared reminder time gives feedback like the date fields.
