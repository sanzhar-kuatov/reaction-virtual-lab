/**
 * №11 Темір шеге көк ерітіндіде — qualitative model based on the activity series.
 * Fe + CuSO₄ → FeSO₄ + Cu (reacts). Cu + FeSO₄ → no reaction.
 */
export const ACTIVITY_SERIES = ['K', 'Ca', 'Na', 'Mg', 'Al', 'Zn', 'Fe', 'Ni', 'Sn', 'Pb', 'H', 'Cu', 'Hg', 'Ag', 'Au'];

export const isMoreActive = (metal: string, than: string) => ACTIVITY_SERIES.indexOf(metal) < ACTIVITY_SERIES.indexOf(than);

export interface E11State {
  reacts: boolean;
  /** 0..1 copper coating on the iron nail. */
  coating: number;
  /** 0..1 intensity of blue Cu²⁺ colour. */
  blue: number;
}

export function e11State(pair: 'fe-cuso4' | 'cu-feso4', t: number): E11State {
  const reacts = pair === 'fe-cuso4' ? isMoreActive('Fe', 'Cu') : isMoreActive('Cu', 'Fe');
  if (!reacts) return { reacts, coating: 0, blue: pair === 'fe-cuso4' ? 1 : 0 };
  const p = 1 - Math.exp(-Math.max(0, t) / 20);
  return { reacts, coating: p, blue: 1 - 0.65 * p };
}
