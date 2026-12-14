import { firstOrder, round } from './common';

/**
 * Gas-volume kinetics for №5, №6, №8 — ILLUSTRATIVE models.
 * V(t) = V∞ · (1 − e^(−k·t)).
 */

/** №5: zinc + acid. V∞ = 80 ml; k(20 °C) = 0.006 s⁻¹, doubling every +10 °C (rule of thumb). */
export const E05 = { vMax: 80, k20: 0.006 };
export const e05k = (T: number) => E05.k20 * 2 ** ((T - 20) / 10);
export const e05Volume = (t: number, T: number) => round(firstOrder(E05.vMax, e05k(T), t), 1);

/** №6: equal mass of chalk, excess acid → same V∞ = 48 ml; powder reacts much faster. */
export const E06 = { vMax: 48, kLump: 0.012, kPowder: 0.09 };
export const e06Volume = (t: number, form: 'lump' | 'powder') =>
  round(firstOrder(E06.vMax, form === 'lump' ? E06.kLump : E06.kPowder, t), 1);
/** Model time after which the reaction counts as finished (≥ 99.5 %). */
export const e06EndTime = (form: 'lump' | 'powder') => Math.ceil(Math.log(200) / (form === 'lump' ? E06.kLump : E06.kPowder));

/** №8: H₂O₂ decomposition. V∞(O₂) = 50 ml for both; MnO₂ speeds it up ~40×; MnO₂ mass constant. */
export const E08 = { vMax: 50, kWithout: 0.002, kWith: 0.08, mno2: 0.5 };
export const e08Volume = (t: number, catalyst: boolean) =>
  round(firstOrder(E08.vMax, catalyst ? E08.kWith : E08.kWithout, t), 1);
/** Catalyst is not consumed: mass after filtering and drying equals mass before. */
export const e08CatalystMassAfter = (before: number) => before;
