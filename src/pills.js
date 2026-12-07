// The pills the app knows: the products in catalog.js (generated from AIFA open data by scripts/pills.mjs), a few
// generic regimens for a pill that is not listed, and a custom regimen typed in by the user. Pure data, no DOM.
//
// A pill: { id, type: 'combined' | 'pop' (progestogen only), multi (multiphasic), active (tablets with hormones),
//   off (placebo or tablet-free days after them, 0 = no break), pause (true = tablet-free days, false = placebo
//   tablets), skip (the leaflet explains how to skip those days to delay the period), bleed ('withdrawal',
//   'day26', 'irregular' or null: what the leaflet says about bleeding), window (hours of delay within which a
//   missed active tablet does not reduce protection, null = not known), name, ingredients, fi (leaflet link) }.
import { PRODUCTS } from './catalog.js';

export const GENERIC = [
  { id: 'regimen/21-7-break', type: 'combined', active: 21, off: 7, pause: true, skip: true, bleed: 'withdrawal' },
  { id: 'regimen/21-7-placebo', type: 'combined', active: 21, off: 7, pause: false, skip: true, bleed: 'withdrawal' },
  { id: 'regimen/24-4', type: 'combined', active: 24, off: 4, pause: false, skip: true, bleed: 'withdrawal' },
  { id: 'regimen/26-2', type: 'combined', multi: true, active: 26, off: 2, pause: false, skip: false, bleed: 'day26' },
  { id: 'regimen/28', type: 'pop', active: 28, off: 0, pause: false, skip: false, bleed: 'irregular' },
].map(p => ({ multi: false, window: null, ...p }));

export const CUSTOM = 'custom';
export const MIGRATED = 'yaz/24-4';   // the pill of data saved before the app let users choose one
export const LIMITS = { active: [1, 84], off: [0, 7] };
export const PACKS_PER_RX = [1, 6];

const ALL = new Map([...PRODUCTS, ...GENERIC].map(p => [p.id, p]));
export const findPill = id => ALL.get(id) || null;
export { PRODUCTS };

const int = (v, [lo, hi]) => Number.isInteger(v) && v >= lo && v <= hi;
/** A custom regimen as typed in or saved: { active, off, pause }, or null when it is not valid. */
export const validCustom = c => (c && int(c.active, LIMITS.active) && int(c.off, LIMITS.off) && typeof c.pause === 'boolean'
  ? { active: c.active, off: c.off, pause: c.off > 0 && c.pause } : null);

/**
 * The pill behind an id: a catalog or generic entry, or the custom regimen from the settings. A pill that is no longer
 * in the catalog keeps the regimen of the latest pack, so the forecasts still follow what the user takes.
 */
export function pillOf(id, settings = {}, lastPack = null) {
  const p = findPill(id);
  if (p) return p;
  const c = id === CUSTOM ? validCustom(settings.custom) : lastPack && validCustom(lastPack);
  if (c) return { id, type: null, multi: false, ...c, skip: c.off > 0, bleed: null, window: null };
  return findPill(MIGRATED);
}

/**
 * What a pack keeps of its pill, so its dates stay right after the user switches pill or edits the custom one:
 * pill id, active tablets, days after them, tablet-free or placebo, and whether a period is expected in those days
 * (not with progestogen-only pills, whose leaflets describe irregular bleeding).
 */
export const packRegimen = p => ({ pill: p.id, active: p.active, off: p.off, pause: p.pause, period: p.off > 0 && p.bleed !== 'irregular' });

/** The pill new packs and forecasts follow: the one chosen in the settings (Yaz for data saved before the choice existed). */
export const currentPill = (settings, lastPack) => pillOf((settings && settings.pill) || MIGRATED, settings, lastPack);
