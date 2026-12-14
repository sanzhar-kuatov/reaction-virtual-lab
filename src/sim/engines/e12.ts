import { round } from './common';

/**
 * №12 Реакция жылу бөле ме? — ILLUSTRATIVE temperature curves, heat loss ignored.
 * А) Mg + acid: 21.0 → ≈ 29.4 °C (exothermic). Ә) soda + citric acid: 21.0 → ≈ 15.2 °C (endothermic).
 */
export const E12 = { start: 21.0, riseA: 8.4, dropAe: 5.8, duration: 60 };
export function e12Temp(t: number, which: 'a' | 'ae') {
  return which === 'a' ? E12.start + E12.riseA * (1 - Math.exp(-t / 10)) : E12.start - E12.dropAe * (1 - Math.exp(-t / 8));
}
export const e12Reading = (t: number, which: 'a' | 'ae') => round(e12Temp(t, which), 1);
