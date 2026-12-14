import { firstOrder, interpolate, round } from './common';

/**
 * №10 Газдалған су жылыда — approximate reference solubility data (rounded textbook values),
 * plus an ILLUSTRATIVE gas-release model for an opened 0.5 l bottle.
 */
/** CO₂, g per litre of water at 1 atm partial pressure. */
export const CO2_SOLUBILITY: [number, number][] = [
  [0, 3.35], [5, 2.77], [10, 2.32], [15, 1.97], [20, 1.69], [25, 1.45], [30, 1.26], [40, 0.97], [50, 0.76], [60, 0.58],
];
/** Sucrose, g per 100 g water. */
export const SUGAR_SOLUBILITY: [number, number][] = [
  [0, 179.2], [10, 190.5], [20, 203.9], [30, 219.5], [40, 238.1], [50, 260.4], [60, 287.3], [70, 320.5], [80, 362.1],
];
/** Sodium chloride, g per 100 g water. */
export const SALT_SOLUBILITY: [number, number][] = [
  [0, 35.7], [10, 35.8], [20, 35.9], [30, 36.1], [40, 36.4], [50, 36.7], [60, 37.1], [70, 37.5], [80, 38.0],
];

export const E10 = { cold: 5, warm: 25, waterCold: 10, waterWarm: 50, carbonation: 7, volumeL: 0.5, mlPerGram: 509 };

export const co2Solubility = (T: number) => interpolate(CO2_SOLUBILITY, T);
export const sugarSolubility = (T: number) => round(interpolate(SUGAR_SOLUBILITY, T), 1);
export const saltSolubility = (T: number) => round(interpolate(SALT_SOLUBILITY, T), 1);

/** Excess CO₂ that will leave the opened bottle, in ml. */
export const e10ExcessMl = (T: number) => Math.max(0, (E10.carbonation - co2Solubility(T)) * E10.volumeL * E10.mlPerGram);
/** Release rate grows with temperature (illustrative). */
export const e10k = (T: number) => 0.004 * 1.73 ** ((T - 5) / 10);
export const e10GasReleased = (t: number, T: number) => round(firstOrder(e10ExcessMl(T), e10k(T), t), 0);
