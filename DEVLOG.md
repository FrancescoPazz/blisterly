# Development log

Newest entries first.

## 2027-01-02 — Roboto Flex 6.0.2 and dev-tool audit fixes

**What:** the dev-only `@fontsource-variable/roboto-flex` goes from 6.0.1 to 6.0.2 (pinned exactly), and `npm audit
fix` (without `--force`) moves the packages that `@capacitor/cli` uses to clean up and unpack files to their patched
releases inside the ranges it already allows: `rimraf` 6.1.4 → 6.1.7, `glob` 14.0.9 → 15.0.21, `minimatch` 11.0.18 →
11.0.33, `@isaacs/nonrecursive-glob-match` 1.1.9 → 1.1.15 and `tar` 8.1.9 → 8.2.5 (with `brace-expansion` and
`path-scurry` updated and two duplicate copies of `lru-cache` and `minipass` gone). Only `package.json` (the font pin) and
`package-lock.json` change; no app code.

**Why:** a change of kind (dependencies) after three feature days, roadmap item 8, and a recheck of item 5 that found
new advisories: `npm audit` had grown from 5 to 10 issues (new moderate ones in `glob`, `minimatch` and
`@isaacs/nonrecursive-glob-match`, a low one in `tar`), all dev-only, all reached through `@capacitor/cli`, which the
APK workflow runs for `npm run sync`. After the fix the list is back to the 5 known issues through `@capacitor/assets`,
which still have no fix. In the font package only the `extra` and `latin-ext` files and the CSS changed; the
`roboto-flex-latin-full-normal.woff2` that `scripts/subset-font.py` reads is byte-identical to 6.0.1's, so
`src/fonts/roboto-flex.woff2` would come out the same and was not rebuilt.

**Files:** `package.json`, `package-lock.json`, `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched; the built
`www/` is byte-identical to the one built from yesterday's lockfile.

**Checks:**
- `npm ci`, `npm test` (contrast: 25 rules), `npm run build`: ok;
- `npm run sync` (Capacitor CLI with the new `rimraf`, `glob` and `tar`): ok, no tracked Android file changed;
- `npm run check`: ok (DOM of 34 of 34 snapshots identical, 24 of 24 flows, accessibility 1824 controls in 6 settings
  including dark, every control named with a 48 px target, no unused code or texts), run with the environment's
  preinstalled Playwright browser (build 1243, linked under the name Playwright 1.66.1 expects, 1260);
- `diff -r` of `www/` built before and after: identical, so no screenshots;
- the new `glob` and `rimraf` need Node 20 or 22+; the APK workflow uses Node 22;
- APK build not tried: no Android SDK in this environment and Google's Maven is not reachable (Java and Gradle are).

## 2026-12-31 — Copy one year of History as text

**What:** in a History that spans more than one year, each year header ("2025 · 13 packs") now has a copy button at
its end ("Copia il 2025 come testo" / "Copy 2025 as text" for TalkBack). It puts on the clipboard the same text as
"Copy as text", but with only the packs started that year and the year's header in place of the whole-diary summary;
the pill, the next expected period and the next prescription day stay, since a doctor still wants them. The snackbar
says which year was copied ("Blister del 2025 copiati…" / "Packs of 2025 copied…"). A History within one year has no
headers and is unchanged; the "Copy as text" button above the list still copies everything.

**Why:** roadmap item 8. A doctor often only wants the last year, and after a few years the full text gets long. The
year groups were already on screen, so no new screen or dialog was needed.

**Files:** `src/views.js` (`historyText` takes an optional year; the year header becomes a row with the button),
`src/app.js` (`histCopy` reads the year and picks the snackbar text), `src/i18n.js` (2 new texts in both languages),
`src/styles.css` (`.list-sub-row`), `scripts/test-e2e.mjs` (new flow "history: copy one year as text" on the 30-pack
diary: three year buttons with their names, the 2025 text holds exactly the rows listed under 2025, the whole History is
still copied by the top button), `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched; no snapshot changed (no
golden scene has more than one year).

**Checks:**
- `npm ci`, `npm test` (contrast: 25 rules), `npm run build`: ok;
- `npm run check`: ok (DOM of 34 of 34 snapshots identical, 24 of 24 flows, accessibility 1824 controls in 6 settings
  including dark, every control named with a 48 px target, no unused code or texts), run with the environment's
  preinstalled Playwright browser (build 1243, linked under the name Playwright 1.66.1 expects, 1260);
- the year headers looked at on a Pixel 7 emulation in Italian light, English dark and Italian with text at 200 %: the
  button is 48 × 48 px, no overflow, no console errors;
- APK build not tried: no Android SDK in this environment (Java is).

## 2026-12-30 — The copied History text gives the next prescription day

