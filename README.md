<p align="center">
  <img src="docs/logo.png" alt="Blisterly app icon: a small blister pack, slightly turned, with one empty pocket and the next tablet in berry red" width="128">
</p>

<h1 align="center">Blisterly</h1>

<p align="center">
  An Android diary for the contraceptive pill you take: pick it from the list of pills sold in Italy, or enter its
  regimen.<br>
  It tracks the pack, forecasts your period and sends reminders you can answer from the notification.
</p>

<p align="center">
  Read in: English · <a href="README.it.md">Italiano</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Android-8.0%2B-a92d58?style=flat&labelColor=24181b" alt="Android 8.0 or later">
  <img src="https://img.shields.io/badge/Capacitor-9-a92d58?style=flat&labelColor=24181b" alt="Capacitor 9">
  <img src="https://img.shields.io/badge/Material-3-962a4b?style=flat&labelColor=24181b" alt="Material 3">
  <img src="https://img.shields.io/badge/languages-EN%20%C2%B7%20IT-a92d58?style=flat&labelColor=24181b" alt="Languages: English and Italian">
  <img src="https://img.shields.io/badge/data-stays%20on%20the%20phone-a92d58?style=flat&labelColor=24181b" alt="Data stays on the phone">
  <img src="https://img.shields.io/badge/license-MIT-a92d58?style=flat&labelColor=24181b" alt="MIT license">
</p>

## Start here

