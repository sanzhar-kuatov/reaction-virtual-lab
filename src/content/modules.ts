import type { ModuleDefinition } from './types';
import { tr } from '@/i18n';

/** Source: «Педагогикалық идея», 5-бөлім «Технологияның құрылымдық модульдері». */
/** Source: «Педагогикалық идея», 5-бөлім «Технологияның құрылымдық модульдері». */
export const MODULES: ModuleDefinition[] = [
  { id: 'm1', number: 1, title: tr("Зат өзгерді ме?"), goal: tr("Химиялық құбылысты тану, массаның сақталуын түсіну"), skill: tr("Болжам жасау, бақылау") },
  { id: 'm2', number: 2, title: tr("Жылдамдықтың құпиясы"), goal: tr("Реакция жылдамдығына әсер ететін факторларды зерттеу"), skill: tr("Айнымалыны басқару, өлшеу") },
  { id: 'm3', number: 3, title: tr("Ерітінді мен орта"), goal: tr("Ерітінділердің қасиеттерін болжау"), skill: tr("Салыстыру, графикті оқу") },
  { id: 'm4', number: 4, title: tr("Реакцияның сипаты"), goal: tr("Металдардың белсенділігін және жылу эффектісін болжау"), skill: tr("Негіздеу, жалпылау") },
];

export const moduleById = (id: string) => MODULES.find((m) => m.id === id)!;

export const LEVEL_LABEL: Record<'A' | 'B' | 'C', string> = {
  A: tr("Жеңіл"),
  B: tr("Орташа"),
  C: tr("Күрделі"),
};
