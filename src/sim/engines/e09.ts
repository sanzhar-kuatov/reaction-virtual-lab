import { round } from './common';

/**
 * №9 Қышқылды сұйылтсақ — weak-acid model (acetic acid, Ka = 1.8·10⁻⁵).
 * Start: 50 ml of 0.10 mol/l model solution. Water autoionisation (Kw) is included,
 * so pH approaches 7 from below but never exceeds it.
 */
export const E09 = { ka: 1.8e-5, kw: 1e-14, c0: 0.1, v0: 50 };

export function e09Concentration(waterMl: number) {
  return (E09.c0 * E09.v0) / (E09.v0 + Math.max(0, waterMl));
}

/** Solve h = Ka·C/(h + Ka) + Kw/h for h = [H⁺] by bisection in log space. */
export function phOfAcid(c: number): number {
  const { ka, kw } = E09;
  const f = (h: number) => h - (ka * c) / (h + ka) - kw / h;
  let lo = -14;
  let hi = 0; // log10 h
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (f(10 ** mid) > 0) hi = mid;
    else lo = mid;
  }
  return -((lo + hi) / 2);
}

export const e09Ph = (waterMl: number) => phOfAcid(e09Concentration(waterMl));
export const e09Reading = (waterMl: number) => round(e09Ph(waterMl), 2);
/** Thought experiment: dilution factor 10^n. */
export const e09PhAtDilution = (factor: number) => phOfAcid(E09.c0 / factor);

/** Universal indicator colour for a pH (approximate). */
export function indicatorColor(ph: number): string {
  const stops: [number, string][] = [
    [1, '#E5322D'],
    [3, '#F26B2A'],
    [4, '#F7A21B'],
    [5, '#F5D02A'],
    [6, '#C8DA2B'],
    [7, '#6CBF45'],
    [8, '#2EA67A'],
    [10, '#2F6DB5'],
    [12, '#4B3A99'],
    [14, '#3A1F6E'],
  ];
  let best = stops[0][1];
  for (const [p, c] of stops) if (ph >= p - 0.5) best = c;
  return best;
}
