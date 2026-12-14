export type ExperimentId =
  | 'e01' | 'e02' | 'e03' | 'e04' | 'e05' | 'e06'
  | 'e07' | 'e08' | 'e09' | 'e10' | 'e11' | 'e12';

export type Level = 'A' | 'B' | 'C';
export type ModuleId = 'm1' | 'm2' | 'm3' | 'm4';

export interface PredictionOption {
  id: string;
  label: string;
}

export interface PredictionPart {
  id: string;
  /** Short label for multi-part predictions, e.g. «А) мұздың еруі». */
  label?: string;
  options: PredictionOption[];
}

export type ObservationFieldKind = 'number' | 'text' | 'multi';

export interface ObservationField {
  id: string;
  label: string;
  kind: ObservationFieldKind;
  unit?: string;
  /** Visual group heading in the measurement table. */
  group?: string;
  /** Options for kind === 'multi'. */
  options?: string[];
  optional?: boolean;
}

export interface ExperimentDefinition {
  id: ExperimentId;
  number: number;
  moduleId: ModuleId;
  level: Level;
  title: string;
  /** Topic, from «Тәжірибе сценарийлері жүйесі» table. */
  topic: string;
  shortDescription: string;
  /** «Болжамға сұрақ» — verbatim. */
  question: string;
  /** «Болжам нұсқалары» — verbatim instruction text. */
  optionsText: string;
  parts: PredictionPart[];
  /** «Айнымалылар» — verbatim. */
  variablesText: string;
  /** «Бақылау» — verbatim. */
  observationText: string;
  observationFields: ObservationField[];
  /** Safety: virtual only / teacher demonstration only (scenarios №3, №4, №7). */
  virtualOnly?: boolean;
}

export interface ExperimentKey {
  /** Correct option per prediction part. */
  correct: Record<string, string>;
  /** «Нәтиже және түсіндірме» — verbatim from the teacher key. */
  explanation: string;
  /** Short statement of the law / regularity shown after Негізде. */
  law: string;
  /** «Бағытталған қате түсінік» — teacher only. */
  misconception: string;
  /** «Модельдің шегі» — verbatim from the teacher key. */
  modelLimit: string;
}

export interface ModuleDefinition {
  id: ModuleId;
  number: number;
  title: string;
  goal: string;
  skill: string;
}
