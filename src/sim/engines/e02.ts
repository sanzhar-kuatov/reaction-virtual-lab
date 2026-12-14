import { firstOrder, round } from './common';

/**
 * №2 Жабық колбадағы таразы — ILLUSTRATIVE model.
 * Flask + reagents start at 152.40 g. Reaction releases up to 0.55 g of CO₂ (τ ≈ 8 s).
 * Closed: gas stays inside → scale constant, internal pressure rises.
 * Open: gas escapes with a short lag → scale decreases.
 */
export const E02 = {
  startMass: 152.4,
  co2Total: 0.55,
  duration: 45,
  genRate: 1 / 8,
  escapeRate: 1 / 3,
};

export function e02Gas(t: number) {
  return firstOrder(E02.co2Total, E02.genRate, t);
}

/** Mass of gas that has left the open flask by time t (escape lags production). */
export function e02Escaped(t: number) {
  const a = E02.genRate;
  const b = E02.escapeRate;
  if (t <= 0) return 0;
  // Gas produced at rate g'(s), leaves with first-order escape: convolution solution.
  const produced = e02Gas(t);
  const inside = E02.co2Total * (a / (b - a)) * (Math.exp(-a * t) - Math.exp(-b * t));
  return Math.max(0, produced - inside);
}

export function e02Mass(t: number, open: boolean) {
  return open ? E02.startMass - e02Escaped(t) : E02.startMass;
}

/** 0..1 relative overpressure in the closed flask (for the visual). */
export function e02Pressure(t: number, open: boolean) {
  if (open) return Math.max(0, (e02Gas(t) - e02Escaped(t)) / E02.co2Total);
  return e02Gas(t) / E02.co2Total;
}

export const e02Reading = (t: number, open: boolean) => round(e02Mass(t, open), 2);
