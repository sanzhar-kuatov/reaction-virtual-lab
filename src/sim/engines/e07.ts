import { round } from './common';

/**
 * №7 Қою ма, сұйық па? — ILLUSTRATIVE model (virtual only; no real concentrations given).
 * Magnesium ribbon dissolves completely after 96 s (dilute) or 32 s (higher concentration).
 */
export const E07 = { tDilute: 96, tConc: 32 };
export const e07DissolveTime = (strength: 'dilute' | 'conc') => (strength === 'dilute' ? E07.tDilute : E07.tConc);
/** Remaining fraction of the ribbon (0..1). Shrinks slightly faster at first. */
export function e07Remaining(t: number, strength: 'dilute' | 'conc') {
  const T = e07DissolveTime(strength);
  const x = Math.min(1, Math.max(0, t / T));
  return round(Math.max(0, 1 - Math.pow(x, 0.85)), 3);
}
/** Relative bubbling intensity 0..1. */
export const e07Bubbling = (t: number, strength: 'dilute' | 'conc') =>
  e07Remaining(t, strength) > 0 ? (strength === 'conc' ? 1 : 0.35) : 0;
