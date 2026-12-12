# Phase 5: safe HTML

Branch `optimize-05-escaping`.

## Result

No hole found: the app code is unchanged. What the phase adds is the classification below and two user flows that
import data built to inject HTML, so a hole opened later fails the tests.

## Where the HTML comes from

The pages are template strings put into `innerHTML`: 174 interpolations in `views.js`, 116 in `dialogs.js`, 8 in
`app.js`. They fall into four kinds:

| Kind | Examples | Why it is safe |
|---|---|---|
| Texts of the app | `T.*` strings, catalog names, icons | written in the repository, not by the user |
| Numbers and flags | days, counts, `selected`, `checked`, classes | computed by the app |
| Dates | `data-start`, `value` of date fields, formatted dates | checked by `isDate` (`YYYY-MM-DD`, a real day) in `normalize`; new dates come from `<input type="date">`, whose value the browser keeps to that format |
| Text from the user | pill ids, the unreadable saved text, the backup JSON | always through `esc()` |

The settings a backup can carry are checked before they are used: the time by `isTime` (`HH:MM`), the language
against `auto`, `it`, `en`, the custom regimen as whole numbers within limits, the number of packs per prescription as
a whole number in range. Unknown fields are dropped.

**The only free text is the pill id.** `normalize` keeps any string under 100 characters, because ids of pills that
left the catalog must survive. It reaches the HTML in three places, all escaped: the `value` of the pill options in
the pack sheet, `data-prev` of that select, and `data-id` in the picker. The names shown for a pill never contain
the id: `pillName` and `pillShort` give the catalog name, or for an unknown pill the "pill no longer listed" text with
its regimen.

Elements built from user data in `app.js` (the snackbar, the chip's label) use `textContent` and `setAttribute`.

## Tests

In `scripts/test-e2e.mjs`, the text `</textarea></select>"><img src=x onerror=…><script>…</script>` (77 characters, so
it is kept as a pill id) goes into every string field of a diary. A watcher installed before the page loads records
any `img`, `iframe`, `object`, `embed`, any script other than `app.js`, and any `on…` attribute, even if a later
render removes it.

- **Pasted backup.** With the text as a pack date the backup is refused. With the text everywhere else it is imported:
  the pill ids come back exactly as typed, the time, language and other dates fall back to their defaults. Then every
  section and every sheet (pill details, picker, backup, add, edit) is opened, and the watcher must have seen nothing.
- **Saved data and unreadable text.** The same diary saved on the device, then saved text the app cannot read, which
  the Backup sheet shows as it is.

**The tests catch a missing escape.** Removing `esc()`, one at a time:

| Removed from | Result |
|---|---|
| pill option `value` in the pack sheet | 2 flows fail |
| the unreadable text in the Backup sheet | 1 flow fails |
| `data-prev` of the pill select | 2 flows fail |
| the pill name in History | passes: the name never contains the id, the `esc()` there is a second guard |

## Before and after

`src/` is unchanged, so `www/app.js` is the same file as at the end of Phase 4 (135,332 B, gzip 39,635): no timing
to measure again.

## Checks

- `npm test`: ok
- `npm run test:e2e`: 34 of 34 snapshots identical, 19 of 19 flows passed (17 + 2 new)
- `node scripts/shots.mjs --a11y`: ok
- Screenshots: no overflow, no console errors