**What:** the text that "Copia come testo" / "Copy as text" puts on the clipboard now has one more line after the next
expected period: the day of the next prescription reminder, the same date Today's agenda and Settings show
("Nuova ricetta da chiedere al medico: 21 novembre 2026" / "Ask your doctor for a new prescription: 21 November
2026"). It follows the "Packs per prescription" setting and a reminder moved with "Move". The line is there for every
pill, including those with no expected period, and is left out only if no reminder falls in the packs the app looks
ahead to.

**Why:** roadmap item 8. The copied text is meant for a doctor or pharmacist, and the visit is often the moment to ask
for the next prescription; the doctor now sees in the same message when it is needed. The date comes from the
existing `nextRx`; no calculation changed.

**Files:** `src/views.js` (`historyText`), `src/i18n.js` (1 new text in both languages), `scripts/test-e2e.mjs` (the
"history: copy as text" flow checks the new line for the 21 + 7 diary with 3 packs per prescription, and for a
28-day pill with no days off, where it now follows the summary directly), `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is
untouched; no snapshot changed (the text is not part of the page).

**Checks:**
- `npm ci`, `npm test` (contrast: 25 rules), `npm run build`: ok;
- `npm run check`: ok (DOM of 34 of 34 snapshots identical, 23 of 23 flows, accessibility 1824 controls in 6 settings
  including dark, every control named with a 48 px target, no unused code or texts), run with the environment's
  preinstalled Playwright browser (build 1243, linked under the name Playwright 1.66.1 expects, 1260);
- the copied text read in Italian and English on a Pixel 7 emulation in dark mode; no screenshots, since the page
  itself does not change;
- APK build not tried: no Android SDK in this environment (Java is).

## 2026-12-29 — The copied History text gives the next expected period

**What:** the text that "Copia come testo" / "Copy as text" puts on the clipboard now has one more line after the
History summary: the next expected period, the same one Today's agenda shows ("Prossimo ciclo previsto: 28 novembre
2026 (se fai la pausa)" / "Next expected period: 28 November 2026 (if you take the break)"). The note in brackets
appears only while the placebo or break answer of the current pack is still open, as on Today. Pills without an
expected period (no days off, or progestogen only) get no line, and the text is otherwise unchanged.

**Why:** roadmap item 7, and a change of kind (feature) after a dependency day. The copied text is meant for a doctor
or pharmacist; the first thing they ask after the list of packs is when the next period is due, and until now the text
only had the past ones. The date comes from the existing forecast (`compute().periods`); no calculation changed.

**Files:** `src/views.js` (`historyText`), `src/i18n.js` (1 new text in both languages), `scripts/test-e2e.mjs` (the
"history: copy as text" flow checks the new line for a 21 + 7 diary with the break unanswered, and that a 28-day pill
with no days off gets no line), `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched; no snapshot changed (the text
is not part of the page).

**Checks:**
- `npm ci`, `npm test` (contrast: 25 rules), `npm run build`: ok;
- `npm run check`: ok (DOM of 34 of 34 snapshots identical, 23 of 23 flows, accessibility 1824 controls in 6 settings
  including dark, every control named with a 48 px target, no unused code or texts), run with the environment's
  preinstalled Playwright browser (build 1243, linked under the name Playwright 1.66.1 expects, 1260);
- the copied text read in Italian and English on a Pixel 7 emulation; no screenshots, since the page itself does not
  change;
- APK build not tried: no Android SDK in this environment (Java is).

## 2026-12-28 — Roboto Flex 6.0.1 and Playwright 1.66.1

**What:** the dev-only `@fontsource-variable/roboto-flex` goes from 5.3.2 to 6.0.1 (pinned exactly) and the dev-only
`playwright` from 1.66.0 to 1.66.1. No app code changes and `src/fonts/roboto-flex.woff2` is kept as it is. Roboto
Flex 6 is a repackaging by Fontsource: the font inside is the same Version 3.200, but the Latin file that
`scripts/subset-font.py` reads now carries 326 glyphs instead of 269 (a new "extra" subset was also added). Running
the subset script on it gives a font with the same character map, the same axes and identical outlines and advance
widths for all 206 characters, only 56 bytes larger, so the committed font was not replaced. While checking, the
note in `docs/design/06-performance.md` that the subset keeps Latin Extended-A turned out to be wrong (the Latin file
never had it, before or after); the note now says so.

**Why:** a change of kind (dependencies) after three feature days, and roadmap item 8 (Playwright 1.66.1). Keeping the
font package current means a future subset rebuild starts from the maintained package.

**Files:** `package.json`, `package-lock.json`, `docs/design/06-performance.md`, `DEVLOG.md`, `ROADMAP.md`.
`src/logic.js` is untouched; the built `www/` is the same as yesterday's.

**Checks:**
- `npm ci`, `npm test` (contrast: 25 rules), `npm run build`: ok;
- `npm run check`: ok (DOM of 34 of 34 snapshots identical, 23 of 23 flows, accessibility 1824 controls in 6 settings
  including dark, every control named with a 48 px target, no unused code or texts), run with the environment's
  preinstalled Playwright browser (build 1243, linked under the name Playwright 1.66.1 expects, 1260);
- font subset compared with fonttools (cmap, outlines and widths at the default instance);
- no screenshots: the built page is identical to the one checked on 2026-12-27;
- `npm audit`: the same 5 dev-only issues through `@capacitor/assets`, no new ones;
- APK build not tried: no Android SDK in this environment (Java is).

## 2026-12-27 — Settings says when the diary changed after the last backup

**What:** when a backup was copied and the diary has changed since, the Backup row in Settings adds "Da allora il
diario è cambiato: copiane uno nuovo." / "The diary has changed since then: copy a new one." after the day of the last
copy. Copying the backup now also keeps a short fingerprint of the copied diary (its length and a 32-bit FNV-1a hash)
under its own key, `diario-yaz-backup-sig`; only the fingerprint is stored, never a second copy of the text. Settings
compares it with the current diary on each render. The daily "not yet" answer (`lastNo`) is left out of the
fingerprint, so it alone does not ask for a new backup. Backups copied before this change have no fingerprint and get
no hint; a failed copy and "Copy as text" still save nothing. Both READMEs mention it.

**Why:** roadmap item 3 (backup nudge), in its quietest form. Yesterday's day of the last copy says *when*, but not
whether that copy is still complete: someone who copied a backup in October and recorded two packs since would lose
them with the phone. A hint in the existing row needs no new state to dismiss and no new notice on Today. No new
permission, dependency or network use.

**Files:** `src/store.js` (`BACKUP_SIG_KEY`, `backupSig`, `loadBackupSig`), `src/app.js` (loaded at launch, saved by
`copyBackup`, passed to the views), `src/views.js` (`backupSub` for the Settings row), `src/i18n.js` (1 new text in
both languages), `scripts/test-logic.mjs` (fingerprint stable, blind to `lastNo`, changed by packs and settings; valid,
invalid and unreadable stored values), `scripts/test-e2e.mjs` (the "last copied" flow now changes the packs per
prescription after the copy, checks the hint, copies again and checks it is gone), `README.md`, `README.it.md`,
`DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched; no snapshot changed (no golden scene has a stored backup).

**Checks:**
- `npm ci`, `npm test` (contrast: 25 rules), `npm run build`: ok;
- `npm run check`: ok (34 of 34 snapshots identical, 23 of 23 flows, accessibility 1824 controls in 6 settings
  including dark, every control named with a 48 px target, no unused code or texts), run with the environment's
  preinstalled Playwright browser (build 1243, linked under the name the local Playwright 1.66.0 expects);
- Settings with an outdated backup looked at on a Pixel 7 emulation in Italian light and English dark;
- APK build not tried: no Android SDK in this environment (Java is).

## 2026-12-26 — Settings shows the day of the last backup

**What:** the Backup row in Settings now ends with the day the backup text was last copied, with how long ago
("Ultimo backup copiato: 15 novembre 2026 (oggi)." / "Last backup copied: 15 November 2026 (today)."), or "Non hai
ancora copiato un backup." / "You haven't copied a backup yet." when it never was. Only a copy of the diary that the
Clipboard API confirms counts: a failed copy (the text is then only selected for a manual copy) and a copy of
unreadable saved data do not. The day is kept under its own key (`diario-yaz-backup-day`), not in the diary, so it is
not part of the backup itself and a restored backup does not bring another phone's date. It is read once at launch by
`loadBackupDay`, which accepts only a real `YYYY-MM-DD` day. Settings shows the new day when the Backup sheet closes,
so the open sheet keeps "Copiato" on its button. The two READMEs mention it in the "new phone" question.

**Why:** a change of kind (data safety) after a feature and a dependency day. The diary lives only on the phone and
is lost with an uninstall or a broken phone unless a backup was copied somewhere; until now nothing said whether, or
when, that had last been done. No new permission, dependency or network use.

**Files:** `src/store.js` (`BACKUP_DAY_KEY`, `loadBackupDay`), `src/app.js` (loaded at launch, saved by
`copyBackup`), `src/views.js` (Settings row, context), `src/i18n.js` (2 new texts in both languages),
`scripts/test-logic.mjs` (valid, invalid and unreadable stored days), `scripts/test-e2e.mjs` (new flow "backup:
Settings shows the day it was last copied": a failed copy saves nothing, a good one saves the day, the sheet stays
open, Settings shows it after closing), 8 snapshots in `scripts/golden/` (every scene showing Settings),
`README.md`, `README.it.md`, `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`, `npm test` (contrast: 25 rules), `npm run build`: ok;
- `npm run check`: ok (34 of 34 snapshots after updating the 8 with Settings, 23 of 23 flows, accessibility 1824
  controls in 6 settings including dark, every control named with a 48 px target, no unused code or texts), run with
  the environment's preinstalled Playwright browser (build 1243, linked under the name the local Playwright 1.66.0
  expects);
- Settings after a copy looked at on a Pixel 7 emulation in Italian light and English dark;
- APK build not tried: no Android SDK in this environment (Java is).

## 2026-12-25 — Copy History as text

**What:** History has a new "Copia come testo" / "Copy as text" button above the list. It puts the diary on the
clipboard as plain text, in the app's language: the app name, the pill in use with its regimen, the History summary
(packs, first date, skipped periods), then one line per pack, newest first like the list, with its start date, its
pill (once the diary has more than one) and the same outcome text the row shows. A snackbar confirms it ("Storico
copiato: puoi incollarlo in un messaggio o in una nota."). WebViews without the Clipboard API copy through a hidden,
read-only text field with `execCommand('copy')`, and focus goes back to the button; if both fail, a snackbar says so.
The outcome of a pack is now worked out once in a `packOutcome` helper shared by the rows and the text.

**Why:** a change of kind (feature) after a dependency day. The diary is often what a doctor or pharmacist asks
about (when packs started, which breaks were skipped), and the only way to pass it on was the JSON backup or reading
the screen aloud. Nothing leaves the phone unless the user pastes it somewhere; no new permission or dependency.

**Files:** `src/views.js` (`packOutcome`, `historyText`, the button), `src/app.js` (`histCopy` action), `src/i18n.js`
(4 new texts in both languages), `scripts/test-e2e.mjs` (new flow "history: copy as text": the copied lines match the
summary and every row, then the fallback copies and gives focus back), 10 snapshots in `scripts/golden/` (every scene
showing History), `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`, `npm test` (contrast: 25 rules), `npm run build`: ok;
- `npm run check`: ok (34 of 34 snapshots after updating the 10 with History, 22 of 22 flows, accessibility 1824
  controls in 6 settings including dark, every control named with a 48 px target, no unused code or texts), run with
  the environment's preinstalled Playwright browser;
- History with the button and the snackbar looked at on a Pixel 7 emulation in Italian light and English dark, and
  the copied text read in both languages;
- APK build not tried: no Android SDK in this environment (Java is).

## 2026-12-24 — Capacitor 8.7.2, Roboto Flex 5.3.2 and Material Symbols 0.51.0

**What:** `@capacitor/core`, `@capacitor/android` and `@capacitor/cli` go from 8.7.1 to 8.7.2, and the dev-only
`@fontsource-variable/roboto-flex` (5.3.0 → 5.3.2) and `@material-symbols/svg-400` (0.49.0 → 0.51.0) are updated,
pinned exactly as before. No app code changes. Comparing the published packages: in `@capacitor/android` only the
CapacitorHttp request body handling changed (binary bodies sent as base64 files; the app makes no network calls),
`@capacitor/core` only changed its version, and the CLI's Android template is the same. The Roboto Flex file that
`scripts/subset-font.py` reads is byte-for-byte the same, so `src/fonts/roboto-flex.woff2` needs no rebuild, and none
of the 31 icons in `src/icons.js` changed, so the built `www/` is identical to yesterday's.

**Why:** a change of kind (dependencies) after several feature and accessibility days, and roadmap item 7. Staying
on the latest 8.x patch keeps the later Capacitor 9 move smaller.

**Files:** `package.json`, `package-lock.json`, `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`, `npm test` (contrast: 25 rules), `npm run build`: ok; `npx cap --version` reports 8.7.2;
- `npm run check`: ok (DOM of 34 of 34 snapshots identical, 21 of 21 flows, accessibility 1806 controls in 6 settings
  including dark, no unused code), run with the environment's preinstalled Playwright browser;
- no screenshots this time: the built page is identical to the one checked on 2026-12-23;
- `npm audit`: new advisories for `domutils` (high) and `css-what` reach the dev-only `@capacitor/assets` icon tool
  through `node-html-parser` → `css-select`; no fix is published and nothing of it ships in the APK;
- APK build not tried: no Android SDK in this environment (Java is).

## 2026-12-23 — Move between calendar days with the keyboard

**What:** the calendar grid now works like a date picker with a keyboard (a Chromebook, a tablet with a keyboard, or
Switch Access set to keys). The arrow keys move one day or one week, Home and End go to the start and end of the
week, Page Up and Page Down to the same day of the previous or next month (the last day when that month is shorter).
The new day is selected as by a tap, with its details under the grid. A day in another month moves the calendar
there with the usual slide, and the new month is announced. The grid is a single Tab stop: only the selected day (or
the 1st, in a month without one) has `tabindex="0"`, so Tab no longer walks through up to 31 days to reach "Upcoming
periods". The cells stay buttons, so TalkBack swiping is unchanged. Yesterday's `calShow` action now shares a
`showDay` helper with the keys. No new texts.

**Why:** a change of kind (accessibility) after two small feature days. Reaching anything under the calendar with a
keyboard took more than 30 Tab presses, and there was no way to go from one day to the next week without them.

**Files:** `src/app.js` (`showDay`, `calKey`, Tab stop kept in step by `selectDay`), `src/views.js` (`tabindex` on
the day cells), `scripts/test-e2e.mjs` (new flow), `scripts/golden/it-calendar.html`,
`scripts/golden/en-calendar.html` (only the new `tabindex` attributes), `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is
untouched.

**Checks:**
- `npm ci`, `npm test` (contrast: 25 rules), `npm run build`: ok;
- `npm run check`: ok (34 of 34 snapshots after updating the two calendar ones, 21 of 21 flows including the new
  "calendar: keys move between days", which also checks 31 January → 28 February and that the grid changed in place
  equals a full render; accessibility 1806 controls in 6 settings including dark, every control named with a 48 px
  target, no unused code), run with the environment's preinstalled Playwright browser;
- the calendar after moving with the keys looked at on a Pixel 7 emulation in Italian light and English dark: the
  focus ring on the selected day is clear, the details follow;
- APK build not tried: no Android SDK in this environment (Java is).

## 2026-12-22 — History packs open their first day on the calendar

**What:** on each History row the date and outcome text (and the overlap warning, when there is one) is now a
button that opens the Calendar on the pack's first day, selected, with its details under the grid and focus on it,
reusing yesterday's `calShow` action. Edit and delete stay as separate icon buttons beside it, so nothing changes for
them. The text keeps its look; it gets a soft fill when pressed, a rounded focus ring and a 48 px minimum height.
Screen readers hear the date, the outcome and "Mostra nel calendario" / "Show on the calendar" (existing text, no new
strings). The overlap warning is now a `span` inside the button instead of a `div`.

**Why:** roadmap item 8. Seeing where an old pack sat among the bands and periods meant paging the calendar back month
by month; it pairs with the agendas from 2026-12-21 and helps check an overlapping pack the Today hint points to.

**Files:** `src/views.js`, `src/styles.css`, `scripts/test-e2e.mjs` (the calendar flow now also opens the oldest pack,
an earlier month), 10 snapshots in `scripts/golden/` (History, overlap, add sheet, delete dialog and snackbar in both
languages), `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`, `npm test` (contrast: 25 rules), `npm run build`: ok;
- `npm run check`: ok (34 of 34 snapshots after updating the 10 with History rows, 20 of 20 flows including
  "upcoming dates and History packs open their day on the calendar", accessibility 1806 controls in 6 settings
  including dark, every control named with a 48 px target, no unused code), run with the environment's preinstalled
  Playwright browser;
- History and the opened Calendar looked at on a Pixel 7 emulation in Italian light and English dark: focus ring
  clear of the edit button, the overlap warning still wraps under its icon, 1 November shown selected;
- APK build not tried: no Android SDK in this environment (Java is).

## 2026-12-21 — Upcoming dates open their day on the calendar

**What:** every row of the two agendas (Today's "Upcoming dates" and "Upcoming periods" under the calendar) is now a
button with a chevron on the right. Tapping it opens the Calendar on that day's month, with the day selected and its
details shown under the grid, scrolls the day into view and moves focus to it, so TalkBack reads what the calendar
knows about it. From the Calendar tab a later month slides in like with the arrows. Screen readers hear the row
followed by "Mostra nel calendario" / "Show on the calendar" (new `calShow` text in both languages). The rows keep
their look; they get the same pressed fill and inner focus ring as the other row buttons.

**Why:** a change of kind (a small feature) after wording, dependency and visual days. "When is my next period?"
was answered in a list, but seeing that day among the pack bands meant opening Calendar and paging months by hand,
which for a period two or three months ahead (holidays, trips) took several taps.

**Files:** `src/views.js` (one `agRow` helper for both agendas), `src/app.js` (`calShow` action), `src/styles.css`,
`src/i18n.js`, `scripts/test-e2e.mjs` (new flow), 14 snapshots in `scripts/golden/` (Today, questions, long pack,
overlap, info sheet and Calendar in both languages), `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`, `npm test` (contrast: 25 rules), `npm run build`: ok;
- `npm run check`: ok (34 of 34 snapshots after updating the 14 with agendas, 20 of 20 flows including the new
  "upcoming dates open their day on the calendar", accessibility 1698 controls in 6 settings including dark, every
  control named with a 48 px target, no unused code), run with the environment's preinstalled Playwright browser;
- Today and Calendar looked at on a Pixel 7 emulation in Italian light and English dark: chevrons clear of the text,
  long subtitles wrap, the selected day lands in view;
- APK build not tried: no Android SDK in this environment (Java is).

## 2026-12-20 — The delete confirm looks like a delete

**What:** the "Delete" button that confirms removing a pack was a text button in the error red, next to "Cancel" in
the berry accent, so the two looked alike and the difference lay mostly in the label. It is now a filled button in
the error colour with the bin icon used on History rows. The "Delete" that confirms removing the copy of unreadable
data (backup sheet) was a berry filled button and gets the same look. A new `--md-sys-color-on-error` token
(`#ffffff` light, `#690005` dark, the Material 3 values) gives the text and icon colour; the contrast test picks
the new rule up on its own (white on `#b3261e` 6.5:1, `#690005` on `#ffb4ab` well above 4.5:1). The unused
`.btn.text.danger` rule is replaced. Open problem 4 of `docs/design/REPORT.md` is marked as addressed.

**Why:** a destructive step should be recognisable at a glance; this was an open point of the redesign report, and
a change of kind (visual) after wording and dependency days.

**Files:** `src/dialogs.js`, `src/styles.css`, `scripts/golden/it-dialog-delete.html`,
`scripts/golden/en-dialog-delete.html`, `docs/design/REPORT.md`, `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is
untouched.

**Checks:**
- `npm ci`, `npm test` (contrast: 25 rules, one more), `npm run build`, `npm run sync`: ok;
- `npm run check`: ok (34 of 34 snapshots after updating the two delete-dialog ones, 19 of 19 flows including
  deleting a pack and the unreadable copy, accessibility 1542 controls in 6 settings including dark, no unused
  code), run with the environment's preinstalled Playwright browser;
- delete dialog looked at in Italian light, English dark, 360 px and text at 200%: the button fits, no overflow;
- APK build not tried: no Android SDK in this environment (Java is).

## 2026-12-19 — Clear the dev-tool audit issues that have a fix

**What:** ran `npm audit fix`, which only touches `package-lock.json` and moves five dev-only transitive packages to
patched releases inside their existing ranges: `minimatch` 11.0.5 → 11.0.18 (the one "high" issue), `glob` 14.0.4
→ 14.0.9, `semver` 7.8.5 → 7.8.6, `cross-spawn` 7.0.6 → 7.1.2 and `@isaacs/nonrecursive-glob-match` 1.1.0 → 1.1.9.
All of them are flagged `dev` in the lockfile (used by the Capacitor CLI and `@capacitor/assets`), so nothing in the
app or the APK changes. `package.json` is unchanged.

The 4 remaining reports are one chain with no fix published: `css-what` ← `css-select` ← `node-html-parser` ←
`@capacitor/assets` (any version). That tool only runs locally for `npm run icons` on our own files, so the risk is
low; it waits for an upstream release.

**Why:** roadmap item 7; a quiet maintenance step after several wording days that halves the audit list and removes
the only high-severity entry.

**Files:** `package-lock.json`, `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`, `npm test`, `npm run build`, `npm run sync`: ok;
- `npm audit`: 8 issues (1 critical, 1 high, 6 moderate) → 4 moderate; `npm audit --omit=dev`: 0 vulnerabilities;
- `npm run icons` regenerated the 74 Android icons byte-for-byte identical (no file changed);
- `npm run check`: ok (34 of 34 snapshots identical, 19 of 19 flows, accessibility 1542 controls in 6 settings
  including dark, no unused code), run with the environment's preinstalled Playwright browser;
- APK build not tried: no Android SDK in this environment (Java is).

## 2026-12-17 — Italian texts name the "Storico" tab

**What:** Italian texts that sent the user to "lo storico" now name the tab, like English names "History":
- overlap hint: "controlla le date nello storico" becomes "controlla le date nella scheda Storico", and its button
  "Apri storico" becomes "Apri Storico";
- delete dialog: the pack "sparisce dallo storico" becomes "sparisce dalla scheda Storico";
- damaged-data notice: "Controlla lo storico." becomes "Controlla la scheda Storico.";
- answer error: "Controlla le date nello storico." becomes "Controlla le date nella scheda Storico.".

The Italian terms for pack, period and break ("blister", "ciclo", "pausa") were reread across Settings, backup and
pill texts and are already used consistently, so nothing else changed. English is unchanged.

**Why:** last open point of the wording review in the roadmap; "lo storico" read as a generic word, while the tab the
user has to open is labelled "Storico".

**Files:** `src/i18n.js`, `scripts/golden/it-overlap-today.html`, `scripts/golden/it-dialog-delete.html`,
`DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`, `npm test`, `npm run build`, `npm run sync`: ok;
- `npm run check`: ok (34 of 34 snapshots after updating the two with the changed texts, 19 of 19 flows,
  accessibility 1542 controls in 6 settings including dark, no unused code), run with the environment's preinstalled
  Playwright browser;
- APK build not tried: no Android SDK in this environment (Java is).

## 2026-12-16 — Update Capacitor to 8.7.1

**What:** updated `@capacitor/core`, `@capacitor/android` and `@capacitor/cli` from 8.6.3 to 8.7.1 (minor release
inside Capacitor 8, exact versions pinned as before). The 8.7 Android library only changes Java sources: camera and
microphone requests are now granted only to the app's own origin, the cookie bridge does nothing while that plugin is
off, and the built-in Cookies, Http and SystemBars plugins can be disabled from the config. Its `build.gradle` and the
CLI's Android templates are byte-for-byte the same as in 8.6.3, so the SDK levels and Gradle setup do not change. The
`@capacitor/core` JavaScript is unchanged (only its docs differ). The CLI moves to `tar` 8, which drops three
transitive dev packages. No code changes were needed.

**Why:** a change of kind after three wording days; a small, safe dependency step that brings Capacitor's security
fixes in before the bigger Capacitor 9 upgrade.

**Files:** `package.json`, `package-lock.json`, `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`, `npm test`, `npm run build`, `npm run sync`: ok;
- `npm run check`: ok (34 of 34 snapshots identical, 19 of 19 flows, accessibility 1542 controls in 6 settings
  including dark, no unused code), run with the environment's preinstalled Playwright browser;
- `npm audit --omit=dev`: 0 vulnerabilities; the dev-only tools went from 9 to 8 reported issues (all in
  `@capacitor/assets` and CLI dependencies, already there before);
- APK build not tried: no Android SDK in this environment (Java is).

## 2026-12-15 — Clearer pill change dialog and consistent "History"

**What:**
- The pill change dialog ("Da quando prendi …?") explained the "From the current pack" choice with "Se cambia anche
  lui", where "lui" had no clear subject. It now reads "Se il cambio vale anche per questo blister, le sue date
  vengono ricalcolate con il nuovo schema." The English text, "If it switches too", becomes "If the change also
  applies to this pack".
- English texts that pointed to "the history" now name the tab, "History", like the overlap hint and its "Open
  History" button already did: the delete dialog, the damaged-data notice and the answer error.

**Why:** next step of the wording review in the roadmap; the pill change dialog is where a user decides whether
dates already shown get recalculated, so its explanation has to be unambiguous.

**Files:** `src/i18n.js`, `src/app.js` (comment), `scripts/golden/en-dialog-when.html`,
`scripts/golden/it-dialog-when.html`, `scripts/golden/en-dialog-delete.html`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm ci`, `npm test`, `npm run build`: ok;
- `npm run check`: ok (34 of 34 snapshots after updating the three with the changed texts, 19 of 19 flows,
  accessibility 1542 controls, no unused code);
- APK build not tried: no Android SDK in this environment.

## 2026-12-14 — Italian articles before numbers and dates

**What:** Italian texts that put an article in front of a date or a count now follow the number's sound:
- "dal 8 marzo" becomes "dall'8 marzo", "dal 11" becomes "dall'11" (pack count on Today, History summary);
- "iniziato il 11 marzo" becomes "iniziato l'11 marzo" (overlap warning in the pack sheet);
- "Mostra tutti i 84" and "Tutti i 84 giorni" become "gli 84" (long packs on Today);
- the calendar legend reads "Placebo o pausa saltate", feminine like every other "placebo saltate" in the app.

A small helper in `src/i18n.js` picks the form for numbers read with a vowel (8, 11, 80–89, 800–899). English is
unchanged.

**Why:** first step of the wording review in the roadmap; these were grammar mistakes an Italian reader notices on
days 8 and 11 of every month and on every 84-day pack.

**Files:** `src/i18n.js`, `scripts/test-logic.mjs` (new cases for both forms), `scripts/golden/it-calendar.html`
(legend text), `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- new tests failed before the change and pass after;
- `npm ci`, `npm test`, `npm run build`: ok;
- `npm run check`: ok (34 of 34 snapshots after updating the one with the legend, 19 of 19 flows, accessibility 1542
  controls, no unused code);
- APK build not tried: no Android SDK in this environment.

## 2026-12-12 — Redesign and optimization tried on a phone and merged

**What:** a debug build of `optimize` (with the v2.0.37 fix) was installed on a Galaxy S22 with Android 16, next to
the release app, and tried before the merge. `optimize` goes into `redesign` with PR #6 and `redesign` into `main`
with PR #5, so `main` gets one push and the workflow publishes one release. The two reports and the roadmap no longer
describe the work as local and untried; an old Android 7 WebView is still to be tried.

**Files:** `docs/design/REPORT.md`, `docs/optimization/REPORT.md`, `ROADMAP.md`, `DEVLOG.md`.

## 2026-12-12 — v2.0.37 contrast fix merged into the redesign

**What:** `origin/main` (v2.0.37, legible taken and skipped pills) merged into `redesign`. The redesign already checks
every `color-mix()` colour over its background (section 3 of `scripts/test-contrast.mjs`), so its version of the test
is kept and the fix's section, written for the old stylesheet's rules, is left out. What the fix was for is carried
over: a skipped placebo or break day is no longer faded with `opacity: .45` but drawn as an empty pocket crossed out,
with its number in `on-surface-variant` on `--pocket` (checked at 4.5:1). The test now fails if `.pill.skip` goes
back to opacity.

**Checks:** `npm test`, `npm run build`; Today with a skipped placebo or break week in Chromium, light and dark: crossed-out pockets, numbers legible.

## 2026-12-12 — Optimization, phase 8: final report

**What:** `docs/optimization/REPORT.md`:
- what each phase did, and the decisions and why;
- `redesign` and `optimize` measured back to back;
- open problems, what to try on a phone, the branches.

Full page builds with 130 packs go from about 320 to 35 ms at CPU 4×, a calendar tap from 36 to 3 ms. The bundle is
16 KB smaller, but 65 bytes larger compressed.

**Why:** the roadmap ends with a report that can be read without the phase documents.

**Files:** `docs/optimization/REPORT.md` (new), `docs/optimization/shots/08-final-*.json`,
`docs/optimization/05-modules.md` (`app.js` has 513 lines, not 511), `DEVLOG.md`, `ROADMAP.md`.

**Checks:** `npm run check` on `optimize` after the merge: ok.

## 2026-12-12 — Optimization, phase 7: npm run check and a search for unused code

**What:** (details in `docs/optimization/08-tooling.md`)
- `npm run check` runs the tests, the unused-code search, the user flows with the snapshots and the accessibility
  check, in that order.
- New `scripts/unused.mjs`: exports of `src/` (except `logic.js`) that no other file uses, texts no code reads, texts
  in one language only. It found `regFor`, now private to `dialogs.js`.
- The file table of both READMEs lists the new modules and scripts; `npm run check` is next to `npm test`.

**Why:** one command for everything that has to pass before a commit, and dead code found by a script, not by eye.

**CI:** the GitHub workflow is unchanged (`npm test` and the APK build). The browser checks need a browser
that Playwright downloads on every run, in a workflow meant to build and sign the APK; they run locally with
`npm run check`.

**Files:** `scripts/unused.mjs` (new), `package.json`, `src/dialogs.js`, `README.md`, `README.it.md`,
`docs/optimization/08-tooling.md`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm run check`: ok (tests, unused code, 34 of 34 snapshots, 19 of 19 flows, accessibility)
- screenshots: no overflow, no console errors; bundle byte-identical

## 2026-12-12 — Optimization, phase 6: icons prepared at build time and a compact catalog

**What:** (details in `docs/optimization/07-bundle.md`)
- An esbuild plugin in `scripts/build.mjs` removes `xmlns`, `width` and `height` from the icons and adds their class
  and `aria-hidden` at build time; `icon()` is a lookup.
- `src/catalog.js` is written in a compact form by the new `scripts/catalog-format.mjs` (one array per pill, leaflet
  links as two numbers, ingredients written once). The current file was converted without network, and the decoded
  list is equal to the old one.
- The texts stay in one file: one language alone is not measurably faster to load.

`www/app.js` goes from 135,332 to 117,106 bytes (gzip 39,635 to 39,179).

**Why:** less code to download into the APK and to parse at every start.

**Files:** `scripts/build.mjs`, `scripts/bench.mjs`, `scripts/catalog-format.mjs` (new), `scripts/pills.mjs`,
`scripts/test-logic.mjs`, `src/icons.js`, `src/catalog.js`, `scripts/golden/*`, `docs/optimization/07-bundle.md`,
`docs/optimization/shots/06-*.json`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm test`: ok, with a round-trip test of the catalog format
- `npm run test:e2e`: 34 of 34 snapshots identical after the declared update (icon attributes), 19 of 19 flows
- `node scripts/shots.mjs --a11y`: ok; 68 screenshots pixel-identical to phase 5

## 2026-12-12 — Optimization, phase 5: HTML built from user data checked

**What:** (details in `docs/optimization/06-escaping.md`)
- Every interpolation in the HTML of the app classified: texts of the app, numbers, dates checked by `isDate`, and
  text from the user, which is always escaped. The only free text a backup can carry is the pill id. No hole found,
  so the app code is unchanged.
- Two new user flows: a pasted backup and saved data with `</textarea></select>"><img onerror…><script>` in every
  string field. A watcher records any foreign element or `on…` attribute while every section and sheet is opened.

**Why:** the pages are built as text into `innerHTML`, and a backup can be pasted from anywhere.

**Files:** `scripts/test-e2e.mjs`, `docs/optimization/06-escaping.md`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm test`: ok
- `npm run test:e2e`: 34 of 34 snapshots identical, 19 of 19 flows passed; removing an `esc()` makes them fail
- `node scripts/shots.mjs --a11y`: ok; screenshots: no overflow, no console errors

## 2026-12-12 — Optimization, phase 4: `app.js` split into views, dialogs and icons

**What:** (details in `docs/optimization/05-modules.md`)
- New `src/views.js` (the pages), `src/dialogs.js` (sheets and dialogs) and `src/icons.js` (the icons), moved from
  `app.js` without rewriting. The views read a context that `render()` sets with `useContext()`; they have no DOM
  access.
- `reminders.js` also registers the notification texts and reads the permissions, with the plugin passed in.
- The two inline styles became CSS rules; the reduced-motion check and the snackbar, FAB and swipe numbers are named.
- The imports of `app.js` are in the order that compresses best.

`app.js` goes from 974 to 513 lines (the target was 400: the handlers stay with the state they change).

**Why:** a 974-line file mixed HTML, events and platform calls; the views can now be read and tested on their own.

**Files:** `src/app.js`, `src/views.js`, `src/dialogs.js`, `src/icons.js` (new), `src/reminders.js`, `src/styles.css`,
`scripts/test-logic.mjs`, `scripts/golden/{it,en}-{setup,calendar}.html`, `docs/optimization/05-modules.md`,
`docs/optimization/shots/04-*.json`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm test`: ok, with tests for `registerTexts` and `readPermissions`
- `npm run test:e2e`: 34 of 34 snapshots identical after the declared update of 4 (inline styles), 17 of 17 flows
- `node scripts/shots.mjs --a11y`: ok; 68 screenshots pixel-identical to phase 3
- `www/app.js` gzip 39,635 B (phase 3: 39,698); render times unchanged within noise

## 2026-12-12 — Optimization, phase 3: reminders scheduled again only when they change

**What:** (details in `docs/optimization/04-reminders.md`)
- New `src/reminders.js`, used by `app.js` for both scheduling and the test notification:
  - `reminderList()` builds the notifications (pure, tested in Node);
  - `CHANNEL` and `LOOK` hold the channel, the icon and the colour once;
  - `syncReminders()` leaves the pending notifications alone when the list is the one it scheduled last time and the
    same ids are pending.
- Before, every save, every return to the foreground and every change of day cancelled and rescheduled up to 60
  notifications.

**Why:** the bridge calls to Android were made even when nothing had changed.

**Files:** `src/reminders.js` (new), `src/app.js`, `scripts/test-logic.mjs`, `docs/optimization/04-reminders.md`,
`docs/optimization/shots/03-measure.json`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm test`: ok
  - `reminderList` gives the same objects as the old code at four moments, in two languages;
  - a fake plugin counts the calls: a return to the app with nothing changed only reads the pending notifications.
- `npm run test:e2e`: 34 of 34 snapshots identical, 17 of 17 flows passed
- `node scripts/shots.mjs --a11y`: ok; screenshots: no overflow, no console errors
- not tried on a phone: to check before merging into `main` (see the phase document)

## 2026-12-12 — Optimization, phase 2: targeted rendering

**What:** (details in `docs/optimization/03-render.md`)
- `render()` keeps the HTML it last put on screen. An unchanged page is not built again, and an unchanged open
  dialog stays. When only the dialog changes, only the dialog is replaced.
- A tapped calendar day updates its two cells and the details in place through the new `dayCell()`, which
  `calendarView` also uses. Focus now stays on the tapped day; before, it fell back to the page.
- History rows get `content-visibility: auto`, with `overflow-clip-margin` so focus rings and the row flash are not
  clipped, inside `@supports`. Not applied to Settings, where it caused a layout shift.

With CPU 4×, a calendar tap goes from 19.5 to 3.5 ms. Opening or closing a sheet over 130 packs goes from 133 to
30 ms, and switching between Today and History with 130 packs from 107 to 38 ms.

**Why:** after phase 1 most of the time was in rebuilding and laying out the whole page on every action.

**Files:** `src/app.js`, `src/styles.css`, `scripts/test-e2e.mjs` (calendar check, new sheet flow),
`scripts/shots.mjs` (render timings for alternating taps), `docs/optimization/03-render.md`,
`docs/optimization/shots/`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm test`: ok
- `npm run test:e2e`: 34 of 34 snapshots identical, 17 of 17 flows passed
- `node scripts/shots.mjs --a11y`: ok
- 68 screenshots identical, pixel by pixel, to phase 1's; no overflow, no console errors
- layout shift 0 in every section and while scrolling History with 130 packs

## 2026-12-12 — Optimization, phase 1: overlap checks in one pass, date formatters made once

**What:** (details in `docs/optimization/02-checks.md`)
- `overlapsOf()` in `src/checks.js` finds the overlapping packs of the whole diary in one pass over the packs sorted
  by date, instead of comparing every pack with every other one at each render. `overlapCount`, `newestOverlapping`
  and History use it.
- `strings()` in `src/i18n.js` creates one `Intl.DateTimeFormat` per date format, once, instead of one per call
  through `toLocaleDateString`.

With CPU 4×, Today with 130 packs goes from 46.6 to 10.7 ms per render, History with 130 packs from 359 to 122 ms,
and a tap on a calendar day from 35.6 to 17.6 ms.

**Why:** the profile of phase 0 put half of the time of History in `toLocaleDateString` and most of the time of
Today with a long diary in the quadratic overlap checks.

**Files:** `src/checks.js`, `src/i18n.js`, `src/app.js` (History reads the map), `scripts/test-logic.mjs`
(1000 random diaries checked against `overlappingPack`), `scripts/shots.mjs` (`OVERLAP` diary and two scenes),
`scripts/test-e2e.mjs` (overlap hint flow), `scripts/golden/` (4 new snapshots, recorded with the old code),
`scripts/bench.mjs`, `docs/optimization/02-checks.md`, `docs/optimization/shots/`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm test`: ok
- `npm run test:e2e`: 34 of 34 snapshots identical, 16 of 16 flows passed
- `node scripts/shots.mjs --a11y`: ok; screenshots: no overflow, no console errors
- `node scripts/shots.mjs --render`, old and new build back to back: every action as fast or faster

## 2026-12-12 — Optimization, phase 0: baseline and safety nets

**What:** the safety nets and the measurements the next phases are judged against (details in
`docs/optimization/01-baseline.md`). No app code changed.
- **DOM snapshots.** `node scripts/shots.mjs --dom` saves the HTML of the 15 scenes, in Italian and English, in
  `scripts/golden/` (30 files). `--dom --check` compares them byte for byte.
- **User flows.** `scripts/test-e2e.mjs` runs 15 flows with Playwright on the built app: first launch, the two
  questions, add, edit, delete and undo, pill switch, custom regimen, reminder time, calendar, language, backup,
  unreadable data and closing dialogs. Each checks what is saved, the messages and focus, and fails on console
  errors. `npm run test:e2e` builds, then runs both nets. Two mistakes put in on purpose (focus after a delete, a
  class on the title) were caught by them.
- **Measurements.**
  - `scripts/bench.mjs` gives the bundle by module and timings of the pure functions with 6, 30 and 130 packs.
  - `node scripts/shots.mjs --render` gives the tap-to-layout time per action, median of 30, CPU 4×.
  - History with 130 packs takes 381–426 ms per render, and Today goes from 14–17 to 59–62 ms when the diary has 130
    packs. A CPU profile puts the time in `date()` of `i18n.js` (a new `Intl` formatter per call) and in `d2n()`,
    called by the overlap checks. The date fix is added to phase 1.
- `scripts/shots.mjs` exports its helpers to the tests, runs its command line only as a script and accepts raw text
  as saved data.

**Why:** the roadmap requires behaviour to stay identical, proven by tests, and every phase to be measured against
the same baseline.

**Files:** `scripts/test-e2e.mjs`, `scripts/bench.mjs`, `scripts/golden/` (new), `scripts/shots.mjs`,
`package.json` (`test:e2e`), `docs/optimization/01-baseline.md`, `docs/optimization/shots/00-baseline/`,
`docs/optimization/roadmap.md`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm test`: ok
- `npm run build`: ok
- `npm run test:e2e`: 30 of 30 snapshots identical, 15 of 15 flows passed
- `node scripts/shots.mjs --a11y`: ok
- screenshots of 4 variants × 15 scenes (outside the repository): no overflow, no console errors

## 2026-12-12 — Plan for the code optimization

**What:** `docs/optimization/roadmap.md` (in Italian, like the redesign brief) plans the optimization of the code in
nine phases. The rules are those of the redesign, plus one: every phase must keep the DOM of every scene byte-identical
and pass end-to-end user flows. Its starting numbers are measured:
- the bundle by module: interface 36.5 KB, strings 27.9, pill catalog 22.8, icons 19.5, Capacitor 15;
- the pack-overlap checks cost 8 ms per render with 130 packs on desktop, because they are quadratic;
- reminders are all cancelled and up to 60 rescheduled on every save, resume and day change;
- `app.js` has 963 lines and 13 mutable globals.

The same commit fixes `docs/design/REPORT.md`, which said `@fontsource-variable/roboto-flex` is a runtime dependency:
it is a devDependency.

**Why:** the user asked for a code optimization roadmap with the same rules as the redesign.

**Files:** `docs/optimization/roadmap.md` (new), `docs/design/REPORT.md`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm test`: ok
- `npm run build`: ok
- The measurements in the plan come from an esbuild metafile and a Node benchmark of `compute`, `buildMap`,
  `planNotifications` and the overlap checks with 6, 30 and 130 packs.

## 2026-12-11 — Redesign, phase 7: polish

**What:**
- **Icons.** The launcher icon, the splash screens and the status bar icon use the app's new mark: the small foil
  pack of the first-launch screen, with one empty pocket and today's tablet in berry. They are drawn by the new
  `scripts/draw-icons.py` (Pillow) into `assets/`, and `npm run icons` turned them into the Android files.
- **Colours.** The notification colour (`iconColor`, in `capacitor.config.json` and `app.js`) is `#962A4B` and the
  Android background is paper `#F5F1EA`.
- **Older WebViews.** The History row flash gets a plain `primary-container` fill before `color-mix()`, with its
  contrast in `npm test`, and the body gets `100vh` before `100dvh`.
- **Script.** `scripts/shots.mjs` has two new modes. `--a11y` runs every scene in Italian and English, light and
  dark, at 360 px and with text at 200 %, and checks control names, 48 px targets, icons hidden from TalkBack,
  overflow and console errors. `--readme` takes the README screenshots.
- **README.** New screenshots (reduced to 256 colours with Pillow) and logo. In both languages, the design paragraph
  and the file table describe the new look, the font subset and the tools.
- **Report.** `docs/design/REPORT.md` sums up the redesign.

**Why:** phase 7 of the brief: a complete final check, icon and splash in the new palette, up-to-date screenshots
and README, and the report.

**Files:** `scripts/draw-icons.py` (new), `assets/*.png`, `android/app/src/main/res/` (generated icons and splash
screens, `drawable/ic_stat_notify.xml`), `capacitor.config.json`, `src/app.js` (notification colour),
`src/styles.css` (fallbacks), `scripts/test-contrast.mjs`, `scripts/shots.mjs`, `README.md`, `README.it.md`,
`docs/logo.png`, `docs/screenshots/`, `docs/design/REPORT.md` (new), `docs/design/shots/07-polish/`, `DEVLOG.md`,
`ROADMAP.md`.

**Checks:**
- `npm test`: ok (35 pairs, the 2 new ones for the flash fallback)
- `npm run build`: ok
- `npm run icons` (local `@capacitor/assets` 4.0.0): 74 Android assets generated. The manifest and the adaptive icon
  XML were rewritten with the same content and were left out of the commit.
- `node scripts/shots.mjs docs/design/shots/07-polish`: 4 variants × 15 scenes, no overflow, no console error
- `node scripts/shots.mjs --a11y`: 6 settings × 15 scenes, 1386 controls. Every control has a name and a 48 px
  target, no overflow, no error.
- `node scripts/shots.mjs --readme`: 16 screenshots, no error
- `./gradlew assembleDebug`: not run, because there is no Android SDK in this environment

## 2026-12-11 — Redesign, phase 6: performance

**What:** `www/` goes from 549 KB to 259 KB (540 KB before the redesign), and first contentful paint goes from 356 ms
to about 290 ms at CPU 4× (details and table in `docs/design/06-performance.md`).
- The font is a subset of Roboto Flex: Latin only, with the axes the app uses in the ranges it uses (wght 400–750,
  wdth 75–100 %, GRAD −50–0, opsz whole range) and the other axes pinned. It goes from 319 KB to 96 KB. It is made
  by `scripts/subset-font.py` with Python fonttools and brotli: a tool run by hand, not a dependency of the project.
  The result `src/fonts/roboto-flex.woff2` is committed, so the build does not need Python.
- `npm run build` minifies `app.js` and `styles.css` with esbuild, which is already installed. The CSS has no target,
  so `linear()`, `color-mix()`, View Transitions and the scroll-driven rules come out unchanged.
- The unused `water_drop` icon and three unused CSS rules (`.card.high`, `.li-t`, `.loading`) are gone. Hard-coded
  durations and radii now use their tokens.

**Why:** phase 6 of the brief asks for a font subset, only the icons that are used, no unused CSS and no forced
layouts while rendering. The font was 59 % of `www/`.

**Files:** `scripts/subset-font.py` (new), `src/fonts/roboto-flex.woff2` (new), `scripts/build.mjs`, `src/styles.css`
(`@font-face` ranges, rules removed, tokens), `src/app.js` (icon import), `docs/design/06-performance.md` (new),
`docs/design/shots/06-performance/`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm test`: ok
- `npm run build`: ok; the modern CSS features are still in the minified `www/styles.css`
- `node scripts/shots.mjs docs/design/shots/06-performance`: 4 variants × 15 scenes, no overflow, no console error;
  pixel comparison with phase 5: same page sizes, text the same
- `node scripts/shots.mjs --measure`, 3 runs, plus 2 runs of the phase 5 build for comparison: no metric worse

## 2026-12-11 — Redesign, phase 5: motion

**What:** motion rebuilt on `transform` and `opacity` only (details in `docs/design/05-motion.md`). Section changes
cross-fade with View Transitions where the WebView has them (Chrome 111+), with the top bar and nav bar kept still;
older WebViews keep the fade of the page's children. Today's tablet pops into place with a spring at the first Today of
a launch, after answering the question of the day (in the app or from a notification) and when the diary starts;
yesterday's pocket settles at the same time. Presses scale to 0.95 with the spring instead of morphing the corner
radius. The extended FAB is the icon with a label tucked under it that slides and fades on scroll, instead of animating
its width. Dialogs scale in with the spring; the calendar selection ring, the top bar hairline and the History row
flash now fade instead of animating shadows or background colours. With reduced motion all of it is off. The
overlap shortcut from Today renders History at once (no transition), because it scrolls to a row right away. The
render no longer forces a layout (`void app.offsetWidth`) to restart the page fade: the children are new elements on
every render.

**Why:** the brief asks for motion that is calm, cheap on old phones and off with reduced motion; the old FAB and
press morphs relaid or repainted on every frame.

**Files:** `src/app.js` (`setTab`, `render`, `todayView`, answers and setup set `ui.fresh`), `src/styles.css`,
`docs/design/05-motion.md` (new), `docs/design/shots/05-motion/`, `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is
untouched.

**Checks:**
- `npm test`: ok
- `npm run build`: ok
- Playwright with motion on and off: animations as described, FAB label hidden and shown, still named "Aggiungi",
  label tap opens the sheet; nothing animates with reduced motion; no errors
- `node scripts/shots.mjs docs/design/shots/05-motion today,history,calendar,snackbar,dialog-delete`: no overflow, no
  console error
- `node scripts/shots.mjs --measure`: frame times as in phase 0 (0 dropped frames while scrolling 30 packs)

## 2026-12-11 — Redesign, phase 4g: first launch and empty states

**What:** the first-launch screen opens with a small foil pack, slightly turned, as the app's mark (two rows of
tablets, the first in the accent colour), built from the same `.foil` and `.pill` components as Today and hidden from
TalkBack; it replaces the pink square with a pill icon. The form card, the "I have a backup" link and the empty
"no upcoming periods" text take the new tokens and the section layout from the earlier phases.

**Why:** the audit found the first screen said nothing about the app; the blister is the signature element.

**Files:** `src/app.js` (`setupView`), `src/styles.css`, `docs/design/shots/04g-empty-onboarding/`, `DEVLOG.md`,
`ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm test`: ok
- `npm run build`: ok
- `node scripts/shots.mjs docs/design/shots/04g-empty-onboarding setup`: no overflow, no console error in the four
  variants

## 2026-12-11 — Redesign, phase 4f: sheets and dialogs

**What:** sheets and dialogs are raised paper (28 px corners, warm shadow, a darker warm scrim). The "When do you
start Yaz?" dialog shows its two answers as full-width stacked buttons with Cancel below, instead of two tonal
buttons of different widths wrapping under Cancel. Delete in the delete dialog is drawn in the error colour. The pill
picker drops the identical pill avatar from its 70-odd rows; only the pill in use gets a check and a bolder name.
Fields are 56 px raised paper with 12 px corners; the segmented control grows with its labels. Spoken labels, focus
and Back handling are unchanged.

**Why:** the audit found the "when" choice looked accidental and the picker repeated the same icon on every row.

**Files:** `src/app.js` (`dialogView`), `src/styles.css`, `docs/design/shots/04f-sheets-dialogs/`, `DEVLOG.md`,
`ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm test`: ok
- `npm run build`: ok
- `node scripts/shots.mjs docs/design/shots/04f-sheets-dialogs sheet-add,sheet-picker,sheet-info,sheet-backup,dialog-when,dialog-delete,snackbar`:
  no overflow, no console error, every tap reachable in the four variants

## 2026-12-11 — Redesign, phase 4e: Settings

**What:** Settings is split into three labelled groups on the paper ("Pillola e promemoria", "Ricetta", "App e dati";
English "Pill and reminders", "Prescription", "App and data"), each a ruled list. One control style per kind:
outlined buttons open or change something (Change, Try, Allow, Move, Open), a filled button only to turn notifications
on, tonal fields for values (time, packs, language). "Packs per prescription" gets its own icon (stacks) instead of
repeating the prescription icon. With large text the controls move under the row text (phase 4d layout).

**Why:** the audit found one long card with a different control shape on every row and two rows with the same icon.

**Files:** `src/app.js` (`settingsView`, `stacks` icon), `src/i18n.js` (`groupPill`, `groupRx`, `groupApp` in both
languages), `src/styles.css`, `docs/design/shots/04e-settings/`, `docs/design/shots/04d-history/` (retaken after the
row margin fix), `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm test`: ok (the language key check covers the new strings)
- `npm run build`: ok
- `node scripts/shots.mjs docs/design/shots/04e-settings settings,sheet-backup`: no overflow, no console error in the
  four variants

## 2026-12-11 — Redesign, phase 4d: History

**What:** History is a ruled list on the paper instead of a card; year headers are accent labels. List rows (here, in
Settings and in the pill picker) lay out as avatar · text · control and, when the text needs the room (large text,
narrow screens), the control moves under the text, aligned to the right, instead of squeezing the text into a narrow
column. The edit and delete buttons keep their 48 px targets with lighter 22 px icons; delete is drawn in the quieter
outline colour, so the destructive action no longer weighs as much as edit. Labels and focus handling are unchanged.

**Why:** the audit found twenty identical icon buttons in ten rows and, with text at 200 %, subtitles of one or two
words per line.

**Files:** `src/app.js` (`historyView`), `src/styles.css`, `docs/design/shots/04d-history/`, `DEVLOG.md`,
`ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm test`: ok
- `npm run build`: ok
- `node scripts/shots.mjs docs/design/shots/04d-history history,dialog-delete,snackbar,sheet-picker`: no overflow, no
  console error, every tap reachable in the four variants

## 2026-12-11 — Redesign, phase 4c: Calendar

**What:** the filled bands with outlined edges become thin bars under the day numbers: solid for active pills, hollow
for placebo, dashed for the break, faded when they are a forecast; they still run on across days of the same kind
and round off where a pack, a kind or a week changes. The expected period is an accent square (dashed while it is a
forecast), today a filled ink square, the pack start a small accent mark in the corner. Day cells grow with large
text so the bars never cross the numbers, and the month arrows stay on one line. The legend uses the same marks. The
upcoming periods are an agenda like Today's (when on the left, the date and what is known about it on the right),
with the current pack's period in the accent colour and skipped ones in ochre. Spoken labels are unchanged.

**Why:** the audit found the calendar dense: seven kinds of marks and heavy pink bands; bars keep the pack visible but
let the period and today stand out.

**Files:** `src/app.js` (`periodsView`), `src/styles.css`, `scripts/test-contrast.mjs` (bars and today's cell),
`docs/design/shots/04c-calendar/`, `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm test`: ok (33 pairs)
- `npm run build`: ok
- `node scripts/shots.mjs docs/design/shots/04c-calendar calendar`: no overflow, no console error in the four
  variants

## 2026-12-11 — Redesign, phase 4b: Today

**What:** the pack is now a warm foil card, the one raised and shaded object of the app: the weekdays are printed
above the pockets like on a real pack (computed from the pack's first day, so a pack started on Sunday reads
D L M M G V S), tablets have a little depth, a taken pill leaves an empty pocket, today's tablet is the only one in
the accent colour. The count and its title sit on the paper above the card and wrap with large text. The upcoming
dates are an agenda without the repeated avatars: when on the left ("Tra 6 giorni", then the date), what on the right,
the expected period in the accent colour; with large text the two columns stack. The pack count and the long-pack
"Show all" button live inside the foil card. The spoken label of the pack is unchanged; the printed weekdays are
hidden from TalkBack.

**Why:** the audit found three competing focal points, a noisy past (dashed circles) and the same avatar on every
row; the direction makes the blister the signature element.

**Files:** `src/app.js` (`todayView`, `nextView`), `src/styles.css`, `scripts/test-contrast.mjs` (five pairs on the
foil and on placebo tablets), `docs/design/shots/04b-today/`, `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm test`: ok (32 pairs); the printed weekdays first measured 4.28:1 and were darkened to pass 4.5:1
- `npm run build`: ok
- `node scripts/shots.mjs docs/design/shots/04b-today today,question-break,question-pack,long-pack`: no overflow, no
  console error in the four variants; the 84 + 7 pack shows days 22–49 with "Mostra tutti i 91" inside the card

## 2026-12-11 — Redesign, phase 4a: top bar and navigation

**What:** the nav bar sits on the paper with a hairline above it; the current section is a raised paper indicator
with the accent icon and a bold label. The bar grows with large text, and the FAB, the snackbar and the page padding
now follow its real height through `--nav-space`, kept up to date by a `ResizeObserver` on the bar (it runs only when
the bar changes size). Long labels hyphenate ("Calenda-rio", "Impostazi-oni") instead of overflowing. The top bar gets a
hairline instead of a tinted fill when the page scrolls, and the pill chip is raised paper.

**Why:** with text at 200 % the bar covered the History FAB, which could not be tapped (audit, accessibility).

**Files:** `src/styles.css`, `src/app.js`, `docs/design/shots/04a-nav/`, `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is
untouched.

**Checks:**
- `npm test`: ok
- `npm run build`: ok
- `node scripts/shots.mjs docs/design/shots/04a-nav today,history,settings,sheet-add,snackbar`: no overflow, no console
  error, every tap reachable in all four variants, including the FAB with text at 200 %

## 2026-12-11 — Redesign, phase 3: design system

**What:** new token layer and shared components in `src/styles.css` for the "Carta e lamina" direction: warm paper and
ink neutrals, one berry accent (`#962a4b` light, `#f0a0b4` dark) and an ochre for skips under the same Material 3
role names; blister tokens (`--foil-*`, `--tablet-*`, `--pocket`); type scale using Roboto Flex width and grade
(−50 in the dark theme); shape, space (4/8), elevation and motion tokens, with a spring in `linear()` and a
`cubic-bezier` fallback for WebViews before Chrome 113. Buttons and icon buttons are 48 px, avatars and day cells are
rounded squares, list rows are separated by hairlines, the segmented control grows with its text and the nav bar with
its labels. `scripts/test-contrast.mjs` also checks the blister tokens, 27 pairs instead of 16, and every
`color-mix()` colour computed over the background it is drawn on (roadmap item 5). `docs/design/system.html` shows
every component with the real stylesheet; `docs/design/03-system.md` documents tokens and components;
`docs/design/plan.md` is the plan for the remaining phases.

**Why:** the audit found one colour everywhere, identical cards and default M3 shapes; the system makes the chosen
direction concrete before the screens change. The contrast test extension caught a pink ring that would have been
1.3:1 in the dark theme.

**Files:** `src/styles.css`, `scripts/test-contrast.mjs`, `docs/design/03-system.md` (new), `docs/design/plan.md` (new),
`docs/design/system.html` (new), `docs/design/shots/03-design-system/` (new), `DEVLOG.md`, `ROADMAP.md`. `src/logic.js`
is untouched.

**Checks:**
- `npm test`: ok, "All contrast checks passed (22 rules, 27 pairs and 3 mixed colours, light and dark)"; adding an
  unlisted `color-mix()` makes it fail with "not in MIXES", as expected
- `npm run build`: ok
- `node scripts/shots.mjs docs/design/shots/03-design-system`: no overflow or console error in the Italian light,
  English dark and 360 px variants; with text at 200 % the Today overflow and the covered nav bar are fixed, only the
  History FAB stays covered (fixed in phase 4d)
- `node scripts/shots.mjs --pages docs/design`: `system.html` in both themes, no page errors

## 2026-12-11 — Redesign, phase 2: three directions and the choice

**What:** three distinct visual directions with static mockups of Today and Calendar in light and dark, in
`docs/design/directions/` (Lamina: the pack as a foil object; Quaderno: a paper planner; Orbita: the pack as a dial),
their palettes with measured contrast ratios, a score table, and the decision in `docs/design/02-directions.md`:
"Carta e lamina", Quaderno's warm paper, ink and hairline lists with Lamina's blister as the one raised object.
`scripts/shots.mjs --pages` screenshots static pages in both themes.

**Why:** the redesign needed a direction chosen among real alternatives, not the first idea.

**Files:** `docs/design/02-directions.md` (new), `docs/design/directions/` (new: shared sample data and icon paths,
three folders with mockups and screenshots), `scripts/shots.mjs`, `DEVLOG.md`, `ROADMAP.md`. No app code changed.

**Checks:**
- `npm test`: ok
- `npm run build`: ok
- `node scripts/shots.mjs --pages` on each direction: 12 screenshots, no page errors.

## 2026-12-11 — Redesign, phase 1: research

**What:** `docs/design/02-research.md`: Material 3 Expressive and current Android guidance (edge-to-edge, predictive
back, dynamic colour), how period and health apps handle colour and tone (Clue, Natural Cycles, Stardust, Apple
Health, the University of Washington study on period apps), variable type with Roboto Flex, and the cost of CSS
features in a WebView, with links to every source. It ends with six conclusions for the design directions.

**Why:** the redesign choices should rest on sources, not taste alone.

**Files:** `docs/design/02-research.md` (new), `DEVLOG.md`, `ROADMAP.md`. No app code changed.

**Checks:**
- `npm test`: ok
- `npm run build`: ok

## 2026-12-11 — Redesign, phase 0: audit

**What:** a measured audit of the current interface before the redesign, in `docs/design/01-audit.md`, with reference
screenshots of every screen, sheet and dialog in `docs/design/shots/00-audit/` (Italian light and English dark on a
Pixel 7, Italian light at 360×640, and with text at 200%). New `scripts/shots.mjs` takes those screenshots from
`www/index.html` with a sample diary and a fixed date, checks horizontal overflow and console errors, and with
`--measure` reports file sizes, first paint, DOM nodes, layout shift and frame times with the CPU slowed down 4×.

**Why:** the redesign needs a baseline to compare against, and the same script repeats every check in later phases.
Playwright is a new devDependency: it was already used by hand for every UI change (see the checks below); having it
in `package.json` makes the screenshots repeatable. It is not part of the app.

**Files:** `scripts/shots.mjs` (new), `package.json` and `package-lock.json` (`playwright` devDependency),
`docs/design/01-audit.md` (new), `docs/design/shots/00-audit/` (new), `DEVLOG.md`, `ROADMAP.md`. No app code changed.

**Checks:**
- `npm test`: ok
- `npm run build`: ok
- `node scripts/shots.mjs docs/design/shots/00-audit`: 60 screenshots; no overflow or console error in the three
  normal variants. With text at 200% the Today hero, the long-pack screen and the pill sheet overflow by 29 px and
  the nav bar buttons are covered (recorded in the audit, to fix in the redesign).
- `node scripts/shots.mjs --measure`: 540 KB in `www/` (font 319 KB), first contentful paint 360 ms, no layout shift,
  no dropped frames while scrolling 30 packs.

## 2026-12-12 — Contrast check for blended colours, legible taken and skipped pills

**What:** `scripts/test-contrast.mjs` now also checks colours that are translucent, by blending them over the
background they are drawn on. The amounts are read from `src/styles.css`, so a later change re-runs the check:
- Today: the numbers of taken pills and of skipped placebo or break days, on the card (4.5:1);
- Calendar: day numbers on the forecast bands drawn at 50% (pill days, placebo days and forecast periods, 4.5:1);
- History: the row flashed after the Today overlap hint, at its most tinted moment (title and subtitle 4.5:1, overlap
  icon 3:1).
Every `color-mix()` in the stylesheet must now be either checked or listed as a state layer or shadow, so a new one
cannot slip in unchecked.

The check found two real problems on Today, both now fixed in `src/styles.css`:
- taken pill numbers were 3.44:1 in the light theme (on-surface-variant at 65%); now 80%, 4.95:1 light and 6.92:1 dark;
- skipped placebo or break days were faded with `opacity: .45`, giving 2.2-2.3:1 light and 3.1-3.3:1 dark. They are
  now drawn as an empty cell crossed out (no fill, dashed edge, number and strike at 80%): 4.95:1 light, 6.92:1 dark.
  When today falls on a skipped day its circle is drawn at full strength like any other today, instead of faded.

**Why:** roadmap item "Contrast check for mixed colours"; the first run showed text below 4.5:1 that the plain-token
check could not see.

**Files:** `scripts/test-contrast.mjs`, `src/styles.css`, `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok ("25 rules, 16 pairs and 9 blended colours, light and dark"); with the old 65% the test fails naming
  "light taken pill number ... 3.44:1", and an unknown `color-mix()` added to the stylesheet fails the guard
- `npm run build`: ok
- Playwright on `www/index.html`, Pixel 7 emulation, Yaz 24 + 4 pack on day 27 with the placebo skipped (Italian
  light, English dark) and taken (English light): taken and skipped cells as expected, today's circle at full
  strength, no horizontal overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment.

## 2026-12-11 — Long packs show a few weeks on Today

**What:** a pack longer than 35 days (five rows), such as a custom 84 + 7, no longer draws every day on Today. It
shows four rows of seven days, aligned to the full pack (1-7, 8-14, ...), with the row of today second so one row of
taken pills stays in view; near the start or the end of the pack the window stops at its edge (the break week shows
the last four rows, and so does a finished pack waiting for the next one). Below it, "Days 22–49 of 91" and a text
button "Show all 91" (Italian: "Giorni 22–49 di 91", "Mostra tutti i 91"); once expanded it reads "All 91 days" and
"Show fewer", with `aria-expanded` on the button and focus kept on it. The spoken label of the pack still describes
the whole pack. Packs of 35 days or fewer (Yaz 24 + 4, 21 + 7, 28) look exactly as before. The window is a new pure
`packWindow` in `src/packview.js`.

**Why:** roadmap item "Long custom packs on Today": 91 circles pushed the upcoming dates far down the screen.

**Files:** `src/packview.js` (new), `src/app.js`, `src/i18n.js` (`packDays`, `packAllDays`, `packShowAll`,
`packFewer` in both languages), `src/styles.css`, `scripts/test-logic.mjs`, `DEVLOG.md`, `ROADMAP.md`.
`src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok, with new `packWindow` tests (short packs whole, start, middle, break week, finished pack, a 40-day
  pack with a partial last row, and every day of every length from 36 to 120 days: the window holds today, is
  row-aligned and has at most 28 days); contrast checks unchanged
- `npm run build` / `npm run sync`: ok
- Playwright on `www/index.html`, Pixel 7 emulation, custom 84 + 7 pack on day 30 (Italian light, English dark), day
  83 (English light) and day 11 (Italian dark): 28 days shown (22–49, 64–91, 1–28), the button expands to 91 and
  back with focus kept, no horizontal overflow, no page or console errors; a Yaz 24 + 4 pack still shows 28 pills
  and no button.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-12-10 — Color contrast check in `npm test`

**What:** new `scripts/test-contrast.mjs`, run by `npm test` after the calculation tests. It reads the Material 3
tokens of the light theme and of the dark theme from `src/styles.css` and computes the WCAG contrast ratio of:
- every rule that sets both `background` and `color` to a single theme colour (25 rules today: buttons, avatars,
  pills, the ask card, notices, chips, time fields…), which must reach 4.5:1;
- 16 listed pairs where the background comes from a parent: card row titles and subtitles, the History overlap note
  icon, the year headers, the History and Settings avatar icons (taken, in progress, skipped, neutral), error and
  status texts, navigation labels, the tablet-free day outline; 4.5:1 for text, 3:1 for icons and outlines.

A broken token makes the test name the rule, the theme and the ratio (tried by setting a light
`on-secondary-container` to a pale pink: six rules and one pair failed, as expected). No colour had to change:
History rows measure 4.5:1 or more for every avatar icon and 8.4:1 or more for subtitles and the overlap icon, in
both themes. The avatar fills themselves are below 3:1 against the card, which is fine because the icon inside, not
the fill, carries the meaning.

**Why:** roadmap item "History row contrast"; a script keeps the check from being a one-off and protects future
theme or style changes.

**Files:** `scripts/test-contrast.mjs` (new), `package.json` (`test` script), `README.md`, `README.it.md`,
`DEVLOG.md`, `ROADMAP.md`. No app code changed; `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok (calculation tests, then "All contrast checks passed (25 rules and 16 pairs, light and dark)")
- `npm run build`: ok
- Playwright: not needed, the app's look does not change.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-12-09 — Any pill in the pack sheet

**What:** the add/edit pack sheet now always shows the pill of the pack, with a last option "Another pill…" (Italian:
"Un'altra pillola…"). It opens the full pill picker titled "Pill of this pack", with the line "Only this pack changes:
the pill in use stays Yaz." Picking a listed pill, a generic regimen or a custom one (for example 84 + 7) brings the
sheet back with that pill selected and added to its list; the date and the placebo or break answer typed before are
kept. Cancel, a tap on the scrim, Esc or the back gesture in that picker also return to the sheet with the previous
choice. The pill in Settings never changes from here. Before, the sheet offered only pills already in the diary, and
only when there were two or more.

**Why:** roadmap item "Any pill in the add sheet": adding an older pack of a pill never recorded needed a pill change
in Settings first.

**Files:** `src/app.js`, `src/i18n.js` (`pickPackTitle`, `pickPackWhy`, `otherPill` in both languages), `DEVLOG.md`,
`ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok (the language key check covers the new strings)
- `npm run build` / `npm run sync`: ok
- Playwright on `www/index.html`, Pixel 7 emulation, Italian light and English dark, diary with one Yaz pack: the sheet
  lists Yaz and "Another pill…"; the picker opens with the new title and line; Cancel and Esc return with the date
  and selection kept and focus on the pill field; Klaira picked from search, then a custom 84 + 7, both stay in the
  list; saving stores a Klaira 26 + 2 pack (and in a second run a custom 84 + 7 pack with "skipped") while the
  setting stays Yaz; editing the saved pack preselects its pill; no horizontal overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-12-08 — Reminder time field explains an empty value

**What:** clearing the reminder time in Settings (or leaving its hours or minutes half typed) used to do nothing: the
field stayed empty with no message, while the reminders silently kept the old time. Now the field is marked
`aria-invalid`, described by the error line and kept focused, with the message "Choose a full time. Reminders stay at
09:00 for now." (Italian: "Scegli un orario completo. Per ora i promemoria restano alle 09:00."), and it gets a 2px
error-colour inner edge. Leaving the field while it is still empty puts the saved time back, so the field never shows
a time the reminders do not use; the message stays until the next action. Choosing a full time clears the error and
saves as before. The check is a new pure `isTimeOfDay` in `src/checks.js` (00:00-23:59), stricter than the old
`HH:MM` pattern in the app.

**Why:** roadmap item "Notification time field": the date fields already give this feedback, the time field did not.

**Files:** `src/checks.js`, `src/app.js`, `src/i18n.js` (`err.time` in both languages), `src/styles.css`,
`scripts/test-logic.mjs`, `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok, with new tests for `isTimeOfDay` (valid times, empty, out of range, seconds, non-strings) and the
  new message in both languages
- `npm run build` / `npm run sync`: ok
- Playwright on `www/index.html`, Pixel 7 emulation, Italian light and English dark: emptied field shows the message,
  is marked invalid and keeps focus; leaving it restores 09:00 and drops the invalid mark; then 21:30 is saved with
  the usual snackbar and the error line hides; no horizontal overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-12-07 — Blisterly 2.0: any pill, not only Yaz

**What:** the app is now Blisterly (`io.github.francescopazz.blisterly`, releases `v2.0.N`) and works with the pill
the user takes instead of a fixed 24 + 4.
- Pill list: `scripts/pills.mjs` builds `src/catalog.js` from AIFA open data (CC BY 4.0) at build time, 85 entries for
  81 pills, keeping only products checked by hand in their package leaflet (`scripts/pills-checked.json`: missed-pill
  window, whether skipping the placebos or break is explained, bleeding pattern). Left out: Aglae and Dailyprev
  (leaflet not downloadable), Soraya (flexible 24-120 day regimen), Seasonique (84 + 7 with active last tablets), the
  21 + 7 placebo packs of Briladona Trifase (not described in the leaflet). Generic regimens (21 + 7 break or placebo,
  24 + 4, 26 + 2, 28) and a custom pill (7-84 active, 0-7 days off) cover the rest.
- Each pack stores its regimen (`pill`, `active`, `off`, `pause`, `period`); saved data and backups without it become
  Yaz packs, and an empty diary has no pill until the first screen asks for it.
- Today, Calendar, History, the questions and the notifications follow each pack's regimen: break days get their own
  dashed band and a "Break" answer (also as a notification action), the placebo question is asked only where the
  leaflet explains skipping, and progestogen-only pills get no period forecast.
- The pill stays in a chip in the top bar; its sheet shows type, ingredients, regimen, bleeding and missed pill from
  the leaflet, the AIFA leaflet link, the source and a disclaimer. Changing pill mid-pack asks whether it applies from
  the current pack or the next. Settings gain packs per prescription (1-6).
- New signing key, kept outside the repository; GitHub secrets renamed to `SIGNING_*`.

**Why:** the app was useful only to Yaz users; the same diary works for any regimen once the numbers come from the
pill. A new app id was chosen with the new name, so 1.x users move their data with the Backup copy and paste.

**Files:** `src/pills.js`, `src/catalog.js`, `scripts/pills.mjs`, `scripts/pills-checked.json` (new); `src/logic.js`,
`src/checks.js`, `src/app.js`, `src/i18n.js`, `src/styles.css`, `src/index.html`, `src/store.js`,
`scripts/test-logic.mjs`, `package.json`, `package-lock.json`, `capacitor.config.json`, `android/app/build.gradle`,
`android/app/src/main/java/io/github/francescopazz/blisterly/MainActivity.java` (moved),
`android/app/src/main/res/values/strings.xml`, `.github/workflows/build-apk.yml`, `README.md`, `README.it.md`,
`docs/screenshots/`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm test`: ok, with new tests per regimen (Yasmin 21 + 7 break, Loette, Lasca 21 + 7 placebo, Arianna 24 + 4,
  Klaira 26 + 2, Cerazette 28, Slinda 24 + 4, custom 84 + 7), migration of old data and backups, pill change, packs
  per prescription, overlaps, spoken pack labels and notification texts in both languages
- `npm run build` / `npm run sync`: ok
- Playwright on `www/index.html`, Pixel 7 emulation, Italian light and English dark: Today, Calendar and History for
  Yaz, Yasmin, Lasca, Klaira, Cerazette, a custom 84 + 7 pill and a skipped break; first launch with the pill picker
  (search by ingredient, no-match message), info sheet, change from the next or the current pack, custom pill errors,
  packs per prescription, an older pack of another pill added from History; no horizontal overflow, no page or
  console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is). The first
  GitHub build after the merge is the first signed with the new key.

## 2026-12-07 — Visible edges on the calendar pill bands

**What:** the calendar bands for active pills and placebos now have a 1px edge: the secondary colour around active
bands and the outline colour around placebo bands, drawn only on the outer sides of each band (top and bottom on
every day, left and right where the band starts or ends) so a band still reads as one shape. The matching legend
swatches get the same edge. Measured against the card, the fills alone were 1.58:1 (active) and 1.17:1 (placebo) in
light, 1.91:1 and 1.39:1 in dark; the new edges are 5.9:1 and 4.0:1 in light, 10.1:1 and 5.4:1 in dark, above the
3:1 asked for non-text elements. Forecast bands keep their 50 % opacity, so they still look tentative.

**Why:** first item of the roadmap. On a bright screen the placebo week almost disappeared into the card, and the
legend swatch for placebos was nearly invisible.

**Files:** `src/styles.css` (`.d.active::before`, `.d.placebo::before`, `.d.bs`, `.d.be`, `.legend .a`, `.legend .p`),
`DEVLOG.md`, `ROADMAP.md`. No new strings; `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok
- `npm run build` / `npm run sync`: ok
- Playwright on `www/index.html`, Pixel 7 emulation, Italian light and English dark, November and December 2026 with
  an ordinary pack, a pack with the placebo skipped and a forecast: edges drawn on the outer sides only, period and
  today circles unchanged, before/after screenshots compared, no horizontal overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-12-06 — Date and backup fields announce their errors

**What:** when Save fails because of a wrong value (no date, a date in the future, a pack already starting that day,
a date before the 24th active pill, or pasted text that is not a backup), the field at fault is now marked
`aria-invalid`, described by the error message through `aria-describedby`, and gets the focus. TalkBack therefore
reads which field is wrong and why, instead of staying silent on the Save button. The error line inside sheets now
has `role="alert"` like the one on the page. Visually the field takes the Material 3 error state (2px error-colour
outline and error-coloured label), kept neutral on the primary-coloured "new pack" card where the error colour would
not have enough contrast. The mark and the message are cleared as soon as the value is changed. Covers the first-pack
date, the "new pack started on" date on Today, the Add/Edit pack sheet and the Backup restore box.

**Why:** first item of the roadmap (accessibility pass, part four). The focus order of the Add/Edit sheet already
follows the visual order; the real gap found there was that its errors were not announced at all.

**Files:** `src/app.js` (`showErr`, new `fieldErr` and `clearInvalid`, validation in `setup`, `pickSave`, `addSave`,
`importAsk`, input listener, `role="alert"` on `.dlg-err`), `src/styles.css` (invalid field state), `DEVLOG.md`,
`ROADMAP.md`. No new strings; `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok
- `npm run build` / `npm run sync`: ok
- Playwright on `www/index.html`, Pixel 7 emulation, Italian light and English dark: duplicate and empty dates in the
  Add sheet, invalid backup text and an empty first-pack date all move focus to the field, set `aria-invalid` and
  `aria-describedby`, show the error outline; typing a new value clears both. No horizontal overflow, no page or
  console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-12-05 — Brief highlight of the row History jumps to

**What:** when the "Open History" button of the Today overlap hint opens History on the flagged pack, that row now
gets a short tint (a rounded primary state layer, about two seconds, fading in and out) on top of the existing scroll
and focus move. Sighted touch users, who do not see the focus ring, can now tell at a glance which row needs a look.
The tint is colour only, with no movement, so it also runs with reduced motion; it starts after the page's fade-in
and the class is removed when the animation ends. It extends into the card padding with side shadows, so the row's
layout does not move. A first try with the secondary container colour hid the row's avatar, so the tint uses 14 %
of the primary colour instead.

**Why:** fifth item of the roadmap; a small UX and accessibility follow-up to the 2 December jump to the flagged pack.

**Files:** `src/app.js` (`overlapGo`), `src/styles.css` (`.li.flash`, `row-flash`), `DEVLOG.md`, `ROADMAP.md`.
No new strings; `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok
- `npm run build` / `npm run sync`: ok
- Playwright on `www/index.html`, Pixel 7 emulation, 19 packs with an overlapping typo in November 2025: Italian
  light and English dark with reduced motion; the 10 Nov 2025 row is centred, tinted, focus on its Edit button, the
  avatar and the overlap note stay readable, the class is gone after the animation, no horizontal overflow, no page
  or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-12-04 — Richer TalkBack label on the Today pack

**What:** the blister drawing on Today now has a spoken label that follows the phase of the pack instead of a fixed
"24 active pills and 4 placebos, today is day N". During the active pills it says which active pill today is, how
many are left and what comes next ("Current pack, day 15: active pill 15 of 24, 9 left; then 4 placebos", or
"placebos skipped, then a new pack" when the pack was recorded with the placebo skipped). During the placebo it says
which placebo today is ("placebo 3 of 4, all 24 active pills taken"). Between packs it no longer claims "day 1": it
says the pack is finished and the new one is awaited. Both languages, with tests for every branch.

**Why:** first item of the roadmap (accessibility pass, part three); the old label gave a wrong day between packs and
did not say whether today was an active pill or a placebo. A small accessibility day after three History days.

**Files:** `src/i18n.js` (`packAria` in Italian and English), `src/app.js` (Today pack label),
`scripts/test-logic.mjs`, `DEVLOG.md`, `ROADMAP.md`. No visual change; `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok (new `packAria` assertions included)
- `npm run build` / `npm run sync`: ok
- Playwright on `www/index.html`, Pixel 7 emulation, light and dark, Italian and English: the pack label read on
  active days (with and without skipped placebo), a placebo day and two waiting states matched the expected text; no
  horizontal overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-12-03 — Year headers in History

**What:** when the recorded packs span more than one year, History now splits its list under small Material 3 list
subheaders, one per year, newest first, each with the number of packs started that year: "2026 · 12 blister" /
"2026 · 12 packs". Years after the first are separated by a thin divider. A history within a single year keeps the
plain list it had before. The headers are `h2` elements under the page's `h1`, so TalkBack users can jump between
years with heading navigation. A new pure helper, `packsByYear` in `src/checks.js`, does the grouping, with tests;
the new string `histYear` has singular and plural forms in both languages.

**Why:** third item of the roadmap; on a long history older packs were hard to find in one long list. A small UX
day after two History feature days.

**Files:** `src/checks.js` (`packsByYear`), `src/app.js` (History view), `src/i18n.js` (`histYear`),
`src/styles.css` (`.list-sub`), `scripts/test-logic.mjs`, `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok (new `packsByYear` and `histYear` assertions included)
- `npm run build` / `npm run sync`: ok
- Playwright on `www/index.html`, Pixel 7 emulation, 23 packs from March 2025 to November 2026: Italian light
  ("2026 · 12 blister", "2025 · 11 blister") and English dark ("2026 · 12 packs", "2025 · 11 packs", divider between
  the years); English light with only 2026 packs shows no headers. No horizontal overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-12-02 — Today's overlap hint opens History on the flagged pack

**What:** the "Open History" button of the Today hint about overlapping packs now opens History scrolled to the newest
flagged pack (the first flagged row in the list), centred on screen so neither the top bar, the FAB nor the navigation
bar covers it, and moves focus to that row's Edit button, so the date to fix is one tap away and keyboard and TalkBack
users land on it. The scroll is smooth, or instant with reduced motion. Before, the button opened History at the top,
and on a long history the flagged rows could be many screens down. A new pure helper, `newestOverlapping` in
`src/checks.js`, finds the pack, with tests.

**Why:** second item of the roadmap; a UX and accessibility day after a feature day.

**Files:** `src/checks.js` (`newestOverlapping`), `src/app.js` (`overlapGo` action, Today hint button),
`scripts/test-logic.mjs`, `DEVLOG.md`, `ROADMAP.md`. No new strings; `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok (new `newestOverlapping` assertions included)
- `npm run build` / `npm run sync`: ok
- Playwright on `www/index.html`, Pixel 7 emulation, 20 packs with an old typo in October 2025: Italian light and
  English dark with reduced motion; the button opens History with the 16 Nov 2025 row centred (top 336-348 px of an
  839 px viewport), focus on its Edit button, overlap notes visible, no horizontal overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-12-01 — Pack summary at the top of History

**What:** History now shows a one-line summary under its title: how many packs are recorded, since the first pack's
start date, and how many periods were skipped (packs recorded with the placebo skipped), e.g. "8 blister dal 1 maggio
2026 · 2 cicli saltati" / "8 packs since 1 May 2026 · 2 periods skipped". The skipped part is left out when there are
none, and the singular forms are used for one pack or one skipped period. The summary reuses the page-head subtitle
style, so it needs no new CSS. New tests cover the singular and plural forms in both languages.

**Why:** third item of the roadmap; the pack count was only on Today, and the number of skipped periods was not shown
anywhere. A small feature day after a bug-fix day.

**Files:** `src/app.js` (`historySummary`, History view header), `src/i18n.js` (`histSummary` in Italian and English),
`scripts/test-logic.mjs`, `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok (new summary assertions included)
- `npm run build` / `npm run sync`: ok
- Playwright on `www/index.html`, Pixel 7 emulation: Italian light with 8 packs ("8 blister dal 1 maggio 2026 · 2 cicli
  saltati"), English dark with 8 packs, English light with a single pack ("1 pack since 1 May 2026"); no horizontal
  overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-30 — New-pack reminders after a skipped placebo on the latest pack

**What:** fixed a reminders bug and added tests for it. When the latest pack is recorded with the placebo skipped
(through Add or Edit) and the next pack is not recorded yet, Today asks "did you start a new pack?" from day 25, but
`planNotifications` scheduled no new-pack reminders for that pack: the question was only scheduled for packs whose
placebo was taken or still undecided, so the phone stayed silent on day 25 and the following days until the app was
opened. The new-pack questions are now scheduled for the latest pack in every case, from the expected day (day 25
here), moving to tomorrow after "No"; the period reminder is still left out for a skipped pack. New tests cover this
state: no period reminder and no placebo question for the skipped pack, new-pack questions on 5-8 Nov with the expected
day, the snoozed sequence, the projected packs' reminders and unique ids; its notification texts join the
"no undefined" check in both languages.

**Why:** first item of the roadmap (tests for notifications after a skipped placebo); writing them exposed the bug.
A test and bug-fix day after a UI day.

**Files:** `src/logic.js` (`planNotifications`: `blisterSeq` no longer depends on the placebo answer; no change to any
date calculation), `scripts/test-logic.mjs`, `DEVLOG.md`, `ROADMAP.md`. No new strings.

**Checks:**
- `npm ci`: ok
- `npm test`: the new new-pack assertion failed before the fix (no reminders); all tests pass after it
- `npm run build` / `npm run sync`: ok
- Playwright: not needed, no UI change.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-29 — The Add FAB shrinks while History is scrolled

**What:** on History, the extended "Add" FAB now shrinks to its icon-only form (56 dp square) once the list is
scrolled down, and extends again when it is back near the top, as in Material 3. The change is a short width,
padding and fade transition (turned off with reduced motion). The label stays in the DOM, so TalkBack still reads
"Aggiungi" / "Add"; the state is a class on `<body>` driven by one passive scroll listener, so it survives the
re-render after a sheet closes, and switching tabs (which scrolls to the top) extends the FAB again.

**Why:** second item of the roadmap; the extended FAB covered part of the last visible row's Edit/Delete buttons on
long histories. A UI day after a bug-fix day.

**Files:** `src/app.js` (`historyView` label span, scroll listener), `src/styles.css` (`.fab` transitions,
`.fab-label`, `body.fab-small`), `DEVLOG.md`, `ROADMAP.md`. No new strings; `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok
- `npm run build` / `npm run sync`: ok
- Playwright on `www/index.html`, Pixel 7 emulation, 18 packs: Italian light FAB 139 px wide at the top, 56 px after
  scrolling, 139 px again back at the top; English dark 102 → 56 → 102 px; the collapsed FAB still opens the Add sheet
  and stays collapsed after the sheet closes; no horizontal overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-28 — Skipped period marker kept on the expected next pack

**What:** fixed a calendar bug and added tests around skipped placebos. When the latest pack is recorded with the
placebo skipped (through Add or Edit) and the next pack is not recorded yet, its period day (day 28) falls on the
expected next pack, which `buildMap` drew after the skipped-period markers and so overwrote them: the calendar lost the
"period skipped" dot even though the periods list still showed it, and the dot only came back once the next pack was
recorded. The skipped-period markers are now applied after the projected packs, so they merge with that day's
information as they already did for recorded packs. New tests cover a skipped pack followed by a late pack (gap days
counted from the day after day 24, the skipped marker on a gap day keeping its gap data), the latest pack skipped with
the next one still expected (the failing case: fails before the fix, passes after), and the same pack five days late.

**Why:** first item of the roadmap (tests for the calendar map around a skipped placebo); writing them exposed the bug.
A test and bug-fix day after a feature day.

**Files:** `src/logic.js` (`buildMap`: order of the skipped-period loop, no change to any date calculation),
`scripts/test-logic.mjs`, `DEVLOG.md`, `ROADMAP.md`. No new strings.

**Checks:**
- `npm ci`: ok
- `npm test`: the new projected-pack assertion failed before the fix; all tests pass after it
- `npm run build` / `npm run sync`: ok
- Playwright on `www/index.html`, Pixel 7 emulation, clock set to 1 Nov 2026, one pack from 12 Oct with the placebo
  skipped: 8 Nov now shows the "period skipped" marker on the expected pack ("attiva 4, ciclo saltato questo mese" /
  "active pill 4, period skipped this month") in Italian light and English dark; no horizontal overflow, no page or
  console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-27 — Pack count on the Today screen

**What:** the pack card on Today now ends with a short line saying how many packs are recorded and since when, e.g.
"Blister n. 3 nel diario, dal 7 settembre 2026" / "Pack 3 in your diary, since 7 September 2026" ("Primo blister nel
diario" / "First pack in your diary" when there is only one). It uses the packs already loaded by `compute`, so it
also reflects restores and deletions right away.

**Why:** second item of the roadmap; it gives a sense of progress and makes a missing or extra pack noticeable
without opening History. A feature day after a dependency update and several accessibility days.

**Files:** `src/app.js` (`todayView`), `src/i18n.js` (new `packCount` in both languages), `src/styles.css`
(`.pack-count`), `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok (includes the i18n key parity check)
- `npm run build` / `npm run sync`: ok
- Playwright on `www/index.html`, Pixel 7 emulation: Italian light with three packs shows "Blister n. 3 nel diario,
  dal 7 settembre 2026"; English dark with one pack shows "First pack in your diary"; no horizontal overflow, no page
  or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-26 — Update Capacitor to 8.6.3

**What:** updated `@capacitor/core`, `@capacitor/android` and `@capacitor/cli` from 8.6.2 to 8.6.3 (patch release,
pinned exact versions as before). The plugins (`app` 8.1.2, `local-notifications` 8.3.1, `preferences` 8.0.1),
esbuild 0.28.2 and the other dev dependencies are already on their latest versions. No code changes were needed.

**Why:** sixth item of the roadmap (dependency update check), and a change of kind after several accessibility days.

**Files:** `package.json`, `package-lock.json`, `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok (0 vulnerabilities)
- `npm outdated`: nothing left to update
- `npm test`: ok
- `npm run build` / `npm run sync`: ok
- Smoke check with Playwright on `www/index.html`, Pixel 7 emulation, light and dark: setup screen renders, no page
  or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-25 — Focus goes back where it was when a sheet closes or a pack is deleted

**What:** the screen is rebuilt on every change, so after closing a sheet (Cancel, Esc/back, tap outside) or saving
it, keyboard and TalkBack focus fell back to the top of the page. Now the button that opened the sheet is found again
by its action and pack date (`ui.opener`) and gets focus back: "Add", the row's Edit or Delete, Backup's "Open" or
"I have a backup to restore". After editing a pack, focus follows it to its new date. After deleting a pack, focus
moves to the Delete button of the row that takes its place (the next older pack, or the newer one if the oldest was
deleted); if no pack is left, to the first-pack date field of the setup screen. "Undo" in the snackbar puts focus back
on the restored pack's Delete button.

**Why:** sixth item of the roadmap (focus after deleting a pack), extended to every sheet since the cause is the same.

**Files:** `src/app.js` (new `btnSel`, `refocus`; `openDialog` remembers the opener; `closeDialog`, `addSave`,
`delYes`, `undoDel`, `importYes` and the Esc `close` listener restore focus), `DEVLOG.md`, `ROADMAP.md`. No new
strings. `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok (0 vulnerabilities)
- `npm test`: ok
- `npm run build`: ok
- `npm run sync`: ok
- Browser check with Playwright on `www/index.html`, Pixel 7 emulation (Italian light, English dark), four packs:
  Cancel and Esc return focus to the opening Delete/Edit button; deleting a middle pack focuses the next older row's
  Delete, the oldest one focuses the newer row; Undo focuses the restored pack; an edit from 4 to 5 Sept focuses the
  Edit button on 5 Sept; deleting the last pack focuses the setup date field; Backup's Close returns to "Open";
  no horizontal overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-24 — Translated nav label and focus in the Backup sheet's confirmations

**What:** the bottom navigation's accessible name was hard-coded as "Sezioni"; it now follows the app language
("Sezioni" / "Sections"). In the Backup sheet, the inline confirmations ("Delete the copy?", "Replace the current
data?") used to hide the focused button, leaving keyboard and TalkBack users nowhere. Now focus moves to "Cancel" when
the question appears (the question is read as its description through `aria-describedby`), goes back to "Delete" /
"Import" when cancelled, and after deleting the unreadable copy it moves to the "Restore" heading (or the sheet title
if that heading is not shown).

**Why:** first and third items of the roadmap (accessibility pass, focus after deleting the unreadable copy).

**Files:** `src/app.js` (`applyLang` sets the nav label, new `swapConfirm`, focus after `unreadableYes`, ids and
`tabindex="-1"` on the sheet headings), `src/i18n.js` (`sections` in Italian and English), `src/styles.css` (no focus
ring on programmatically focused headings), `DEVLOG.md`, `ROADMAP.md`. `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok
- `npm run build`: ok
- `npm run sync`: ok
- Browser check with Playwright on `www/index.html`, Pixel 7 emulation (Italian light, English dark), with an
  unreadable copy saved: nav label "Sezioni" / "Sections"; Delete → focus on Cancel described by the question;
  Cancel → focus back on Delete; confirming the delete → focus on "Restore"; Import → Cancel → Import the same way;
  no horizontal overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-23 — Keep focus and announce the month when changing month

**What:** on the Calendar, the previous/next month buttons used to lose keyboard and TalkBack focus, because the
whole screen is rebuilt on every change; the new month was also never announced (the old live region is recreated
with the screen, so screen readers ignore it). Now a persistent, visually hidden live region (`#live`, `.sr-only`)
announces the new month ("dicembre 2026" / "December 2026") after any month change, swipe included, and focus goes
back to the button that was used. "Today" disappears once the current month is shown, so focus then moves to the
month title (`tabindex="-1"`, no focus ring). A swipe announces the month but leaves focus alone.

**Why:** first item of the roadmap (accessibility pass). Browsing months with TalkBack or a keyboard meant starting
again from the top of the page after every tap.

**Files:** `src/app.js` (`goMonth`, new `monthChanged`, month title focusable), `src/index.html` (`#live` region),
`src/styles.css` (`.sr-only`, title focus outline), `DEVLOG.md`, `ROADMAP.md`. No new strings: the month title is
already localized. `src/logic.js` is untouched.

**Checks:**
- `npm ci`: ok
- `npm test`: ok
- `npm run build`: ok
- `npm run sync`: ok
- Browser check with Playwright on `www/index.html`, Pixel 7 emulation (Italian light, English dark): after "next
  month" focus stays on the button and the live region reads "dicembre 2026" / "December 2026"; after "Today" focus is
  on the month title, the live region reads the current month and Tab moves on to "previous month"; no horizontal
  overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-22 — Overlap hint on the Today screen

**What:** when some recorded packs overlap another one (starts less than 24 days apart, the same packs History flags),
the Today screen now shows a small card above the pack: "3 packs overlap each other: check the dates in History."
("3 blister si sovrappongono tra loro: controlla le date nello storico.") with an "Open History" ("Apri storico")
button that switches to the History tab. The count comes from a new pure helper, `overlapCount` in `src/checks.js`,
built on `overlappingPack`; `src/logic.js` is untouched. With no overlaps nothing is shown.

**Why:** fourth item of the roadmap. History already flags overlapping packs, but only if the user opens it; an old
typo keeps shifting forecasts and reminders silently until then.

**Files:** `src/checks.js` (`overlapCount`), `src/app.js` (`overlapView` on the Today screen), `src/i18n.js`
(`overlapHint`, `overlapOpen` in Italian and English), `scripts/test-logic.mjs` (count tests), `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm ci`: ok (0 vulnerabilities)
- `npm test`: ok
- `npm run build`: ok
- `npm run sync`: ok
- Browser check with Playwright on `www/index.html`, Pixel 7 emulation (Italian light, English dark): with a typo pack
  on 25 Oct the card shows "3", the button opens History; with a clean history no card appears; no horizontal
  overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-21 — Tests for the prescription reminder edge cases

**What:** new assertions in `scripts/test-logic.mjs` for `rxStarts`, `nextRx` and `shiftRx`: an rx date before the
first pack behaves like no rx (reminders on the 2nd, 4th… pack); an rx date on a pack's first day belongs to that pack
and the day before to the previous one; "Move" across a skipped placebo treats the 24-day pack as one pack and two moves
return to the original packs; a moved reminder stays on the same pack when the pack before it is started three days
late (the reminder follows the shifted forecast, 30 Dec instead of 27 Dec, and nothing lands on the late pack).
`rxStarts` is now imported by the tests. No app code changed; `src/logic.js` is untouched and all the cases already
behave correctly.

**Why:** second item of the roadmap. These paths decide when the "ask for the prescription" reminder fires and were only
covered by the simple case; a regression there would silently move or drop a reminder.

**Files:** `scripts/test-logic.mjs`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm ci`: ok
- `npm test`: ok
- `npm run build`: ok
- `npm run sync`: ok
- Browser check: not needed, no UI change.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-20 — Flag overlapping packs in History

**What:** each row of the History list now shows a small note when that pack starts less than 24 days from another
recorded pack: "Overlaps the pack started on Sun 25 Oct: check the date" ("Si sovrappone al blister del dom 25 ott:
controlla la data"), with a tertiary info icon. Both packs of an overlapping pair are flagged, each naming the closest
one. It reuses `overlappingPack` from `src/checks.js`, the same check as the pack sheet; `src/logic.js` is untouched.

**Why:** second item of the roadmap. The sheet only warns while typing a date, so overlaps saved before that warning
existed (usually a wrong month or day) stayed hidden while still shifting forecasts and reminders.

**Files:** `src/app.js` (`historyView`), `src/i18n.js` (`histOverlap` in Italian and English), `src/styles.css`
(`.li-warn`), `scripts/test-logic.mjs` (history-style checks: both sides of an overlap flagged, a clean history
flags nothing), `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm ci`: ok (`npm audit`: 0 vulnerabilities, so the old `uuid` roadmap item is dropped)
- `npm test`: ok
- `npm run build`: ok
- `npm run sync`: ok
- Browser check with Playwright on `www/index.html`, Pixel 7 emulation (Italian light, English dark): with a typo pack
  on 25 Oct between 12 Oct and 5 Nov, the three involved rows show the note and the 14 Sep row does not; text wraps
  under the icon, no horizontal overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-19 — Keep a copy of unreadable saved data

**What:** when the saved diary can't be read at all (broken JSON, or text that is not a diary with a list of packs),
the raw text is now copied under a separate storage key, `diario-yaz-unreadable`, before the app starts empty, so the
next save can no longer overwrite it. The Backup sheet then shows an "Unreadable saved data" section with the text, a
"Copy" button and a "Delete" button with an inline confirmation ("Delete the copy?"). The copy stays available across
restarts until it is deleted. The load error now says "A copy was kept in Backup". Reading the storage moved into a
small module, `src/store.js` (`loadStored`), which takes a Preferences-like object so it can be tested with a fake;
`src/logic.js` is untouched. Packs with a damaged date are still skipped as before ("repaired").

**Why:** second item of the roadmap. Before, an unreadable save showed an error and started an empty diary: the first
pack the user added (often right away, from the setup screen) overwrote the only copy of the old history.

**Files:** `src/store.js` (new), `src/app.js` (`load`, Backup sheet section, `unreadableAsk/No/Yes`, `copyBackup`
with a `data-src`), `src/i18n.js` (`unreadableTitle`, `unreadableWhy`, `unreadableQ` and a clearer `err.load` in
Italian and English), `scripts/test-logic.mjs` (fake storage tests), `README.md`, `README.it.md` (new FAQ entry),
`DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm ci`: ok
- `npm test`: ok (new `loadStored` cases: empty storage, valid diary, repaired packs, five unreadable inputs kept
  without touching the original, kept copy offered after a good save, write failure still returning the text)
- `npm run build`: ok
- `npm run sync`: ok
- Browser check with Playwright on `www/index.html`, Pixel 7 emulation (light and dark): with broken JSON in storage the
  error appears, the copy is written, the Backup sheet from the setup screen shows the section and the "Restore"
  heading; with a valid diary plus an old kept copy the sheet from Settings shows backup, kept copy and restore in that
  order; "Delete" → confirm removes the key and the section while the sheet stays open; no horizontal overflow, no page
  or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-18 — Warn about overlapping packs

**What:** the "Add a pack" / "Edit the pack" sheet now shows a gentle note under the date when the chosen start is less
than 24 days from another recorded pack: "This pack overlaps the one started on 9 November 2026: they are less than 24
days apart. Check the date; you can still save." The note updates while the date changes (`input` event), is announced
by screen readers (`aria-live="polite"`), names the closest overlapping pack, ignores the pack being edited and is also
shown when opening the editor of a pack that already overlaps. Saving is still allowed. Same-day starts keep the existing
"duplicate" error. The check lives in a new pure module, `src/checks.js` (`overlappingPack`), so `src/logic.js` is
untouched. The note uses a surface-container-highest box with a tertiary info icon (light and dark).

**Why:** third item of the roadmap. A start inside another pack's 24 active days is almost always a typo (wrong month
or day in the date picker) and silently shifts every forecast and reminder.

**Files:** `src/checks.js` (new), `src/app.js` (`overlapWarn`, `input` listener, info icon), `src/i18n.js`
(`overlapWarn` in Italian and English), `src/styles.css` (`.dlg-warn`), `scripts/test-logic.mjs` (13 new assertions),
`README.md`, `README.it.md`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm ci`: ok
- `npm test`: ok (new `overlappingPack` cases: both neighbours, 23/24-day boundaries, skipped placebo at day 25,
  duplicate, edited pack, empty input)
- `npm run build`: ok
- `npm run sync`: ok
- Browser check with Playwright on `www/index.html`, Pixel 7 emulation (light and dark): the note is hidden when the
  sheet opens, appears for an overlapping date, disappears for a non-overlapping one, saving still works, the edit sheet
  of an overlapping pack shows it at once; no horizontal overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-16 — Snackbar above the "Add" button in History

**What:** on the History screen the snackbar ("Pack deleted." with "Undo", "Pack restored.", etc.) now appears above the
extended FAB instead of on top of it: 16 px margin + 56 px FAB + 12 px gap above the navigation bar. On the other screens
(no FAB) and in the setup screen (no navigation bar) its position is unchanged. Pure CSS: a `.screen.has-fab ~ .snackbar`
rule, using the `has-fab` class the History screen already sets on `<main>`.

**Why:** second item of the roadmap. While the 8 s "Undo" snackbar was showing, it covered the lower part of "Add", so
adding the correct pack right after deleting a wrong one meant waiting for it to disappear. Material 3 places snackbars
above FABs. No calculation changed.

**Files:** `src/styles.css`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm ci`: ok
- `npm test`: ok
- `npm run build`: ok
- `npm run sync`: ok
- Browser check with Playwright on `www/index.html`, Pixel 7 emulation (light and dark): after deleting a pack in History
  the snackbar ends 12 px above the FAB (no overlap); on Today the snackbar keeps its old position above the navigation
  bar; no horizontal overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-15 — Undo after deleting a pack

**What:** after confirming the deletion of a pack in History, the snackbar now says "Pack deleted." with an "Undo" text
button. Tapping it puts back the packs exactly as they were (including a skipped placebo that the delete had reset to
"not yet"), saves, reschedules the reminders and shows "Pack restored.". The snackbar with an action stays 8 s instead
of 4.5 s so the button can be reached. Any other change to the diary while it is showing (adding or editing a pack, an
answer from a notification, another delete) removes the button, so an old copy can never overwrite newer data. Deleting
the last pack also works: the setup screen appears and "Undo" brings the pack back. The button uses a new
`inverse-primary` colour token (light and dark) on the inverse surface, as in Material 3 snackbars.

**Why:** first item of the roadmap. A mistaken tap on "Delete" meant re-adding the pack by hand with the right date and
placebo outcome. No calculation in `src/logic.js` changed.

**Files:** `src/app.js` (`toast` with an optional action, `undo`, `dropUndo` called from `persist`, `delYes`,
`undoDel`), `src/i18n.js` (`deleted`, `undo`, `restored` in Italian and English), `src/styles.css`
(`--md-sys-color-inverse-primary`, `.snackbar.with-action`, `.snack-txt`, `.snack-btn`), `README.md`, `README.it.md`,
`DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm ci`: ok
- `npm test`: ok (key parity covers the three new strings)
- `npm run build`: ok
- `npm run sync`: ok
- Browser check with Playwright on `www/index.html`, Pixel 7 emulation (light and dark): delete → snackbar with "Undo";
  undo restores the pack in the list and in saved storage; after an edit the button is gone; deleting every pack shows
  the setup screen and undo restores the pack from there; snackbar hides after 8 s; no horizontal overflow, no page or
  console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-10 — Swipe between months in the calendar

**What:** a horizontal swipe on the calendar grid now changes month: swipe left for the next month, right for the
previous one. A gesture counts as a swipe when it moves at least 48 px sideways, mostly horizontally (|dx| > 1.5 |dy|)
and within 800 ms, so vertical scrolling and taps on a day behave as before. The grid slides in from the side of the
new month (250 ms, also when using the arrows); the animation is off when the system asks for reduced motion. The
calendar card clips horizontally so the slide never widens the page.

**Why:** first item of the roadmap. On a phone the arrows sit in the top corner; a swipe is the expected shortcut. No
calculation changed and the arrows still work as before (and remain the accessible way to change month).

**Files:** `src/app.js` (`goMonth`, `calSlide`, passive touch listeners), `src/styles.css` (`touch-action: pan-y` on the
grid, `.cal-card` clip, `slide-next` / `slide-prev` animations inside the reduced-motion media query), `README.md`,
`README.it.md`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm ci`: ok
- `npm test`: ok
- `npm run build`: ok
- `npm run sync`: ok
- Browser check with Playwright on `www/index.html`, Pixel 7 emulation with real touch events (light and dark): swipe
  left → next month, swipe right → previous month, a mostly vertical drag doesn't change month, arrows still work and
  animate, tapping a day still selects it, no horizontal page overflow, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-09 — More tests for the pack, calendar and reminder calculations

**What:** new tests in `scripts/test-logic.mjs`, no app code changes.
- `buildMap`: "gap" days of a late pack (counted from the day after day 28, not projected), the expected start moving
  to tomorrow after "No", a pack started late keeping its real start, a pack recorded early cutting the previous one
  short, and day 24 marked as the end of a pack whose placebo was skipped.
- `planNotifications`: every reminder falls between today and the horizon (also when day 28 is already past), and after
  "No" the new-pack question moves from today to tomorrow while still pointing at the original expected day.
- `applyAnswer`: a new pack on day 25 records the placebo as skipped; answers for another pack, before day 25, unknown
  or with no packs are ignored; "No" only stores the day; the input state is not modified.

**Why:** first item of the roadmap. These paths drive the calendar colours and the scheduled reminders but were only
covered indirectly. Each new block was checked by temporarily breaking the matching line in `src/logic.js` (gap count
off by one, no lower bound on reminders, day-25 check, gap end after "No"): all four mutations make `npm test` fail.
`src/logic.js` itself is unchanged; no bug was found.

**Files:** `scripts/test-logic.mjs`, `DEVLOG.md`, `ROADMAP.md`.

**Checks:**
- `npm ci`: ok
- `npm test`: ok
- `npm run build`: ok
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-08 — Edit a recorded pack in History

**What:** each pack in History now has an edit button next to the delete one. It opens the same sheet used to add a
pack, titled "Edit the pack", with the start date and placebo outcome (taken / skipped / not yet) already filled in.
Saving replaces that pack, with the same checks as adding (date required, not in the future, not the start date of
another pack), then the expected dates and reminders are recalculated and a snackbar confirms the change.

**Why:** first item of the roadmap. Fixing a wrong date or outcome meant deleting the pack and adding it again, which is
easy to get wrong and briefly changes the forecast. No calculation in `src/logic.js` changed; the edit only rewrites the
saved pack and the existing `persist()` sorts and reschedules as before.

**Files:** `src/app.js` (`edit` action, `ui.editStart`, edit mode for the add sheet, row actions), `src/i18n.js`
(`editAria`, `editTitle`, `edited` in Italian and English), `src/styles.css` (`.li-acts`), `README.md`, `README.it.md`,
`ROADMAP.md`.

**Checks:**
- `npm ci`: ok
- `npm test`: ok (key parity covers the three new strings)
- `npm run build`: ok
- `npm run sync`: ok
- Browser check with Playwright on `www/index.html` (light and dark): sheet prefilled with the pack's date and outcome,
  duplicate date rejected inside the sheet, edited pack saved and re-sorted, snackbar shown, "Add" still opens an empty
  sheet afterwards, no page or console errors.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-07 — Update Capacitor and dev dependencies

**What:** dependency update, no app code changes.
- `@capacitor/core`, `@capacitor/android`, `@capacitor/cli`: 8.5.3 → 8.6.0
- `@capacitor/assets` (dev, used by `npm run icons`): 3.0.5 → 4.0.0
- `@material-symbols/svg-400` (dev): 0.48.0 → 0.48.3
- `npm audit fix` for transitive dev packages (`glob`, `minimatch`, `rimraf`)

The other plugins (`app`, `local-notifications`, `preferences`) and `esbuild` were already on their latest 8.x / 0.28
releases. The Android library's `build.gradle` in 8.6.0 uses the same SDK levels (min 24, compile/target 36), AndroidX
versions and Java 21 as 8.5.3, so `android/variables.gradle` needs no change.

**Why:** stay current with the Capacitor 8 line and clear the `npm audit` findings: before, 10 vulnerabilities
(1 critical `tar` and 3 high `sharp`/libvips, all pulled in by `@capacitor/assets` 3.x); after, 4 moderate. The remaining
four are all `uuid` < 11.1.1 via `xcode` → `@trapezedev/project` → `@capacitor/assets`, an iOS project helper that is
dev-only, not shipped in the APK, and has no non-breaking fix yet. None of these packages are part of the app bundle.

**Files:** `package.json`, `package-lock.json`.

**Checks:**
- `npm ci` (clean `node_modules`): ok
- `npm test`: ok
- `npm run build`: ok
- `npx cap sync android`: ok, 3 plugins found
- `npm run icons` with `@capacitor/assets` 4.0.0: ok, 74 Android assets generated (output discarded, the committed
  icons are unchanged)
- Browser check with Playwright on `www/index.html`: no page or console errors, first-run screen renders.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-06 — Validate saved data on startup

**What:** the data read from the phone at startup now goes through a new `normalizeState()` in `src/logic.js`, which
shares its checks with `parseBackup()`. Packs with a missing, invalid or repeated start date are dropped (the rest of the
diary is kept) and a message asks the user to check the history; bad `time`, `rx`, `lastNo` and `lang` values fall back
to their defaults. Date checks are now stricter for both paths: a date must be a real calendar day (`2026-02-30` was
accepted before) and the time must be a valid `HH:MM`. An imported backup with two packs on the same start date is
rejected with its own message instead of being accepted.

**Why:** `load()` accepted any `blisters` array as-is. A single damaged entry (e.g. `null` or a pack without a start
date) made the first render throw, so the app opened to a blank screen with no way to recover from inside it.
Reproduced in the browser build with stored data containing `null`: before, page error "Cannot read properties of null
(reading 'start')" and an empty screen; after, the diary renders and the warning is shown. No calculation in
`compute`, `buildMap` or the reminders changed.

**Files:** `src/logic.js` (`normalize`, `normalizeState`, `parseBackup` refactor), `src/app.js` (`load()`),
`src/i18n.js` (`err.repaired`, `backupErr.dup` in Italian and English), `scripts/test-logic.mjs` (new tests, failing
before the change).

**Checks:**
- `npm ci`: ok
- `npm test`: ok (new tests failed before the change)
- `npm run build`: ok
- Browser check with Playwright on `www/index.html` with damaged stored data: no page errors, warning shown.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (Java is).

## 2026-11-05 — Tap a calendar day to see its details

**What:** calendar days are now buttons. Tapping one selects it (ring around the number) and shows a line under the
grid with the full date and what that day is: active pill number, placebo number, expected or skipped period, pack
start, today. By default the selected day is today when the current month is shown; other months show a short hint
until a day is tapped. Changing month clears the selection.

**Why:** that information already existed, but only as `aria-label` for screen readers. Sighted users had to decode
colours and dots against the legend, and couldn't tell e.g. which placebo a day was or whether a period was confirmed.

**Files:** `src/app.js` (calendar cells as buttons with `aria-pressed`, `ui.calDay`, detail line with `aria-live`),
`src/i18n.js` (`cal.noInfo`, `cal.hint` in Italian and English), `src/styles.css` (button reset for `.d`, selection
and focus ring, `.cal-detail`), `README.md`, `README.it.md`.

**Checks:**
- `npm ci`: ok
- `npm test`: ok (key parity covers the two new strings)
- `npm run build`: ok
- Browser check with Playwright on `www/index.html` (light and dark, month navigation): no page errors, detail text as expected.
- `./gradlew assembleDebug`: not run, the Android SDK is not available in this environment (JDK 21 is).
