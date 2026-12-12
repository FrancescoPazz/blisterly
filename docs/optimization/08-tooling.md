# Phase 7: tools

Branch `optimize-07-tooling`.

## What changed

**`npm run check`** runs, in order:
1. `npm test`: calculations and contrast;
2. `node scripts/unused.mjs`;
3. `npm run test:e2e`: build, DOM snapshots and user flows in Chromium;
4. `node scripts/shots.mjs --a11y`: names and touch targets in 6 settings × 17 scenes.

It stops at the first failure. It is the command to run before a commit.

**`scripts/unused.mjs`** looks for dead code the bundler does not report:
- an export of `src/` that no other file uses (`logic.js` is left out, as the roadmap asks);
- a text of `i18n.js` that no code reads, including one level of nested texts (`T.err.time`);
- a text present in one language only.

Code in `scripts/` counts as a use, so what the tests need stays. Maps read with a computed key (`T.tabs[id]`,
`T.ingr[i]`…) are left whole. A deliberate dead export and dead text added for the check were both reported.

It found one thing: `regFor` in `dialogs.js` was exported but only used inside that file. It is no longer exported
(the bundle is byte-identical). No unused texts.

**README**, both languages:
- the file table lists the new modules (`views.js`, `dialogs.js`, `icons.js`, `reminders.js`) and scripts
  (`test-e2e.mjs` with `golden/`, `unused.mjs`, `bench.mjs`, `catalog-format.mjs`);
- `app.js` is now described as state, buttons, saving and drawing;
- `npm run check` is next to `npm test`;
- `docs/optimization/` is mentioned.

## Decisions

**The GitHub build stays as it is** (`npm ci`, `npm test`, then the APK). The user flows, the snapshots and the
accessibility check need a browser that Playwright downloads on every run, for a workflow whose job is
to build and sign the APK. They run locally with `npm run check`. `scripts/unused.mjs` would be cheap there, but the
roadmap keeps the workflow unchanged, and adding it is a one-line change for later.

## Checks

- `npm run check`: ok (everything below in one command)
- `npm test`: ok
- `npm run test:e2e`: 34 of 34 snapshots identical, 19 of 19 flows passed
- `node scripts/shots.mjs --a11y`: ok
- Screenshots: no overflow, no console errors
- `www/app.js`: 117,106 B, gzip 39,179 B (unchanged)
