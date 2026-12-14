import type { ModuleDefinition } from './types';

/** Source: «Педагогикалық идея», 5-бөлім «Технологияның құрылымдық модульдері». */
export const MODULES: ModuleDefinition[] = [
  { id: 'm1', number: 1, title: 'Зат өзгерді ме?', goal: 'Химиялық құбылысты тану, массаның сақталуын түсіну', skill: 'Болжам жасау, бақылау' },
  { id: 'm2', number: 2, title: 'Жылдамдықтың құпиясы', goal: 'Реакция жылдамдығына әсер ететін факторларды зерттеу', skill: 'Айнымалыны басқару, өлшеу' },
  { id: 'm3', number: 3, title: 'Ерітінді мен орта', goal: 'Ерітінділердің қасиеттерін болжау', skill: 'Салыстыру, графикті оқу' },
  { id: 'm4', number: 4, title: 'Реакцияның сипаты', goal: 'Металдардың белсенділігін және жылу эффектісін болжау', skill: 'Негіздеу, жалпылау' },
];

export const moduleById = (id: string) => MODULES.find((m) => m.id === id)!;

export const LEVEL_LABEL: Record<'A' | 'B' | 'C', string> = {
  A: 'Жеңіл',
  B: 'Орташа',
  C: 'Күрделі',
};