| You want to | Go to |
|---|---|
| **Install it on your phone** | [Install](#install): the APK is in the Releases of this repository. |
| **Move over from Diario Yaz** | [Coming from Diario Yaz](#coming-from-diario-yaz): one backup, copied and pasted. |
| **See it first** | [What you get](#what-you-get): screenshots of every screen. |
| **Check your pill is listed** | [Pills](#pills): where the list comes from and what to do if yours is missing. |
| **Know when the reminders arrive** | [Reminders](#reminders): what each notification asks and when. |
| **Change the code** | [Development](#development): npm, tests and a local APK. |

[How it works](#how-it-works) · [Pills](#pills) · [What you get](#what-you-get) · [Reminders](#reminders) ·
[Install](#install) · [Development](#development) · [Questions](#questions-people-ask)

## How it works

You choose your pill and enter the day you took the first pill of the current pack. From then on the app counts the
days with the regimen of that pill and asks only what it can't work out by itself: whether you took the placebos or
the break, and when you started the next pack.

| Day of the pack | What the app does |
|---|---|
| **Active pills** | The Today screen shows which one you are on and how many are left. |
| **The day after the last active pill** | Asks whether you are starting the placebos (or the break) or a new pack, if the leaflet of your pill explains how to skip them. With a new pack the count restarts that day and you skip that month's period. |
| **Last placebo or break day** | Expected period. Progestogen-only pills get no forecast: their leaflets describe irregular bleeding. |
| **The day after the pack ends** | Asks whether you started a new pack. Answer No and it asks again the next day. |
| **A week before the last pack of a prescription ends** | Reminds you to ask your doctor for a new prescription. |

| Pill | Question | Expected period | New pack |
|---|---|---|---|
| 24 active + 4 placebos (Yaz) | day 25 | day 28 | day 29 |
| 21 active + 7 days off (Yasmin) | day 22 | day 28 | day 29 |
| 28 active, no break (Cerazette) | none | none | day 29 |

Forecasts for the packs ahead assume you take all the placebos or breaks, and every answer recalculates the dates
that follow. Each pack keeps the regimen it was taken with, so changing pill doesn't move the dates already recorded.

## Pills

The list holds 81 contraceptive pills authorised in Italy, four of them in two packs (21 + 7 with a break or with
placebos). It comes from the open data of AIFA, the Italian Medicines Agency (CC BY 4.0), and is built into the app
when the code is built, so the app itself never goes online. For each pill the regimen, what the leaflet says about
bleeding and the time within which a late pill keeps you protected were checked by hand in its package leaflet.

| If your pill is | Choose |
|---|---|
| In the list | Its name. You can search by name or active ingredient. |
| Not in the list, with a common regimen | A generic one: 21 + 7 break, 21 + 7 placebo, 24 + 4, 26 + 2 or 28 with no break. |
| Not in the list, with another regimen | A custom pill: 7 to 84 active pills, then 0 to 7 placebo or break days. |

The pill is always shown at the top right. Tapping it opens its details: type, active ingredients, regimen and, for
pills in the list, bleeding and missed pill as the leaflet states them, with a link to the official leaflet on the
AIFA site. For generic and custom pills the details send you to your own leaflet. The details don't replace your
doctor's advice or the leaflet.

When you change pill in the middle of a pack, the app asks whether the change starts from the current pack or from
the next one.

## What you get

| | |
|---|---|
| <img src="docs/screenshots/en/today.png" alt="Today screen with Yasmin: active pill 15 of 21, the pack with seven break days, and the upcoming dates" width="270"> | <img src="docs/screenshots/en/question.png" alt="Day 22: the question about the break or a new pack, with two buttons" width="270"> |
| *Today: the pill you are on, the pack and the upcoming dates* | *Day 22: break or a new pack, answered with one tap* |
| <img src="docs/screenshots/en/calendar.png" alt="Calendar for November with active days, break days and the expected period" width="270"> | <img src="docs/screenshots/en/picker.png" alt="The sheet for choosing the pill, with a search field and the list of pills" width="270"> |
| *Calendar: each pack as a band across the month* | *Choosing the pill* |
| <img src="docs/screenshots/en/info.png" alt="Details of Yasmin: type, active ingredients, regimen, bleeding, missed pill, leaflet link and disclaimer" width="270"> | <img src="docs/screenshots/en/add.png" alt="History with Yaz and Yasmin packs and the sheet for adding an older pack" width="270"> |
| *The details of the pill, from its leaflet* | *History: adding an older pack* |
| <img src="docs/screenshots/en/settings.png" alt="Settings: pill, reminder time, notifications, prescription, packs per prescription, language and backup" width="270"> | <img src="docs/screenshots/en/dark.png" alt="Today screen in the dark theme with the notice about a skipped period" width="270"> |
| *Settings: pill, reminders, prescription, language, backup* | *Dark theme, after a skipped period* |

| Screen | What is on it |
|---|---|
| **Today** | The question of the day when there is one, the pack with the pills already taken, and the next dates in order: placebos or break, period, new pack, prescription. |
| **Calendar** | Active days, placebo days, break days, expected periods and skipped ones, month by month (swipe sideways or use the arrows to change month); tap a day to see what it is. Below it, the list of the next periods. |
| **History** | The packs you recorded and whether you took or skipped the placebos or break, with the pill once there is more than one. You can add older packs, edit the start date or outcome of one, or delete it (an "Undo" button brings it back for a few seconds). If a pack starts before the active pills of another one are over, a note asks you to check the date. |
| **Settings** | Pill, reminder time, notification test, exact time, prescription reminder, packs per prescription, language and backup. |

The app follows the phone's language (Italian, otherwise English) and its light or dark theme. You can also pick the
language in Settings.

## Reminders

| Notification | When | Buttons |
|---|---|---|
| **Placebos (or break) or a new pack?** | The day after the last active pill, repeated on the next two days until you answer. Only for pills whose leaflet explains how to skip them | Placebo or Break, New pack |
| **New pack** | The day after the pack ends, for four days | Yes, No |
| **Period due today** | The last placebo or break day | |
| **You skip your period this month** | The day the skipped period would have come | |
| **Prescription** | A week before the end of the last pack a prescription covers (two packs unless you change it in Settings) | |

The notifications are local: no server and no connection. The app schedules the next 100 days in Android's alarms,
which show them even with the app closed, and the notification plugin schedules them again after a reboot. Every time
you open the app the list moves forward, so reminders stop only if you don't open it for more than three months.

On Android 14 and later, reminders can arrive a few minutes late until you press **Allow** next to "Exact time" in the
app's Settings.

## Install

| Where | What happens |
|---|---|
| **GitHub** | Every push to `main` runs [`build-apk.yml`](.github/workflows/build-apk.yml): tests, release APK, and a new entry in [Releases](https://github.com/FrancescoPazz/blisterly/releases/latest) tagged `v2.0.N` with the file `blisterly-N.apk`, where N is the build number. A build takes about four minutes. |
| **On the phone** | Open the [latest release](https://github.com/FrancescoPazz/blisterly/releases/latest) in the phone's browser and download the APK; no GitHub account is needed. Android asks permission to install apps from that browser, and Play Protect may warn that the app is unknown because it doesn't come from the Play Store. |
| **Updates** | Each 2.x version installs over the previous one and keeps the data: the signing key never changes and the version number grows with the build. |

### Coming from Diario Yaz

Versions 1.x were called Diario Yaz and worked only with Yaz. Blisterly has a new app id, so Android installs it as a
separate app and it doesn't see the old data by itself:

1. In Diario Yaz, open Settings › Backup and press Copy.
2. Install Blisterly and, on its first screen, choose "I have a backup to restore". Paste the text and confirm.
3. Your packs come in as Yaz packs. If you take another pill now, choose it in Settings: the app asks whether it
   starts from the current pack or from the next one.
4. Uninstall Diario Yaz, or both apps will send you reminders.

## Development

You need Node.js 24, JDK 21 and the Android SDK, which Android Studio installs. Capacitor 9 compiles for Java 21, so
Gradle stops if `JAVA_HOME` points to Java 17.

```bash
npm install      # once
npm test         # date calculations, translations and color contrast
npm run check    # everything before a commit: tests, unused code, user flows in Chromium, accessibility
npm run build    # builds www/; open www/index.html to see the UI in a browser, without notifications
npm run sync     # build, then copy www/ into the Android project
npm run open     # opens android/ in Android Studio
```

After every change in `src/` run `npm run sync`, then press Run ▶ in Android Studio with the phone connected over
USB (USB debugging on) or with an emulator.

To build the debug APK without Android Studio, `npm run apk` works on macOS and Linux. On Windows npm runs scripts
with `cmd`, which doesn't understand `./gradlew`, so use PowerShell:

```powershell
$env:JAVA_HOME = "C:\path\to\jdk-21"
npm run sync
cd android; .\gradlew.bat assembleDebug
```

The file ends up in `android/app/build/outputs/apk/debug/app-debug.apk`. With the phone connected, install it with
`adb install -r` followed by that path (`adb` is in the SDK's `platform-tools` folder); `-r` replaces the installed
version and keeps the data.

A local build has version number 1, and Android won't install it over a version downloaded from GitHub, which has a
higher number. To try it on a phone that already has the GitHub version, uninstall the app after making a backup, or
use an emulator.

<details>
<summary><b>Translations</b></summary>

All the text is in [`src/i18n.js`](src/i18n.js), one block per language with the same keys, notifications included.
`npm test` fails if a key is missing from one of the two languages, if a notification comes out without a title or
a body, or if an active ingredient of the pill list has no name. The language is the one chosen in Settings; on
Automatic it is Italian when the phone is in Italian and English in every other case. Switching language also
reschedules the notifications with the new text.

</details>

<details>
<summary><b>Project layout</b></summary>

| Path | Contents |
|---|---|
| `src/logic.js` | Calculations: day of the pack, placebos and breaks, expected and skipped periods, prescription, notification schedule, answers, pill change |
| `src/pills.js` | The pills the app knows: the list, the generic regimens and the custom pill |
| `src/catalog.js` | The pill list in a compact form, generated by `npm run pills` (don't edit by hand) |
| `src/i18n.js` | Italian and English text, date formats |
| `src/app.js` | State, buttons and gestures, saving on the phone, drawing the screen |
| `src/views.js`, `src/dialogs.js` | The four sections and the first screen; the sheets and dialogs (HTML, no DOM) |
| `src/icons.js` | The Material Symbols icons the app uses |
| `src/reminders.js` | The notifications to schedule, and keeping Android's in line with them |
| `src/checks.js`, `src/store.js` | Checks on typed dates, reading the saved diary |
| `src/index.html`, `src/styles.css` | Page and style, with the color, shape, spacing and motion tokens at the top of the CSS |
| `scripts/pills.mjs`, `scripts/pills-checked.json` | Builds the pill list from AIFA open data, using only the pills checked by hand in their leaflets |
| `scripts/catalog-format.mjs` | The compact form of `src/catalog.js` |
| `scripts/test-logic.mjs` | Tests (`npm test`) |
| `scripts/test-contrast.mjs` | Light and dark theme contrast check (`npm test`) |
| `scripts/test-e2e.mjs`, `scripts/golden/` | User flows in Chromium and the saved HTML of every screen (`npm run test:e2e`) |
| `scripts/unused.mjs` | Finds exports and texts nothing uses (`npm run check`) |
| `scripts/bench.mjs` | Size of each module in the bundle and speed of the calculations |
| `scripts/build.mjs` | Builds the `www/` folder that goes into the app (minified) |
| `scripts/subset-font.py`, `src/fonts/` | Cuts Roboto Flex down to Latin and the axes the app uses (Python, run by hand) |
| `scripts/shots.mjs` | Screenshots and measurements with Playwright, including the ones in this README (`--readme`) |
| `assets/` | Icon and splash screen, drawn by `scripts/draw-icons.py`; `npm run icons` makes the Android files from them |
| `docs/` | Logo and screenshots for this README; `docs/design/` has the notes of the redesign, `docs/optimization/` those of the code optimization |
| `android/` | Android project generated by Capacitor |
| `.github/workflows/build-apk.yml` | APK build on GitHub |

</details>

<details>
<summary><b>Signing</b></summary>

`android/app/build.gradle` signs debug and release builds with the app's own key, which is **not** stored in the
repository. On GitHub, the workflow reads it from four repository secrets (Settings › Secrets and variables › Actions):

| Secret | Content |
|---|---|
| `SIGNING_KEYSTORE_BASE64` | the keystore file encoded in base64 (`base64 -w0 blisterly.keystore`) |
| `SIGNING_STORE_PASSWORD` | the keystore password |
| `SIGNING_KEY_ALIAS` | the key alias |
| `SIGNING_KEY_PASSWORD` | the key password |

To build a signed APK on your computer, create `android/keystore.properties` (ignored by git) with `storeFile` (an
absolute path, or one relative to `android/app`), `storePassword`, `keyAlias` and `keyPassword`. Without it, local
builds use Android's standard debug key. If the key changes, Android refuses the update: the app has to be
uninstalled and the data is lost unless you have a backup.

</details>

<details>
<summary><b>Pill list</b></summary>

`npm run pills` downloads `confezioni_fornitura.csv` and `PA_confezioni.csv` from the
AIFA open data (`https://drive.aifa.gov.it/farmaci/`) and writes `src/catalog.js`; `npm run pills <folder>` reads the two
files from a folder instead. It keeps the authorised tablet packs with ATC code G03AA, G03AB or G03AC, groups them by
name and tablets per pack, and leaves out every product not in `scripts/pills-checked.json`, listing it so it can be
checked. Each entry of that file records what the package leaflet says: the missed-pill window in hours, whether it
explains how to delay the period by skipping the placebos or break, and the bleeding pattern.

</details>

The app is built with [Capacitor 9](https://capacitorjs.com) and the official plugins `@capacitor/preferences` (saving),
`@capacitor/local-notifications` (reminders with buttons) and `@capacitor/app` (refreshing the page when the app comes
back to the foreground). The interface keeps the structure of Material 3 (color roles, bars, sheets, dialogs) with its own look, "paper and
foil": warm paper and ink colors, one berry accent (`#962A4B`), and the pack on Today drawn as a blister of tablets
and empty pockets. The icons are Material Symbols and the font is Roboto Flex, cut down to what the app uses and bundled
so the app works offline. The design choices are explained in `docs/design/`.

## Questions people ask

<details>
<summary><b>Does the app send my data anywhere?</b></summary>

No. The data lives in Android's app preferences and the code makes no network requests. Notifications are scheduled on
the phone. Android's backup to your Google account leaves the diary out. The data stays when you close the app or
restart the phone and goes away only if you uninstall it.

</details>

<details>
<summary><b>A reminder arrived a few minutes late. Why?</b></summary>

Android 14 and later can delay the alarms of apps that don't have the "exact time" permission. Open the app's Settings and
press **Allow** next to "Exact time".

</details>

<details>
<summary><b>I'm moving to a new phone. How do I keep the history?</b></summary>

In Settings, open Backup and copy the text. On the new phone, the first screen has "I have a backup to restore": paste
the text there.

Under Backup, Settings shows the day you last copied it, and says so when the diary has changed since that copy, so
you can tell when a new copy is due.

If you set up the new phone by transferring everything directly from the old one, Android 9 and later can bring the
diary along, but not every phone does: copy the backup anyway.

</details>

<details>
<summary><b>The app says it can't read the saved data.</b></summary>

The app starts empty but keeps a copy of the unreadable data: open Backup (from the first screen or from Settings) and
copy the text under "Unreadable saved data". It may help to recover your packs; delete it when you no longer need it.

</details>

<details>
<summary><b>The prescription reminder falls in the wrong pack.</b></summary>

The app can't know when you got your last prescription, so it counts from the first pack in the diary. In Settings,
**Move** next to "Prescription" shifts it to the neighbouring pack, and every later reminder follows.

</details>

<details>
<summary><b>My pill isn't in the list.</b></summary>

Choose the generic regimen that matches your pack, or a custom pill with its numbers of active pills and placebo or
break days. Some pills are left out on purpose: Aglae and Dailyprev (their leaflet couldn't be downloaded from AIFA
when the list was built), Soraya (its leaflet describes a flexible extended regimen of 24 to 120 days) and Seasonique
(84 + 7, where the last seven tablets are not placebos). The 21 + 7 placebo packs of Briladona Trifase are left out
too, because the leaflet only describes the 21-tablet pack.

</details>

The forecasts and the pill details don't replace your doctor's advice or the package leaflet.
