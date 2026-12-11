// Which days of the current pack the Today screen draws. Pure functions, no DOM: used by the app and by the tests.

/** Packs up to this many days (five rows of seven) are always drawn whole. */
export const FULL_PACK_MAX = 35;

/**
 * The days of a pack of `total` days (active pills plus placebo or tablet-free days) to draw when `day` is the
 * current pack day, as { from, to } (1-based, inclusive). Short packs are drawn whole. A long pack (for example
 * 84 + 7) shows `rows` rows of seven days, keeping the rows aligned to the full pack (1-7, 8-14, ...) and the row of
 * `day` second, so one row of past days stays in view; near the start or the end the window stops at the pack's edge.
 * A `day` before the pack or after its end counts as its first or last day.
 */
export function packWindow(total, day, rows = 4) {
  if (!(total > FULL_PACK_MAX)) return { from: 1, to: total };
  const lines = Math.ceil(total / 7), d = Math.min(Math.max(day, 1), total);
  const first = Math.min(Math.max(Math.floor((d - 1) / 7) - 1, 0), lines - rows);
  return { from: first * 7 + 1, to: Math.min(total, (first + rows) * 7) };
}
