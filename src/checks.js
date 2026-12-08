// Gentle checks on dates the user types in. Pure functions, no DOM: used by the app and by the tests.
import { d2n } from './logic.js';

const isDay = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const activeOf = b => b.active || 24;   // packs without a regimen were Yaz (24 active tablets)

/**
 * Start date of the recorded pack closest to `start` that overlaps a pack starting on `start`, or null: the later of
 * the two starts before the earlier one's active tablets are over. `active` is the number of active tablets of the
 * pack starting on `start`; `ignore` is the start of the pack being edited.
 * A pack on the same day is not reported here: the sheet already refuses it as a duplicate.
 */
export function overlappingPack(blisters, start, ignore = null, active = 24) {
  if (!isDay(start)) return null;
  const n = d2n(start);
  let best = null, gap = Infinity;
  for (const b of blisters || []) {
    if (!b || !isDay(b.start) || b.start === ignore || b.start === start) continue;
    const d = d2n(b.start) - n, g = Math.abs(d);
    if (g < (d < 0 ? activeOf(b) : active) && g < gap) { best = b.start; gap = g; }
  }
  return best;
}

/** How many recorded packs overlap another one (the packs History flags), so the Today screen can point to them. */
export function overlapCount(blisters) {
  return (blisters || []).filter(b => b && overlappingPack(blisters, b.start, null, activeOf(b))).length;
}

/** Start of the newest flagged pack, the first one in History (newest first), or null when no packs overlap. */
export function newestOverlapping(blisters) {
  let best = null;
  for (const b of blisters || []) {
    if (b && overlappingPack(blisters, b.start, null, activeOf(b)) && (best === null || b.start > best)) best = b.start;
  }
  return best;
}

/**
 * Recorded packs grouped by the year they started in, newest year first and newest pack first inside each year,
 * as History lists them: [{ year: '2026', packs: [...] }, ...]. Packs without a valid start date are left out.
 */
export function packsByYear(blisters) {
  const packs = (blisters || []).filter(b => b && isDay(b.start)).sort((a, b) => (a.start < b.start ? 1 : a.start > b.start ? -1 : 0));
  const groups = [];
  for (const b of packs) {
    const year = b.start.slice(0, 4), last = groups[groups.length - 1];
    if (last && last.year === year) last.packs.push(b);
    else groups.push({ year, packs: [b] });
  }
  return groups;
}

/**
 * Whether a reminder time field holds a full time of day ("HH:MM", 00:00-23:59). A time field that was cleared, or
 * whose hours or minutes are only half typed, gives an empty value: that is not a time and must not be saved.
 */
export const isTimeOfDay = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
