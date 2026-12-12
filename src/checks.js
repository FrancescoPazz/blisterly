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

/**
 * For every recorded pack, the start of the pack it overlaps (as overlappingPack(blisters, b.start, null, active of b)
 * gives it), or null: a Map from the pack object to that start. One pass over the packs sorted by date, so ten years of
 * diary cost about as much as one: an earlier pack can only reach a later one within its active tablets, so the search
 * back stops after the longest run of active tablets in the diary, and only the next pack can be reached forwards.
 * On a tie the pack listed first in `blisters` wins, as in overlappingPack.
 */
export function overlapsOf(blisters) {
  const list = (blisters || []).map((b, i) => (b && isDay(b.start) ? { b, i, n: d2n(b.start), a: activeOf(b) } : null)).filter(Boolean);
  const sorted = list.slice().sort((x, y) => x.n - y.n || x.i - y.i);
  const reach = Math.max(0, ...list.map(x => x.a)), out = new Map();
  sorted.forEach((x, k) => {
    let best = null;
    const better = (y, g) => !best || g < best.g || (g === best.g && y.i < best.y.i);
    for (let j = k - 1; j >= 0 && x.n - sorted[j].n < reach; j--) {   // earlier packs whose active tablets reach x
      const y = sorted[j], g = x.n - y.n;
      if (g > 0 && g < y.a && better(y, g)) best = { y, g };
    }
    for (let j = k + 1; j < sorted.length; j++) {   // the next start after x, if x's active tablets reach it
      const y = sorted[j], g = y.n - x.n;
      if (g === 0) continue;
      if (g < x.a) { for (let h = j; h < sorted.length && sorted[h].n === y.n; h++) if (better(sorted[h], g)) best = { y: sorted[h], g }; }
      break;
    }
    out.set(x.b, best ? best.y.b.start : null);
  });
  return out;
}

/** How many recorded packs overlap another one (the packs History flags), so the Today screen can point to them. */
export function overlapCount(blisters) {
  let n = 0;
  for (const s of overlapsOf(blisters).values()) if (s) n++;
  return n;
}

/** Start of the newest flagged pack, the first one in History (newest first), or null when no packs overlap. */
export function newestOverlapping(blisters) {
  let best = null;
  for (const [b, s] of overlapsOf(blisters)) if (s && (best === null || b.start > best)) best = b.start;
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
