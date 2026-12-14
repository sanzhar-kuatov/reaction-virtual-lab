import type { MeasurementValue } from '@/data/types';

export interface SimProps {
  measurements: Record<string, MeasurementValue>;
  /** Write a value into the observation table (the student presses a «Кестеге жазу» button). */
  record: (fieldId: string, value: string | string[]) => void;
  /** Log that a run of the virtual experiment was carried out. */
  logRun: (label: string) => void;
  /** Presentation mode (festival demo): larger type. */
  presentation?: boolean;
}
