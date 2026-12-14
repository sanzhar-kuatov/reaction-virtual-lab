/**
 * №1 Жаңа зат түзіле ме? — qualitative state model for four phenomena.
 * progress 0..1 (time-lapse), plus the reverse action availability.
 */
export type E01Station = 'a' | 'ae' | 'b' | 'v';

export interface E01Signs {
  colour: boolean;
  gas: boolean;
  lightHeat: boolean;
  newSubstance: boolean;
  reversible: boolean;
}

/** Signs that the model visibly shows once the process is well under way (progress > 0.3). */
export const E01_SIGNS: Record<E01Station, E01Signs> = {
  a: { colour: false, gas: false, lightHeat: false, newSubstance: false, reversible: true },
  ae: { colour: true, gas: true, lightHeat: true, newSubstance: true, reversible: false },
  b: { colour: false, gas: false, lightHeat: false, newSubstance: false, reversible: true },
  v: { colour: true, gas: false, lightHeat: false, newSubstance: true, reversible: false },
};

export const e01CanReverse = (s: E01Station) => E01_SIGNS[s].reversible;
