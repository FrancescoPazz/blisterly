# Roadmap

Ideas for the next changes, most useful first. Each one should be a small, reviewable change.

1. **Accessibility pass, part three** — check contrast of the legend's small dots, focus order in the Add/Edit dialog
   and richer TalkBack labels on the Today pack (active or placebo, pills left).
2. **Skipped-period notice for the latest pack** — decide whether a pack recorded with the placebo skipped and no newer
   pack should also get the "period skipped" reminder on day 28 (today it comes only once the next pack is recorded).
3. **Capacitor 9 upgrade** — Capacitor 9 and its plugins are out (core 9.0.0, app and preferences 9.0.2,
   local-notifications 9.0.0); read the migration guide and update in a dedicated change, checking the Android
   Gradle and SDK requirements carefully since the APK build cannot be run here.
4. **Calendar legend in dark mode** — review the legend and the day-detail sheet in dark mode for contrast and
   spacing on small screens.
5. **Visible focus after jumping to a flagged pack** — consider a brief highlight of the row History scrolls to from
   the Today overlap hint, for sighted touch users who do not see the focus ring.
6. **Collapsible years in History** — if very long histories still feel heavy, let older year groups collapse.
